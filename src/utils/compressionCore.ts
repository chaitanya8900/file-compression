import {
  CompressionResult,
  CompressionSettings,
  SupportedMimeType,
} from '../types/image';
import { formatBytes, targetSizeToBytes } from './format';

export interface ImageEncodeRequest {
  width: number;
  height: number;
  mimeType: SupportedMimeType;
  quality: number; // 1 - 100
}

export type ImageEncoder = (req: ImageEncodeRequest) => Promise<Blob>;

export interface CompressionSourceMeta {
  originalSize: number;
  originalWidth: number;
  originalHeight: number;
  originalMimeType: SupportedMimeType;
}

export const MIN_ACCEPTABLE_QUALITY = 15;
export const MIN_SCALE_RATIO = 0.15;
export const MIN_DIMENSION_PX = 160;

/**
 * Resolve the actual output MIME type given the original MIME and user selection.
 */
export function resolveOutputMime(
  originalMime: SupportedMimeType,
  outputFormat: CompressionSettings['outputFormat'],
): SupportedMimeType {
  return outputFormat === 'original' ? originalMime : outputFormat;
}

/**
 * Map a 1-100 quality value to a UPNG palette color count.
 * Returns 0 (lossless) for quality >= 98, or 16..256 for quantized lossy PNG.
 */
export function qualityToPngColors(quality: number): number {
  const q = Math.max(1, Math.min(100, Math.round(quality)));
  if (q >= 98) return 0; // lossless deflate
  if (q >= 85) return 256;
  // Smoothly map 1..84 -> 16..256
  return Math.max(16, Math.min(256, Math.round(16 + (q / 84) * 240)));
}

/**
 * Compute aspect-ratio-preserving dimensions for a scale factor in (0, 1].
 */
export function scaleDimensions(
  width: number,
  height: number,
  scale: number,
): { width: number; height: number } {
  const clampedScale = Math.max(0.01, Math.min(1, scale));
  return {
    width: Math.max(1, Math.round(width * clampedScale)),
    height: Math.max(1, Math.round(height * clampedScale)),
  };
}

interface CandidateAttempt {
  blob: Blob;
  width: number;
  height: number;
  quality: number;
}

/**
 * Core browser-agnostic compression algorithm used inside the Web Worker
 * (and unit-tested directly with mock/real encoders).
 */
