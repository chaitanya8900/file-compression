import UPNG from 'upng-js';
import { describe, expect, it } from 'vitest';
import { CompressionSettings } from '../../types/image';
import {
  CompressionSourceMeta,
  ImageEncoder,
  qualityToPngColors,
  runCompressionAlgorithm,
  scaleDimensions,
} from '../compressionCore';

/**
 * Deterministic encoder model where output byte size scales smoothly with
 * pixel area and quality factor, allowing exact verification of binary search,
 * progressive downscaling, and target-reached reporting.
 */
function createSyntheticEncoder(bytesPerPixelAt100 = 0.25): ImageEncoder {
  return async ({ width, height, mimeType, quality }) => {
    const factor = 0.12 + 0.88 * (quality / 100);
    const bytes = Math.max(512, Math.round(width * height * bytesPerPixelAt100 * factor));
    return new Blob([new Uint8Array(bytes)], { type: mimeType });
  };
}

const sampleSource: CompressionSourceMeta = {
  originalSize: 2_000_000, // ~2 MB
  originalWidth: 2000,
  originalHeight: 1000, // 2:1 aspect ratio
  originalMimeType: 'image/jpeg',
};

describe('runCompressionAlgorithm', () => {
  it('hits custom target size at original dimensions using quality binary search', async () => {
    const settings: CompressionSettings = {
      mode: 'target-size',
      targetSizeValue: 200,
      targetSizeUnit: 'KB',
      customQuality: 80,
      outputFormat: 'image/webp',
      allowResize: true,
    };

    const result = await runCompressionAlgorithm(
      sampleSource,
      settings,
      createSyntheticEncoder(0.25),
    );

    expect(result.targetReached).toBe(true);
    expect(result.resized).toBe(false);
    expect(result.width).toBe(2000);
    expect(result.height).toBe(1000);
    expect(result.mimeType).toBe('image/webp');
    expect(result.size).toBeLessThanOrEqual(200 * 1024);
    expect(result.size).toBeGreaterThan(150 * 1024); // Binary search maximizes quality under target
  });

  it('progressively downscales while preserving aspect ratio when quality alone is insufficient', async () => {
    const settings: CompressionSettings = {
      mode: 'target-size',
      targetSizeValue: 50,
      targetSizeUnit: 'KB',
      customQuality: 80,
      outputFormat: 'original',
      allowResize: true,
    };

    const result = await runCompressionAlgorithm(
      sampleSource,
      settings,
      createSyntheticEncoder(0.25),
    );

    expect(result.targetReached).toBe(true);
    expect(result.resized).toBe(true);
    expect(result.size).toBeLessThanOrEqual(50 * 1024);
    // Preserve 2:1 aspect ratio
    expect(result.width / result.height).toBeCloseTo(2, 1);
  });

  it('never claims target reached when allowResize is false and target is impossible', async () => {
    const settings: CompressionSettings = {
      mode: 'target-size',
      targetSizeValue: 30,
      targetSizeUnit: 'KB',
      customQuality: 80,
      outputFormat: 'original',
      allowResize: false,
    };

    const result = await runCompressionAlgorithm(
      sampleSource,
      settings,
      createSyntheticEncoder(0.25),
    );

    expect(result.targetReached).toBe(false);
    expect(result.resized).toBe(false);
    expect(result.size).toBeGreaterThan(30 * 1024);
    expect(result.notice).toMatch(/could not be reached/i);
  });

  it('never claims target reached when even max downscale cannot hit impossibly small target', async () => {
    const settings: CompressionSettings = {
      mode: 'target-size',
      targetSizeValue: 1,
      targetSizeUnit: 'KB',
      customQuality: 80,
      outputFormat: 'original',
      allowResize: true,
    };

    const result = await runCompressionAlgorithm(
      sampleSource,
      settings,
      createSyntheticEncoder(0.5),
    );

    expect(result.targetReached).toBe(false);
    expect(result.size).toBeGreaterThan(0);
    expect(result.notice).toMatch(/too small/i);
  });

  it('honors custom quality mode directly', async () => {
    const settings: CompressionSettings = {
      mode: 'custom-quality',
      targetSizeValue: 200,
      targetSizeUnit: 'KB',
      customQuality: 42,
      outputFormat: 'image/jpeg',
      allowResize: false,
    };

    const result = await runCompressionAlgorithm(
      sampleSource,
      settings,
      createSyntheticEncoder(0.25),
    );

    expect(result.qualityUsed).toBe(42);
    expect(result.resized).toBe(false);
    expect(result.iterations).toBe(1);
  });

  it('handles auto compress mode cleanly', async () => {
    const settings: CompressionSettings = {
      mode: 'auto',
      targetSizeValue: 200,
      targetSizeUnit: 'KB',
      customQuality: 80,
      outputFormat: 'original',
      allowResize: true,
    };

    const result = await runCompressionAlgorithm(
      sampleSource,
      settings,
      createSyntheticEncoder(0.25),
    );

    expect(result.size).toBeLessThan(sampleSource.originalSize);
    expect(result.resized).toBe(false);
  });
});

describe('PNG encoding and helpers', () => {
  it('encodes valid PNG with UPNG quantization', () => {
    const w = 128;
    const h = 128;
    const rgba = new Uint8Array(w * h * 4);
    let seed = 1337;
    for (let i = 0; i < w * h; i++) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      rgba[i * 4] = seed & 0xff;
      rgba[i * 4 + 1] = (seed >> 8) & 0xff;
      rgba[i * 4 + 2] = (seed >> 16) & 0xff;
      rgba[i * 4 + 3] = 255;
    }

    const lossless = new Uint8Array(UPNG.encode([rgba.buffer], w, h, 0));
    const quantized = new Uint8Array(
      UPNG.encode([rgba.buffer], w, h, qualityToPngColors(50)),
    );

    // Valid PNG magic bytes 89 50 4E 47
    expect(Array.from(quantized.slice(0, 4))).toEqual([0x89, 0x50, 0x4e, 0x47]);
    expect(quantized.byteLength).toBeLessThan(lossless.byteLength);
  });

  it('scales dimensions preserving aspect ratio', () => {
    expect(scaleDimensions(1920, 1080, 0.5)).toEqual({ width: 960, height: 540 });
  });
});
