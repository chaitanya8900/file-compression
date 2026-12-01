import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  RefreshCw,
  RotateCcw,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { ImageItem } from '../types/image';
import { downloadCompressedItem } from '../utils/download';
import {
  calculateSpaceSavedPercent,
  formatBytes,
  formatMimeLabel,
} from '../utils/format';
import { ImagePreview } from './ImagePreview';

interface CompressionResultsProps {
  item: ImageItem;
  isCompressing: boolean;
  onCompressAgain: (id: string) => void;
  onReset: () => void;
}

export const CompressionResults: React.FC<CompressionResultsProps> = ({
  item,
  isCompressing,
  onCompressAgain,
  onReset,
}) => {
  if (item.status === 'compressing' || item.status === 'queued') {
    return (
      <section
        aria-live="polite"
        className="rounded-2xl border border-stone-200 bg-white p-6 shadow-card dark:border-stone-800 dark:bg-stone-900"
      >
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-stone-900 dark:text-white">
              Compressing {item.name}...
            </h2>
            <p className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">
              Processing locally in a background Web Worker
            </p>
          </div>
          <span className="text-sm font-bold text-brand-600 dark:text-brand-400">
            {item.progress}%
          </span>
        </div>
        <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-stone-100 dark:bg-stone-800">
          <div
            className="h-full rounded-full bg-gradient-to-r from-brand-500 to-accent-600 transition-all duration-200"
            style={{ width: `${Math.max(8, item.progress)}%` }}
          />
        </div>
      </section>
    );
  }

  if (item.status === 'error') {
    return (
      <section
        role="alert"
        className="rounded-2xl border border-rose-200 bg-rose-50 p-6 dark:border-rose-900/60 dark:bg-rose-950/30"
      >
        <div className="flex items-start gap-3">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" aria-hidden="true" />
          <div className="flex-1">
            <h2 className="text-sm font-bold text-rose-900 dark:text-rose-200">
              Compression failed for {item.name}
            </h2>
            <p className="mt-1 text-xs text-rose-700 dark:text-rose-300">
              {item.error || 'An unexpected error occurred while compressing this image.'}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onCompressAgain(item.id)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-700"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Retry
              </button>
              <button
                type="button"
                onClick={onReset}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-300 px-3.5 py-2 text-xs font-semibold text-rose-800 hover:bg-rose-100 dark:border-rose-800 dark:text-rose-200"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset
              </button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (item.status !== 'done' || !item.result) {
    return (
      <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-card dark:border-stone-800 dark:bg-stone-900">
        <div className="flex flex-col items-center justify-center py-6 text-center">
          <img
            src={item.originalPreviewUrl}
            alt={item.name}
            className="checkerboard-bg mb-4 max-h-56 rounded-xl border border-stone-200 object-contain p-1 dark:border-stone-700"
          />
          <p className="text-sm font-semibold text-stone-900 dark:text-white">
            {item.name}
          </p>
          <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
            {item.originalWidth}×{item.originalHeight} • {formatMimeLabel(item.originalMimeType)} • {formatBytes(item.originalSize)}
          </p>
          <p className="mt-3 text-xs text-stone-500 dark:text-stone-400">
            Choose your compression mode above and click{' '}
            <strong className="text-brand-600 dark:text-brand-400">Compress Image</strong> to
            preview and download.
          </p>
        </div>
      </section>
    );
  }

  const { result } = item;
  const savedPct = calculateSpaceSavedPercent(item.originalSize, result.size);
  const isLarger = result.size > item.originalSize;
  const origDims = `${item.originalWidth} × ${item.originalHeight}`;
  const outDims = `${result.width} × ${result.height}`;

  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      aria-labelledby="compression-results-heading"
      className="rounded-2xl border border-stone-200 bg-white p-5 shadow-card sm:p-6 dark:border-stone-800 dark:bg-stone-900"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-4 dark:border-stone-800">
        <div>
          <h2
            id="compression-results-heading"
            className="text-base font-bold text-stone-900 sm:text-lg dark:text-white"
          >
            Compression Results
          </h2>
          <p className="mt-0.5 truncate text-xs text-stone-500 dark:text-stone-400">
            {item.name}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => downloadCompressedItem(item)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-brand-500 to-accent-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition-all hover:from-brand-600 hover:to-accent-700"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Download
          </button>
          <button
            type="button"
            disabled={isCompressing}
            onClick={() => onCompressAgain(item.id)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-xs font-semibold text-stone-700 transition-colors hover:bg-stone-50 disabled:opacity-50 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200 dark:hover:bg-stone-700"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Compress Again
          </button>
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-xs font-semibold text-stone-600 transition-colors hover:bg-stone-50 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-300 dark:hover:bg-stone-700"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset
          </button>
        </div>
      </div>

      {/* Honest Target Status / Notice Banner */}
      {result.notice && (
        <div
          role={result.targetReached === false ? 'alert' : 'status'}
          className={`mt-4 flex items-start gap-2.5 rounded-xl border p-3.5 text-xs ${
            result.targetReached === false || isLarger
              ? 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200'
              : 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200'
          }`}
        >
          {result.targetReached === false || isLarger ? (
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
          )}
          <div className="leading-relaxed">
            {result.targetReached === true && (
              <span className="mr-1.5 inline-block rounded bg-emerald-600 px-1.5 py-0.5 text-[10px] font-bold uppercase text-white">
                Target Reached
              </span>
            )}
            {result.targetReached === false && (
              <span className="mr-1.5 inline-block rounded bg-amber-600 px-1.5 py-0.5 text-[10px] font-bold uppercase text-white">
                Target Not Reached
              </span>
            )}
            <span>{result.notice}</span>
          </div>
        </div>
      )}

      {/* Metrics Grid */}
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <MetricCard label="Original Size" value={formatBytes(item.originalSize)} />
        <MetricCard
          label="Compressed Size"
          value={formatBytes(result.size)}
          highlight={!isLarger}
        />
        <MetricCard
          label="Space Saved"
          value={
            isLarger
              ? `+${Math.abs(savedPct).toFixed(1)}% larger`
              : `${Math.max(0, savedPct).toFixed(1)}%`
          }
          highlight={!isLarger && savedPct > 0}
        />
        <MetricCard label="Original Dimensions" value={origDims} />
        <MetricCard
          label="Output Dimensions"
          value={outDims}
          sublabel={result.resized ? 'Resized (aspect kept)' : 'Unchanged'}
        />
        <MetricCard
          label="Format & Quality"
          value={`${formatMimeLabel(result.mimeType)} • ${result.qualityUsed}%`}
          sublabel={`${result.iterations} pass${result.iterations === 1 ? '' : 'es'}`}
        />
      </div>

      {/* Visual Comparison */}
      <div className="mt-6">
        <ImagePreview
          originalUrl={item.originalPreviewUrl}
          compressedUrl={result.previewUrl}
          imageName={item.name}
          originalSize={item.originalSize}
          compressedSize={result.size}
          originalDimensions={origDims}
          outputDimensions={outDims}
        />
      </div>
    </motion.section>
  );
};

interface MetricCardProps {
  label: string;
  value: string;
  sublabel?: string;
  highlight?: boolean;
}

const MetricCard: React.FC<MetricCardProps> = ({
  label,
  value,
  sublabel,
  highlight,
}) => (
  <div className="rounded-xl border border-stone-100 bg-stone-50/80 p-3 dark:border-stone-800 dark:bg-stone-950/60">
    <span className="block text-[11px] font-medium text-stone-500 dark:text-stone-400">
      {label}
    </span>
    <span
      className={`mt-1 block text-sm font-bold ${
        highlight
          ? 'text-emerald-600 dark:text-emerald-400'
          : 'text-stone-900 dark:text-white'
      }`}
    >
      {value}
    </span>
    {sublabel && (
      <span className="mt-0.5 block text-[10px] text-stone-500 dark:text-stone-400">
        {sublabel}
      </span>
    )}
  </div>
);
