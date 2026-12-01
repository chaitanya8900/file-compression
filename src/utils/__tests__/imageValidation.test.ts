import { describe, expect, it } from 'vitest';
import {
  detectMimeFromSignature,
  validateImageFile,
} from '../imageValidation';

describe('detectMimeFromSignature', () => {
  it('detects JPEG magic bytes', () => {
    const bytes = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
    expect(detectMimeFromSignature(bytes)).toBe('image/jpeg');
  });

  it('detects PNG magic bytes', () => {
    const bytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
    expect(detectMimeFromSignature(bytes)).toBe('image/png');
  });

  it('detects WebP RIFF/WEBP magic bytes', () => {
    const bytes = new Uint8Array([
      0x52, 0x49, 0x46, 0x46, // RIFF
      0x24, 0x00, 0x00, 0x00,
      0x57, 0x45, 0x42, 0x50, // WEBP
    ]);
    expect(detectMimeFromSignature(bytes)).toBe('image/webp');
  });

  it('rejects non-image or spoofed signatures', () => {
    const textBytes = new TextEncoder().encode('HelloWorld!!');
    expect(detectMimeFromSignature(textBytes)).toBeNull();
    expect(detectMimeFromSignature(new Uint8Array([0x25, 0x50, 0x44, 0x46]))).toBeNull();
  });
});

describe('validateImageFile', () => {
  it('rejects empty files', async () => {
    const file = new File([], 'empty.jpg', { type: 'image/jpeg' });
    await expect(validateImageFile(file, 10)).rejects.toThrow(/empty/i);
  });

  it('rejects files exceeding maxUploadMB', async () => {
    const bigData = new Uint8Array(2 * 1024 * 1024); // 2 MB
    bigData.set([0xff, 0xd8, 0xff, 0xe0]);
    const file = new File([bigData], 'big.jpg', { type: 'image/jpeg' });
    await expect(validateImageFile(file, 1)).rejects.toThrow(/exceeds/i);
  });

  it('rejects spoofed extension with invalid magic bytes', async () => {
    const fakePng = new File(['not really a png at all'], 'fake.png', {
      type: 'image/png',
    });
    await expect(validateImageFile(fakePng, 10)).rejects.toThrow(/unsupported or invalid/i);
  });
});
