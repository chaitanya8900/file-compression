import UPNG from 'upng-js';
import { CompressionSettings } from '../types/image';
import {
  CompressionSourceMeta,
  ImageEncodeRequest,
  qualityToPngColors,
  runCompressionAlgorithm,
} from '../utils/compressionCore';

export interface WorkerCompressMessage {
  type: 'compress';
  id: string;
  file: File;
  source: CompressionSourceMeta;
  settings: CompressionSettings;
}

export type WorkerOutboundMessage =
  | {
      type: 'progress';
      id: string;
      progress: number;
    }
  | {
      type: 'result';
      id: string;
      result: {
        blob: Blob;
        size: number;
        width: number;
        height: number;
        mimeType: CompressionSourceMeta['originalMimeType'];
        qualityUsed: number;
        iterations: number;
        resized: boolean;
        targetReached?: boolean;
        targetBytes?: number;
        notice?: string;
      };
    }
  | {
      type: 'error';
      id: string;
      error: string;
    };

async function encodeWithOffscreenCanvas(
  bitmap: ImageBitmap,
  req: ImageEncodeRequest,
): Promise<Blob> {
  const canvas = new OffscreenCanvas(req.width, req.height);
  const ctx = canvas.getContext('2d', {
    alpha: req.mimeType !== 'image/jpeg',
  });
  if (!ctx) {
    throw new Error('Unable to initialize 2D canvas context in Web Worker.');
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  if (req.mimeType === 'image/jpeg') {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, req.width, req.height);
  } else {
    ctx.clearRect(0, 0, req.width, req.height);
  }

  ctx.drawImage(bitmap, 0, 0, req.width, req.height);

  if (req.mimeType === 'image/png') {
    const cnum = qualityToPngColors(req.quality);
    const imageData = ctx.getImageData(0, 0, req.width, req.height);
    const rgbaCopy = new Uint8Array(imageData.data);
    const encodedBuffer = UPNG.encode([rgbaCopy.buffer], req.width, req.height, cnum);
    const upngBlob = new Blob([encodedBuffer], { type: 'image/png' });

    if (cnum === 0) {
      const nativePng = await canvas.convertToBlob({ type: 'image/png' });
      return nativePng.size > 0 && nativePng.size < upngBlob.size ? nativePng : upngBlob;
    }
    return upngBlob;
  }

  const normalizedQuality = Math.max(0.01, Math.min(1, req.quality / 100));
  return canvas.convertToBlob({
    type: req.mimeType,
    quality: normalizedQuality,
  });
}

self.onmessage = async (event: MessageEvent<WorkerCompressMessage>) => {
  const data = event.data;
  if (!data || data.type !== 'compress') return;

  const { id, file, source, settings } = data;
  let bitmap: ImageBitmap | null = null;

  try {
    bitmap = await createImageBitmap(file);
    const activeBitmap = bitmap;

    const result = await runCompressionAlgorithm(
      source,
      settings,
      (req) => encodeWithOffscreenCanvas(activeBitmap, req),
      (progress) => {
        const msg: WorkerOutboundMessage = { type: 'progress', id, progress };
        self.postMessage(msg);
      },
    );

    const doneMsg: WorkerOutboundMessage = { type: 'result', id, result };
    self.postMessage(doneMsg);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Unexpected compression error inside worker.';
    const errorMsg: WorkerOutboundMessage = { type: 'error', id, error: message };
    self.postMessage(errorMsg);
  } finally {
    bitmap?.close();
  }
};
