import { SizeUnit, SupportedMimeType } from '../types/image';

const KB = 1024;
const MB = 1024 * 1024;

export function formatBytes(bytes: number, decimals = 1): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < KB) return `${bytes} B`;
  if (bytes < MB) {
    const val = bytes / KB;
    return `${val >= 100 ? Math.round(val) : val.toFixed(decimals)} KB`;
  }
  const val = bytes / MB;
  return `${val.toFixed(decimals === 0 ? 1 : 2)} MB`;
}

export function targetSizeToBytes(value: number, unit: SizeUnit): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  return Math.round(value * (unit === 'MB' ? MB : KB));
}

export function calculateSpaceSavedPercent(originalBytes: number, compressedBytes: number): number {
  if (originalBytes <= 0) return 0;
  return ((originalBytes - compressedBytes) / originalBytes) * 100;
}

export function formatMimeLabel(mime: SupportedMimeType): string {
  switch (mime) {
    case 'image/jpeg':
      return 'JPEG';
    case 'image/png':
      return 'PNG';
    case 'image/webp':
      return 'WebP';
  }
}

export function mimeToExtension(mime: SupportedMimeType): string {
  switch (mime) {
    case 'image/jpeg':
      return 'jpg';
    case 'image/png':
      return 'png';
    case 'image/webp':
      return 'webp';
  }
}

export function buildCompressedFilename(
  originalName: string,
  outputMime: SupportedMimeType,
  compressedSizeBytes?: number,
): string {
  const dotIdx = originalName.lastIndexOf('.');
  const baseName = dotIdx > 0 ? originalName.slice(0, dotIdx) : originalName;
  const sanitizedBase = baseName.replace(/[^a-zA-Z0-9._-]+/g, '-').replace(/^-+|-+$/g, '') || 'image';
  const ext = mimeToExtension(outputMime);
  if (compressedSizeBytes && compressedSizeBytes > 0) {
    const kb = Math.max(1, Math.round(compressedSizeBytes / 1024));
    return `${sanitizedBase}-compressed-${kb}kb.${ext}`;
  }
  return `${sanitizedBase}-compressed.${ext}`;
}
