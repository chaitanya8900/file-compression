import JSZip from 'jszip';
import { describe, expect, it } from 'vitest';
import { ImageItem } from '../../types/image';
import { createBatchZipBlob } from '../download';

describe('createBatchZipBlob', () => {
  it('packages multiple compressed items with deduplicated filenames', async () => {
    const makeItem = (id: string, name: string): ImageItem => ({
      id,
      file: new File(['abc'], name, { type: 'image/jpeg' }),
      name,
      originalSize: 1000,
      originalWidth: 100,
      originalHeight: 100,
      originalMimeType: 'image/jpeg',
      originalPreviewUrl: 'blob:orig',
      status: 'done',
      progress: 100,
      result: {
        blob: new Blob([new Uint8Array([1, 2, 3, 4])], { type: 'image/webp' }),
        previewUrl: 'blob:comp',
        size: 1024,
        width: 100,
        height: 100,
        mimeType: 'image/webp',
        qualityUsed: 80,
        iterations: 1,
        resized: false,
      },
    });

    const items = [makeItem('1', 'photo.jpg'), makeItem('2', 'photo.jpg')];
    const { blob, count } = await createBatchZipBlob(items);

    expect(count).toBe(2);
    expect(blob.size).toBeGreaterThan(0);

    const buffer = await blob.arrayBuffer();
    const loaded = await JSZip.loadAsync(buffer);
    const filenames = Object.keys(loaded.files);
    expect(filenames).toHaveLength(2);
    expect(filenames).toContain('photo-compressed-1kb.webp');
    expect(filenames).toContain('photo-compressed-1kb-2.webp');
  });
});
