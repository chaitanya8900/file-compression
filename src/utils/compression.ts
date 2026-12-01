import UPNG from 'upng-js';
import {
  CompressionResult,
  CompressionSettings,
  ImageItem,
} from '../types/image';
import {
  CompressionSourceMeta,
  ImageEncodeRequest,
  qualityToPngColors,
  runCompressionAlgorithm,
} from './compressionCore';
import type {
  WorkerCompressMessage,
  WorkerOutboundMessage,
} from '../workers/compression.worker';

interface PendingTask {
  resolve: (result: CompressionResult) => void;
  reject: (reason: Error) => void;
  onProgress?: (progress: number) => void;
}

class WorkerCompressionClient {
  private worker: Worker | null = null;
  private pending = new Map<string, PendingTask>();

  private getWorker(): Worker | null {
    if (typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined') {
      return null;
    }

    if (!this.worker) {
      this.worker = new Worker(
        new URL('../workers/compression.worker.ts', import.meta.url),
        { type: 'module' },
      );

      this.worker.onmessage = (event: MessageEvent<WorkerOutboundMessage>) => {
        const msg = event.data;
        const task = this.pending.get(msg.id);
        if (!task) return;

        if (msg.type === 'progress') {
          task.onProgress?.(msg.progress);
          return;
        }

        this.pending.delete(msg.id);
        if (msg.type === 'result') {
          const previewUrl = URL.createObjectURL(msg.result.blob);
          task.resolve({
            ...msg.result,
            previewUrl,
          });
        } else {
          task.reject(new Error(msg.error));
        }
      };

      this.worker.onerror = (err) => {
        const message = err.message || 'Compression worker encountered a fatal error.';
        for (const [, task] of this.pending.entries()) {
          task.reject(new Error(message));
        }
        this.pending.clear();
        this.worker?.terminate();
        this.worker = null;
      };
    }

    return this.worker;
  }

  async compress(
    item: ImageItem,
    settings: CompressionSettings,
    onProgress?: (progress: number) => void,
  ): Promise<CompressionResult> {
    const source: CompressionSourceMeta = {
      originalSize: item.originalSize,
      originalWidth: item.originalWidth,
      originalHeight: item.originalHeight,
      originalMimeType: item.originalMimeType,
    };

    const worker = this.getWorker();
    if (!worker) {
      return compressOnMainThreadFallback(item.file, source, settings, onProgress);
    }

    const taskId = `${item.id}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    return new Promise<CompressionResult>((resolve, reject) => {
      this.pending.set(taskId, { resolve, reject, onProgress });
      const payload: WorkerCompressMessage = {
        type: 'compress',
        id: taskId,
        file: item.file,
        source,
        settings,
      };
      worker.postMessage(payload);
    });
  }

  terminate(): void {
    for (const [, task] of this.pending.entries()) {
      task.reject(new Error('Compression cancelled.'));
    }
    this.pending.clear();
    this.worker?.terminate();
    this.worker = null;
  }
}

async function loadHtmlImage(file: File): Promise<{ img: HTMLImageElement; url: string }> {
  const url = URL.createObjectURL(file);
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve({ img, url });
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Failed to decode image in fallback encoder.'));
    };
    img.src = url;
  });
}

async function encodeWithHtmlCanvas(
  img: HTMLImageElement,
  req: ImageEncodeRequest,
): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = req.width;
  canvas.height = req.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Unable to acquire 2D canvas context.');
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  if (req.mimeType === 'image/jpeg') {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, req.width, req.height);
  } else {
    ctx.clearRect(0, 0, req.width, req.height);
  }

  ctx.drawImage(img, 0, 0, req.width, req.height);

  if (req.mimeType === 'image/png') {
    const cnum = qualityToPngColors(req.quality);
    const imageData = ctx.getImageData(0, 0, req.width, req.height);
    const rgbaCopy = new Uint8Array(imageData.data);
    const buffer = UPNG.encode([rgbaCopy.buffer], req.width, req.height, cnum);
    return new Blob([buffer], { type: 'image/png' });
  }

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob || blob.size === 0) {
          reject(new Error('Canvas produced an empty image blob.'));
          return;
        }
        resolve(blob);
      },
      req.mimeType,
      Math.max(0.01, Math.min(1, req.quality / 100)),
    );
  });
}

async function compressOnMainThreadFallback(
  file: File,
  source: CompressionSourceMeta,
  settings: CompressionSettings,
  onProgress?: (progress: number) => void,
): Promise<CompressionResult> {
  const { img, url } = await loadHtmlImage(file);
  try {
    const result = await runCompressionAlgorithm(
      source,
      settings,
      (req) => encodeWithHtmlCanvas(img, req),
      onProgress,
    );
    return {
      ...result,
      previewUrl: URL.createObjectURL(result.blob),
    };
  } finally {
    URL.revokeObjectURL(url);
  }
}

export const compressionClient = new WorkerCompressionClient();
