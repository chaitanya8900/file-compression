import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CompressionSettings,
  ImageItem,
  ValidationFailure,
} from '../types/image';
import { compressionClient } from '../utils/compression';
import {
  DEFAULT_MAX_UPLOAD_MB,
  validateImageFile,
} from '../utils/imageValidation';

export const DEFAULT_COMPRESSION_SETTINGS: CompressionSettings = {
  mode: 'target-size',
  targetSizeValue: 200,
  targetSizeUnit: 'KB',
  customQuality: 80,
  outputFormat: 'original',
  allowResize: true,
};

function revokeItemUrls(item: ImageItem, includeOriginal = true): void {
  if (includeOriginal && item.originalPreviewUrl) {
    URL.revokeObjectURL(item.originalPreviewUrl);
  }
  if (item.result?.previewUrl) {
    URL.revokeObjectURL(item.result.previewUrl);
  }
}

export function useImageCompression() {
  const [items, setItems] = useState<ImageItem[]>([]);
  const [activeItemId, setActiveItemId] = useState<string | null>(null);
  const [settings, setSettings] = useState<CompressionSettings>(
    DEFAULT_COMPRESSION_SETTINGS,
  );
  const [maxUploadMB, setMaxUploadMB] = useState<number>(DEFAULT_MAX_UPLOAD_MB);
  const [validationErrors, setValidationErrors] = useState<ValidationFailure[]>([]);
  const [isValidating, setIsValidating] = useState(false);

  const itemsRef = useRef<ImageItem[]>(items);
  itemsRef.current = items;

  useEffect(() => {
    return () => {
      for (const item of itemsRef.current) {
        revokeItemUrls(item, true);
      }
      compressionClient.terminate();
    };
  }, []);

  const addFiles = useCallback(
    async (fileList: FileList | File[]) => {
      const files = Array.from(fileList);
      if (files.length === 0) return;

      setIsValidating(true);
      const failures: ValidationFailure[] = [];
      const newItems: ImageItem[] = [];

      for (const file of files) {
        try {
          const meta = await validateImageFile(file, maxUploadMB);
          const id = `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
          newItems.push({
            id,
            file,
            name: file.name,
            originalSize: file.size,
            originalWidth: meta.width,
            originalHeight: meta.height,
            originalMimeType: meta.mimeType,
            originalPreviewUrl: meta.previewUrl,
            status: 'idle',
            progress: 0,
          });
        } catch (err) {
          failures.push({
            fileName: file.name,
            reason: err instanceof Error ? err.message : 'Invalid image file.',
          });
        }
      }

      setValidationErrors(failures);
      if (newItems.length > 0) {
        setItems((prev) => [...prev, ...newItems]);
        setActiveItemId((prevId) => prevId ?? newItems[0].id);
      }
      setIsValidating(false);
    },
    [maxUploadMB],
  );

  const dismissValidationErrors = useCallback(() => {
    setValidationErrors([]);
  }, []);

  const removeItem = useCallback((id: string) => {
    setItems((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target) {
        revokeItemUrls(target, true);
      }
      const next = prev.filter((item) => item.id !== id);
      setActiveItemId((currentActive) => {
        if (currentActive !== id) return currentActive;
        return next.length > 0 ? next[0].id : null;
      });
      return next;
    });
  }, []);

  const clearAll = useCallback(() => {
    setItems((prev) => {
      for (const item of prev) {
        revokeItemUrls(item, true);
      }
      return [];
    });
    setActiveItemId(null);
    setValidationErrors([]);
  }, []);

  const resetSettings = useCallback(() => {
    setSettings(DEFAULT_COMPRESSION_SETTINGS);
  }, []);

  const runCompressionForIds = useCallback(
    async (targetIds: string[], activeSettings: CompressionSettings) => {
      const idSet = new Set(targetIds);
      const snapshot = itemsRef.current.filter((item) => idSet.has(item.id));
      if (snapshot.length === 0) return;

      // Mark queued and clear prior results cleanly
      setItems((prev) =>
        prev.map((item) => {
          if (!idSet.has(item.id)) return item;
          if (item.result?.previewUrl) {
            URL.revokeObjectURL(item.result.previewUrl);
          }
          return {
            ...item,
            status: 'queued',
            progress: 0,
            error: undefined,
            result: undefined,
          };
        }),
      );

      for (const item of snapshot) {
        // Skip if user removed the item mid-batch
        const stillExists = itemsRef.current.some((current) => current.id === item.id);
        if (!stillExists) continue;

        setItems((prev) =>
          prev.map((curr) =>
            curr.id === item.id ? { ...curr, status: 'compressing', progress: 5 } : curr,
          ),
        );

        try {
          const result = await compressionClient.compress(
            item,
            activeSettings,
            (progress) => {
              setItems((prev) =>
                prev.map((curr) =>
                  curr.id === item.id ? { ...curr, progress } : curr,
                ),
              );
            },
          );

          const existsAfter = itemsRef.current.some((current) => current.id === item.id);
          if (!existsAfter) {
            URL.revokeObjectURL(result.previewUrl);
            continue;
          }

          setItems((prev) =>
            prev.map((curr) =>
              curr.id === item.id
                ? { ...curr, status: 'done', progress: 100, result, error: undefined }
                : curr,
            ),
          );
        } catch (err) {
          const message =
            err instanceof Error ? err.message : 'Failed to compress image.';
          setItems((prev) =>
            prev.map((curr) =>
              curr.id === item.id
                ? { ...curr, status: 'error', progress: 0, error: message }
                : curr,
            ),
          );
        }
      }
    },
    [],
  );

  const compressAll = useCallback(async () => {
    const allIds = itemsRef.current.map((item) => item.id);
    await runCompressionForIds(allIds, settings);
  }, [runCompressionForIds, settings]);

  const compressSingle = useCallback(
    async (id: string) => {
      await runCompressionForIds([id], settings);
    },
    [runCompressionForIds, settings],
  );

  const isCompressing = useMemo(
    () => items.some((i) => i.status === 'compressing' || i.status === 'queued'),
    [items],
  );

  const activeItem = useMemo(
    () => items.find((i) => i.id === activeItemId) ?? items[0] ?? null,
    [items, activeItemId],
  );

  const batchSummary = useMemo(() => {
    const completed = items.filter((i) => i.status === 'done' && i.result);
    const totalOriginalSize = completed.reduce((acc, i) => acc + i.originalSize, 0);
    const totalCompressedSize = completed.reduce(
      (acc, i) => acc + (i.result?.size ?? 0),
      0,
    );
    const allOriginalSize = items.reduce((acc, i) => acc + i.originalSize, 0);
    return {
      totalCount: items.length,
      completedCount: completed.length,
      totalOriginalSize,
      totalCompressedSize,
      allOriginalSize,
      totalSavedBytes: Math.max(0, totalOriginalSize - totalCompressedSize),
    };
  }, [items]);

  return {
    items,
    activeItem,
    activeItemId: activeItem?.id ?? null,
    setActiveItemId,
    settings,
    setSettings,
    maxUploadMB,
    setMaxUploadMB,
    validationErrors,
    dismissValidationErrors,
    isValidating,
    isCompressing,
    batchSummary,
    addFiles,
    removeItem,
    clearAll,
    resetSettings,
    compressAll,
    compressSingle,
  };
}
