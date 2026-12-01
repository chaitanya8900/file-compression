import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  FileImage,
  FolderOpen,
  Lock,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { ImageItem, ValidationFailure } from '../types/image';
import { formatBytes, formatMimeLabel } from '../utils/format';

interface UploadZoneProps {
  items: ImageItem[];
  activeItemId: string | null;
  maxUploadMB: number;
  isValidating: boolean;
  validationErrors: ValidationFailure[];
  onFilesAdded: (files: FileList | File[]) => void;
  onSelectItem: (id: string) => void;
  onRemoveItem: (id: string) => void;
  onClearAll: () => void;
  onMaxUploadChange: (mb: number) => void;
  onDismissErrors: () => void;
}

const MAX_UPLOAD_OPTIONS = [10, 25, 50, 100];

export const UploadZone: React.FC<UploadZoneProps> = ({
  items,
  activeItemId,
  maxUploadMB,
  isValidating,
  validationErrors,
  onFilesAdded,
  onSelectItem,
  onRemoveItem,
  onClearAll,
  onMaxUploadChange,
  onDismissErrors,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const openFilePicker = () => {
    inputRef.current?.click();
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onFilesAdded(e.dataTransfer.files);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      onFilesAdded(e.target.files);
    }
    e.target.value = '';
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openFilePicker();
    }
  };

  return (
    <div className="w-full space-y-4">
      <div
        role="button"
        tabIndex={0}
        aria-label="Upload images by dragging and dropping or pressing Enter to browse files"
        onClick={openFilePicker}
        onKeyDown={handleKeyDown}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`group relative cursor-pointer rounded-2xl border-2 border-dashed p-6 text-center transition-all sm:p-10 ${
          isDragging
            ? 'border-brand-500 bg-brand-50/80 shadow-soft dark:border-brand-400 dark:bg-brand-950/40'
            : 'border-stone-300 bg-white/90 hover:border-brand-400 hover:bg-brand-50/30 dark:border-stone-700 dark:bg-stone-900/90 dark:hover:border-brand-500 dark:hover:bg-stone-900'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
          onChange={handleInputChange}
          className="sr-only"
          aria-hidden="true"
        />

        <div className="mx-auto flex max-w-lg flex-col items-center">
          <div
            className={`mb-4 flex h-14 w-14 items-center justify-center rounded-2xl transition-transform duration-200 group-hover:scale-105 ${
              isDragging
                ? 'bg-accent-600 text-white'
                : 'bg-gradient-to-br from-brand-50 to-accent-100 text-brand-600 dark:from-brand-950 dark:to-accent-700/30 dark:text-brand-400'
            }`}
          >
            <UploadCloud className="h-7 w-7" aria-hidden="true" />
          </div>

          <h2 className="text-lg font-semibold text-stone-900 dark:text-white">
            {isDragging ? 'Drop your images here' : 'Drag & drop images here'}
          </h2>
          <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
            Upload single or multiple images for instant browser-side compression
          </p>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              openFilePicker();
            }}
            disabled={isValidating}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-brand-500 to-accent-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:from-brand-600 hover:to-accent-700 hover:shadow disabled:opacity-60"
          >
            <FolderOpen className="h-4 w-4" aria-hidden="true" />
            {isValidating ? 'Validating files...' : 'Browse Files'}
          </button>

          <div
            onClick={(e) => e.stopPropagation()}
            className="mt-6 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs text-stone-500 dark:text-stone-400"
          >
            <span className="inline-flex items-center gap-1.5 rounded-full bg-stone-100 px-3 py-1 font-medium text-stone-700 dark:bg-stone-800 dark:text-stone-300">
              <FileImage className="h-3.5 w-3.5 text-brand-600 dark:text-brand-400" aria-hidden="true" />
              Supported formats: JPG, PNG, WebP
            </span>

            <label className="inline-flex items-center gap-1.5 rounded-full bg-stone-100 px-3 py-1 font-medium text-stone-700 dark:bg-stone-800 dark:text-stone-300">
              <span>Max upload:</span>
              <select
                aria-label="Maximum upload size per image"
                value={maxUploadMB}
                onChange={(e) => onMaxUploadChange(Number(e.target.value))}
                className="cursor-pointer bg-transparent font-semibold text-brand-600 focus:outline-none dark:text-brand-400"
              >
                {!MAX_UPLOAD_OPTIONS.includes(maxUploadMB) && (
                  <option value={maxUploadMB}>{maxUploadMB} MB</option>
                )}
                {MAX_UPLOAD_OPTIONS.map((mb) => (
                  <option key={mb} value={mb}>
                    {mb} MB
                  </option>
                ))}
              </select>
            </label>

            <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              Your images are processed locally in your browser.
            </span>
          </div>
        </div>
      </div>

      {/* Validation Error Banner */}
      <AnimatePresence>
        {validationErrors.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" aria-hidden="true" />
                <div>
                  <p className="font-semibold">
                    {validationErrors.length === 1
                      ? '1 file could not be added'
                      : `${validationErrors.length} files could not be added`}
                  </p>
                  <ul className="mt-1 list-disc space-y-0.5 pl-4 text-xs">
                    {validationErrors.map((err, idx) => (
                      <li key={`${err.fileName}-${idx}`}>
                        <span className="font-medium">{err.fileName}:</span> {err.reason}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
              <button
                type="button"
                onClick={onDismissErrors}
                aria-label="Dismiss upload errors"
                className="rounded-lg p-1 text-rose-500 hover:bg-rose-100 dark:hover:bg-rose-900/50"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Uploaded Queue Strip */}
      {items.length > 0 && (
        <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-card dark:border-stone-800 dark:bg-stone-900">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-semibold text-stone-900 dark:text-white">
                Uploaded Images ({items.length})
              </h3>
              <span className="text-xs text-stone-500 dark:text-stone-400">
                Total: {formatBytes(items.reduce((acc, i) => acc + i.originalSize, 0))}
              </span>
            </div>
            <button
              type="button"
              onClick={onClearAll}
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-rose-600 transition-colors hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/50"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Clear all
            </button>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => {
              const isSelected = item.id === activeItemId;
              return (
                <div
                  key={item.id}
                  onClick={() => onSelectItem(item.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectItem(item.id);
                    }
                  }}
                  aria-label={`Select ${item.name}`}
                  className={`flex cursor-pointer items-center gap-3 rounded-xl border p-2.5 transition-all ${
                    isSelected
                      ? 'border-brand-500 bg-brand-50/50 ring-1 ring-brand-500/30 dark:border-brand-400 dark:bg-brand-950/30'
                      : 'border-stone-200 bg-stone-50/60 hover:border-stone-300 dark:border-stone-800 dark:bg-stone-800/40 dark:hover:border-stone-700'
                  }`}
                >
                  <img
                    src={item.originalPreviewUrl}
                    alt={item.name}
                    className="checkerboard-bg h-12 w-12 shrink-0 rounded-lg border border-stone-200 object-cover dark:border-stone-700"
                  />

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-stone-900 dark:text-white">
                      {item.name}
                    </p>
                    <p className="mt-0.5 text-[11px] text-stone-500 dark:text-stone-400">
                      {item.originalWidth}×{item.originalHeight} • {formatMimeLabel(item.originalMimeType)} • {formatBytes(item.originalSize)}
                    </p>
                    {item.status === 'done' && item.result && (
                      <p className="mt-0.5 flex items-center gap-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                        {formatBytes(item.result.size)}
                      </p>
                    )}
                    {item.status === 'error' && (
                      <p className="mt-0.5 truncate text-[11px] font-medium text-rose-600 dark:text-rose-400">
                        {item.error}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onRemoveItem(item.id);
                    }}
                    aria-label={`Remove ${item.name}`}
                    className="rounded-lg p-1.5 text-stone-400 transition-colors hover:bg-stone-200/70 hover:text-stone-700 dark:hover:bg-stone-700 dark:hover:text-stone-200"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
