import JSZip from 'jszip';
import { ImageItem } from '../types/image';
import { buildCompressedFilename } from './format';

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  // Revoke after browser initiates download
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadCompressedItem(item: ImageItem): void {
  if (!item.result) return;
  const filename = buildCompressedFilename(
    item.name,
    item.result.mimeType,
    item.result.size,
  );
  triggerBlobDownload(item.result.blob, filename);
}

export async function createBatchZipBlob(
  items: ImageItem[],
  onProgress?: (percent: number) => void,
): Promise<{ blob: Blob; count: number }> {
  const completed = items.filter((item) => item.status === 'done' && item.result);
  if (completed.length === 0) {
    throw new Error('No compressed images available to archive.');
  }

  const zip = new JSZip();
  const usedNames = new Set<string>();

  for (const item of completed) {
    if (!item.result) continue;
    let filename = buildCompressedFilename(
      item.name,
      item.result.mimeType,
      item.result.size,
    );

    // Ensure unique filenames inside the ZIP archive
    if (usedNames.has(filename)) {
      const dotIdx = filename.lastIndexOf('.');
      const base = dotIdx > 0 ? filename.slice(0, dotIdx) : filename;
      const ext = dotIdx > 0 ? filename.slice(dotIdx) : '';
      let counter = 2;
      while (usedNames.has(`${base}-${counter}${ext}`)) {
        counter++;
      }
      filename = `${base}-${counter}${ext}`;
    }
    usedNames.add(filename);
    zip.file(filename, item.result.blob);
  }

  const blob = await zip.generateAsync(
    { type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 6 } },
    (metadata) => {
      onProgress?.(Math.round(metadata.percent));
    },
  );

  return { blob, count: completed.length };
}

export async function downloadBatchAsZip(
  items: ImageItem[],
  onProgress?: (percent: number) => void,
): Promise<number> {
  const { blob, count } = await createBatchZipBlob(items, onProgress);
  const stamp = new Date().toISOString().slice(0, 10);
  triggerBlobDownload(blob, `imageshrink-batch-${stamp}.zip`);
  return count;
}