export async function runCompressionAlgorithm(
  source: CompressionSourceMeta,
  settings: CompressionSettings,
  encode: ImageEncoder,
  onProgress?: (percent: number) => void,
): Promise<Omit<CompressionResult, 'previewUrl'>> {
  const outputMime = resolveOutputMime(source.originalMimeType, settings.outputFormat);
  let iterations = 0;

  const safeEncode = async (
    width: number,
    height: number,
    quality: number,
  ): Promise<CandidateAttempt> => {
    iterations += 1;
    const clampedQuality = Math.max(1, Math.min(100, Math.round(quality)));
    const blob = await encode({
      width,
      height,
      mimeType: outputMime,
      quality: clampedQuality,
    });
    if (!blob || blob.size <= 0) {
      throw new Error('Compression produced an empty or invalid image.');
    }
    return { blob, width, height, quality: clampedQuality };
  };

  onProgress?.(10);

  // Mode 1: Custom Quality
  if (settings.mode === 'custom-quality') {
    const attempt = await safeEncode(
      source.originalWidth,
      source.originalHeight,
      settings.customQuality,
    );
    onProgress?.(100);
    const notice =
      attempt.blob.size >= source.originalSize
        ? 'Compressed output is not smaller than the original at this quality/format. Try lowering quality or switching to WebP/JPEG.'
        : undefined;

    return {
      blob: attempt.blob,
      size: attempt.blob.size,
      width: attempt.width,
      height: attempt.height,
      mimeType: outputMime,
      qualityUsed: attempt.quality,
      iterations,
      resized: false,
      notice,
    };
  }

  // Mode 2: Auto Compress
  if (settings.mode === 'auto') {
    const defaultQuality = outputMime === 'image/png' ? 85 : outputMime === 'image/webp' ? 80 : 78;
    let best = await safeEncode(source.originalWidth, source.originalHeight, defaultQuality);
    onProgress?.(60);

    // If result isn't smaller than original, try a slightly more aggressive quality
    if (best.blob.size >= source.originalSize) {
      const tighter = await safeEncode(source.originalWidth, source.originalHeight, 65);
      if (tighter.blob.size < best.blob.size) {
        best = tighter;
      }
    }

    onProgress?.(100);
    const notice =
      best.blob.size >= source.originalSize
        ? 'This image is already heavily optimized. Try WebP format or Custom Target Size for further reduction.'
        : undefined;

    return {
      blob: best.blob,
      size: best.blob.size,
      width: best.width,
      height: best.height,
      mimeType: outputMime,
      qualityUsed: best.quality,
      iterations,
      resized: false,
      notice,
    };
  }

  // Mode 3: Custom Target Size (Binary search on quality, then progressive resize if permitted)
  const targetBytes = targetSizeToBytes(settings.targetSizeValue, settings.targetSizeUnit);
  if (targetBytes <= 0) {
    throw new Error('Target file size must be greater than 0.');
  }

  const binarySearchQualityAtDimensions = async (
    width: number,
    height: number,
    minQ: number,
    maxQ: number,
    steps: number,
  ): Promise<{ bestUnderTarget: CandidateAttempt | null; smallestAttempt: CandidateAttempt }> => {
    let low = minQ;
    let high = maxQ;
    let bestUnderTarget: CandidateAttempt | null = null;
    let smallestAttempt: CandidateAttempt | null = null;

    for (let i = 0; i < steps && low <= high; i++) {
      const mid = Math.round((low + high) / 2);
      const attempt = await safeEncode(width, height, mid);

      if (!smallestAttempt || attempt.blob.size < smallestAttempt.blob.size) {
        smallestAttempt = attempt;
      }

      if (attempt.blob.size <= targetBytes) {
        if (!bestUnderTarget || attempt.quality > bestUnderTarget.quality) {
          bestUnderTarget = attempt;
        }
        // Try higher quality while staying <= targetBytes
        low = mid + 1;
      } else {
        // Too big, reduce quality
        high = mid - 1;
      }
    }

    if (!smallestAttempt) {
      smallestAttempt = await safeEncode(width, height, minQ);
    }

    return { bestUnderTarget, smallestAttempt };
  };

  // Phase 1: Check high quality at original dimensions first
  const initialHigh = await safeEncode(source.originalWidth, source.originalHeight, 92);
  onProgress?.(25);

  if (initialHigh.blob.size <= targetBytes) {
    // Already fits at 92%! Try pushing quality up between 92..100 for best fidelity
    const { bestUnderTarget } = await binarySearchQualityAtDimensions(
      source.originalWidth,
      source.originalHeight,
      92,
      100,
      4,
    );
    const chosen = bestUnderTarget ?? initialHigh;
    onProgress?.(100);
    return {
      blob: chosen.blob,
      size: chosen.blob.size,
      width: chosen.width,
      height: chosen.height,
      mimeType: outputMime,
      qualityUsed: chosen.quality,
      iterations,
      resized: false,
      targetReached: true,
      targetBytes,
      notice: `Target size of ${formatBytes(targetBytes)} achieved at ${chosen.quality}% quality.`,
    };
  }

  // Check minimum acceptable quality at original dimensions before full binary search
  const minQualAttempt = await safeEncode(
    source.originalWidth,
    source.originalHeight,
    MIN_ACCEPTABLE_QUALITY,
  );
  onProgress?.(40);

  if (minQualAttempt.blob.size <= targetBytes) {
    // Target is achievable at original dimensions! Binary search [MIN_ACCEPTABLE_QUALITY .. 91]
    const { bestUnderTarget } = await binarySearchQualityAtDimensions(
      source.originalWidth,
      source.originalHeight,
      MIN_ACCEPTABLE_QUALITY,
      91,
      7,
    );
    const chosen = bestUnderTarget ?? minQualAttempt;
    onProgress?.(100);
    return {
      blob: chosen.blob,
      size: chosen.blob.size,
      width: chosen.width,
      height: chosen.height,
      mimeType: outputMime,
      qualityUsed: chosen.quality,
      iterations,
      resized: false,
      targetReached: true,
      targetBytes,
      notice: `Target size of ${formatBytes(targetBytes)} achieved while preserving original dimensions.`,
    };
  }

  // Quality reduction alone at original dimensions could not reach targetBytes
  let globalSmallest = minQualAttempt;

  if (!settings.allowResize) {
    onProgress?.(100);
    return {
      blob: globalSmallest.blob,
      size: globalSmallest.blob.size,
      width: globalSmallest.width,
      height: globalSmallest.height,
      mimeType: outputMime,
      qualityUsed: globalSmallest.quality,
      iterations,
      resized: false,
      targetReached: false,
      targetBytes,
      notice: `Target (${formatBytes(targetBytes)}) could not be reached without severe quality degradation while keeping original dimensions. Closest achieved: ${formatBytes(globalSmallest.blob.size)}. Enable automatic resizing or increase the target size.`,
    };
  }

  // Phase 2: Progressive dimension reduction while maintaining aspect ratio
  const minAllowedScaleByPx = Math.min(
    1,
    MIN_DIMENSION_PX / Math.max(1, Math.min(source.originalWidth, source.originalHeight)),
  );
  const effectiveMinScale = Math.max(MIN_SCALE_RATIO, minAllowedScaleByPx);

  const scaleSteps: number[] = [];
  let currentScale = 0.85;
  while (currentScale > effectiveMinScale + 0.02) {
    scaleSteps.push(Number(currentScale.toFixed(2)));
    currentScale *= 0.8;
  }
  scaleSteps.push(Number(effectiveMinScale.toFixed(2)));

  for (let idx = 0; idx < scaleSteps.length; idx++) {
    const scale = scaleSteps[idx];
    const dims = scaleDimensions(source.originalWidth, source.originalHeight, scale);

    // Avoid redundant encodes if dimensions didn't change
    if (dims.width === globalSmallest.width && dims.height === globalSmallest.height) {
      continue;
    }

    const progress = 45 + Math.round(((idx + 1) / scaleSteps.length) * 45);
    onProgress?.(Math.min(92, progress));

    // Probe minimum acceptable quality at this resolution
    const probeMin = await safeEncode(dims.width, dims.height, MIN_ACCEPTABLE_QUALITY);
    if (probeMin.blob.size < globalSmallest.blob.size) {
      globalSmallest = probeMin;
    }

    if (probeMin.blob.size <= targetBytes) {
      // Found a resolution where targetBytes is achievable! Maximize quality via binary search.
      const { bestUnderTarget } = await binarySearchQualityAtDimensions(
        dims.width,
        dims.height,
        MIN_ACCEPTABLE_QUALITY,
        92,
        6,
      );
      const chosen = bestUnderTarget ?? probeMin;
      onProgress?.(100);
      return {
        blob: chosen.blob,
        size: chosen.blob.size,
        width: chosen.width,
        height: chosen.height,
        mimeType: outputMime,
        qualityUsed: chosen.quality,
        iterations,
        resized: chosen.width !== source.originalWidth || chosen.height !== source.originalHeight,
        targetReached: true,
        targetBytes,
        notice: `Target size of ${formatBytes(targetBytes)} achieved by resizing to ${chosen.width}×${chosen.height} at ${chosen.quality}% quality.`,
      };
    }
  }

  // Even at minimum quality and resolution floor, targetBytes was not met
  onProgress?.(100);
  return {
    blob: globalSmallest.blob,
    size: globalSmallest.blob.size,
    width: globalSmallest.width,
    height: globalSmallest.height,
    mimeType: outputMime,
    qualityUsed: globalSmallest.quality,
    iterations,
    resized:
      globalSmallest.width !== source.originalWidth ||
      globalSmallest.height !== source.originalHeight,
    targetReached: false,
    targetBytes,
    notice: `Target (${formatBytes(targetBytes)}) is too small to reach without extreme degradation. Showing smallest acceptable output (${formatBytes(globalSmallest.blob.size)}).`,
  };
}
