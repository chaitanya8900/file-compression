import { SupportedMimeType } from '../types/image';
import { formatBytes } from './format';

export const DEFAULT_MAX_UPLOAD_MB = (() => {
  const raw = Number(import.meta.env.VITE_MAX_UPLOAD_MB);
  return Number.isFinite(raw) && raw > 0 ? raw : 50;
})();

export const SUPPORTED_MIME_TYPES: readonly SupportedMimeType[] = [
  'image/jpeg',
  'image/png',
  'image/webp',
];

/**
 * Inspect magic bytes of the first 12 bytes to detect real file signature
 * rather than trusting only filename extensions or browser-reported MIME.
 */
export function detectMimeFromSignature(bytes: Uint8Array): SupportedMimeType | null {
  if (bytes.length < 12) return null;

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'image/jpeg';
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return 'image/png';
  }

  // WebP: "RIFF" .... "WEBP"
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return 'image/webp';
  }

  return null;
}

export interface ValidatedImageMeta {
  mimeType: SupportedMimeType;
  width: number;
  height: number;
  previewUrl: string;
}

export async function validateImageFile(
  file: File,
  maxUploadMB: number,
): Promise<ValidatedImageMeta> {
  if (!file || file.size === 0) {
    throw new Error('The file is empty or unreadable.');
  }

  const maxBytes = maxUploadMB * 1024 * 1024;
  if (file.size > maxBytes) {
    throw new Error(
      `File size (${formatBytes(file.size)}) exceeds the ${maxUploadMB} MB upload limit.`,
    );
  }

  const headerSlice = file.slice(0, 12);
  const headerBuffer =
    typeof headerSlice.arrayBuffer === 'function'
      ? await headerSlice.arrayBuffer()
      : await new Promise<ArrayBuffer>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result as ArrayBuffer);
          reader.onerror = () => reject(new Error('Unable to read file header.'));
          reader.readAsArrayBuffer(headerSlice);
        });
  const signatureMime = detectMimeFromSignature(new Uint8Array(headerBuffer));

  if (!signatureMime) {
    const ext = file.name.split('.').pop()?.toUpperCase() || 'unknown';
    throw new Error(
      `Unsupported or invalid image file (${ext}). Only valid JPG, PNG, and WebP images are supported.`,
    );
  }

  if (
    file.type &&
    SUPPORTED_MIME_TYPES.includes(file.type as SupportedMimeType) &&
    file.type !== signatureMime
  ) {
    // Signature is authoritative; still allow if browser guessed jpeg/png mismatch,
    // since we decode using the verified signature MIME.
  }

  const previewUrl = URL.createObjectURL(file);
  try {
    const dimensions = await readImageDimensions(previewUrl, file);
    if (dimensions.width <= 0 || dimensions.height <= 0) {
      throw new Error('Image has invalid zero dimensions.');
    }
    return {
      mimeType: signatureMime,
      width: dimensions.width,
      height: dimensions.height,
      previewUrl,
    };
  } catch (err) {
    URL.revokeObjectURL(previewUrl);
    throw err instanceof Error
      ? err
      : new Error('Unable to decode image. The file may be corrupted.');
  }
}

async function readImageDimensions(
  objectUrl: string,
  file: File,
): Promise<{ width: number; height: number }> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file);
      const dims = { width: bitmap.width, height: bitmap.height };
      bitmap.close();
      return dims;
    } catch {
      // Fallback to HTMLImageElement below
    }
  }

  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      resolve({ width: img.naturalWidth, height: img.naturalHeight });
    };
    img.onerror = () => {
      reject(new Error('Failed to decode image dimensions. File may be corrupted.'));
    };
    img.src = objectUrl;
  });
}
