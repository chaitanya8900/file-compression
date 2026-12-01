import React, { useState } from 'react';
import {
  AlertTriangle,
  Archive,
  CheckCircle2,
  Download,
  Eye,
  Loader2,
  Trash2,
} from 'lucide-react';
import { ImageItem } from '../types/image';
import { downloadBatchAsZip, downloadCompressedItem } from '../utils/download';
import {
  calculateSpaceSavedPercent,
  formatBytes,
  formatMimeLabel,
} from '../utils/format';

interface BatchProcessorProps {
  items: ImageItem[];
  activeItemId: string | null;
  summary: {
    totalCount: number;
    completedCount: number;
    totalOriginalSize: number;
    totalCompressedSize: number;
    allOriginalSize: number;
    totalSavedBytes: number;
  };
  onSelectItem: (id: string) => void;
  onRemoveItem: (id: string) => void;
}

export const BatchProcessor: React.FC<BatchProcessorProps> = ({
  items,
  activeItemId,
  summary,
  onSelectItem,
  onRemoveItem,
}) => {
  const [zipProgress, setZipProgress] = useState<number | null>(null);
  const [zipError, setZipError] = useState<string | null>(null);

  if (items.length === 0) return null;

  const overallSavedPct = calculateSpaceSavedPercent(
    summary.totalOriginalSize,
    summary.totalCompressedSize,
  );

  const handleDownloadZip = async () => {
    setZipError(null);
    setZipProgress(0);
    try {
      await downloadBatchAsZip(items, (pct) => setZipProgress(pct));
    } catch (err) {
      setZipError(
        err instanceof Error ? err.message : 'Failed to create ZIP archive.',
      );
    } finally {
      setZipProgress(null);
    }
  };

  return (
    <section
      aria-labelledby="batch-processor-heading"
      className="rounded-2xl border border-stone-200 bg-white p-5 shadow-card sm:p-6 dark:border-stone-800 dark:bg-stone-900"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-4 dark:border-stone-800">
        <div>
          <h2
            id="batch-processor-heading"
            className="text-base font-bold text-stone-900 sm:text-lg dark:text-white"
          >
            Batch Queue &amp; Export
          </h2>
          <p className="text-xs text-stone-500 dark:text-stone-400">
            {summary.completedCount} of {summary.totalCount} image
            {summary.totalCount === 1 ? '' : 's'} compressed
          </p>
        </div>

        <button
          type="button"
          disabled={summary.completedCount === 0 || zipProgress !== null}
          onClick={handleDownloadZip}
          className="inline-flex items-center gap-2 rounded-xl bg-stone-900 px-4 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-stone-800 disabled:cursor-not-allowed disabled:opacity-45 dark:bg-accent-600 dark:hover:bg-accent-700"
        >
          {zipProgress !== null ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              Creating ZIP ({zipProgress}%)
            </>
          ) : (
            <>
              <Archive className="h-3.5 w-3.5" aria-hidden="true" />
              Download All as ZIP ({summary.completedCount})
            </>
          )}
        </button>
      </div>

      {zipError && (
        <p role="alert" className="mt-3 text-xs font-medium text-rose-600 dark:text-rose-400">
          {zipError}
        </p>
      )}

      {/* Batch Summary Totals */}
      {summary.completedCount > 0 && (
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-stone-100 bg-stone-50 p-3 dark:border-stone-800 dark:bg-stone-950/60">
            <span className="text-[11px] font-medium text-stone-500 dark:text-stone-400">
              Total Original Size
            </span>
            <p className="mt-0.5 text-sm font-bold text-stone-900 dark:text-white">
              {formatBytes(summary.totalOriginalSize)}
            </p>
          </div>
          <div className="rounded-xl border border-stone-100 bg-stone-50 p-3 dark:border-stone-800 dark:bg-stone-950/60">
            <span className="text-[11px] font-medium text-stone-500 dark:text-stone-400">
              Total Compressed Size
            </span>
            <p className="mt-0.5 text-sm font-bold text-brand-600 dark:text-brand-400">
              {formatBytes(summary.totalCompressedSize)}
            </p>
          </div>
          <div className="rounded-xl border border-emerald-100 bg-emerald-50/70 p-3 dark:border-emerald-900/50 dark:bg-emerald-950/30">
            <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
              Total Space Saved
            </span>
            <p className="mt-0.5 text-sm font-bold text-emerald-700 dark:text-emerald-300">
              {formatBytes(summary.totalSavedBytes)} (
              {Math.max(0, overallSavedPct).toFixed(1)}%)
            </p>
          </div>
        </div>
      )}

      {/* Per-Item List */}
      <div className="mt-4 divide-y divide-stone-100 dark:divide-stone-800">
        {items.map((item) => {
          const isSelected = item.id === activeItemId;
          const savedPct = item.result
            ? calculateSpaceSavedPercent(item.originalSize, item.result.size)
            : 0;

          return (
            <div
              key={item.id}
              className={`flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between ${
                isSelected ? 'bg-brand-50/30 px-2 rounded-xl dark:bg-brand-950/20' : ''
              }`}
            >
              <div className="flex min-w-0 items-center gap-3">
                <img
                  src={item.result?.previewUrl ?? item.originalPreviewUrl}
                  alt={item.name}
                  className="checkerboard-bg h-11 w-11 shrink-0 rounded-lg border border-stone-200 object-cover dark:border-stone-700"
                />

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="truncate text-xs font-semibold text-stone-900 dark:text-white">
                      {item.name}
                    </p>
                    {item.result?.targetReached === false && (
                      <span className="shrink-0 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-900/50 dark:text-amber-200">
                        Closest
                      </span>
                    )}
                  </div>

                  <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-stone-500 dark:text-stone-400">
                    <span>{formatBytes(item.originalSize)}</span>
                    {item.result && (
                      <>
                        <span>→</span>
                        <span className="font-semibold text-stone-800 dark:text-stone-200">
                          {formatBytes(item.result.size)}
                        </span>
                        <span
                          className={
                            savedPct >= 0
                              ? 'font-semibold text-emerald-600 dark:text-emerald-400'
                              : 'font-semibold text-amber-600 dark:text-amber-400'
                          }
                        >
                          ({savedPct >= 0 ? `-${savedPct.toFixed(1)}%` : `+${Math.abs(savedPct).toFixed(1)}%`})
                        </span>
                        <span>• {formatMimeLabel(item.result.mimeType)}</span>
                        <span>
                          • {item.result.width}×{item.result.height}
                        </span>
                      </>
                    )}
                  </div>

                  {(item.status === 'compressing' || item.status === 'queued') && (
                    <div className="mt-1.5 h-1.5 w-48 max-w-full overflow-hidden rounded-full bg-stone-200 dark:bg-stone-700">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-brand-500 to-accent-600 transition-all duration-150"
                        style={{ width: `${Math.max(8, item.progress)}%` }}
                      />
                    </div>
                  )}

                  {item.status === 'error' && (
                    <p className="mt-0.5 flex items-center gap-1 text-[11px] text-rose-600 dark:text-rose-400">
                      <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
                      {item.error}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1.5 self-end sm:self-center">
                {item.status === 'done' && (
                  <CheckCircle2
                    className="mr-1 hidden h-4 w-4 text-emerald-500 sm:block"
                    aria-label="Compressed"
                  />
                )}

                <button
                  type="button"
                  onClick={() => onSelectItem(item.id)}
                  className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50 dark:border-stone-700 dark:text-stone-200 dark:hover:bg-stone-800"
                >
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  Preview
                </button>

                {item.status === 'done' && item.result && (
                  <button
                    type="button"
                    onClick={() => downloadCompressedItem(item)}
                    aria-label={`Download ${item.name}`}
                    className="inline-flex items-center gap-1 rounded-lg bg-accent-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-accent-700"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    Download
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => onRemoveItem(item.id)}
                  aria-label={`Remove ${item.name} from batch`}
                  className="rounded-lg p-1.5 text-stone-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
