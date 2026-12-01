import React, { useRef, useState } from 'react';
import { Columns2, MoveHorizontal, SplitSquareHorizontal } from 'lucide-react';
import { formatBytes } from '../utils/format';

interface ImagePreviewProps {
  originalUrl: string;
  compressedUrl: string;
  imageName: string;
  originalSize: number;
  compressedSize: number;
  originalDimensions: string;
  outputDimensions: string;
}

type ViewMode = 'slider' | 'side-by-side';

export const ImagePreview: React.FC<ImagePreviewProps> = ({
  originalUrl,
  compressedUrl,
  imageName,
  originalSize,
  compressedSize,
  originalDimensions,
  outputDimensions,
}) => {
  const [viewMode, setViewMode] = useState<ViewMode>('slider');
  const [sliderPos, setSliderPos] = useState<number>(50);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);

  const updatePositionFromClientX = (clientX: number) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return;
    const raw = ((clientX - rect.left) / rect.width) * 100;
    setSliderPos(Math.max(0, Math.min(100, Math.round(raw * 10) / 10)));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    draggingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    updatePositionFromClientX(e.clientX);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    updatePositionFromClientX(e.clientX);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    draggingRef.current = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const handleSliderKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setSliderPos((p) => Math.max(0, p - 2));
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      setSliderPos((p) => Math.min(100, p + 2));
    } else if (e.key === 'Home') {
      e.preventDefault();
      setSliderPos(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      setSliderPos(100);
    }
  };

  return (
    <div className="space-y-3">
      {/* View Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
          Visual Comparison
        </span>
        <div
          role="group"
          aria-label="Comparison layout mode"
          className="inline-flex rounded-xl border border-stone-200 bg-stone-100 p-0.5 dark:border-stone-700 dark:bg-stone-800"
        >
          <button
            type="button"
            onClick={() => setViewMode('slider')}
            aria-pressed={viewMode === 'slider'}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition-all ${
              viewMode === 'slider'
                ? 'bg-white text-stone-900 shadow-sm dark:bg-stone-900 dark:text-white'
                : 'text-stone-600 hover:text-stone-900 dark:text-stone-300 dark:hover:text-white'
            }`}
          >
            <SplitSquareHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            Before / After Slider
          </button>
          <button
            type="button"
            onClick={() => setViewMode('side-by-side')}
            aria-pressed={viewMode === 'side-by-side'}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition-all ${
              viewMode === 'side-by-side'
                ? 'bg-white text-stone-900 shadow-sm dark:bg-stone-900 dark:text-white'
                : 'text-stone-600 hover:text-stone-900 dark:text-stone-300 dark:hover:text-white'
            }`}
          >
            <Columns2 className="h-3.5 w-3.5" aria-hidden="true" />
            Side-by-Side
          </button>
        </div>
      </div>

      {viewMode === 'slider' ? (
        <div
          ref={containerRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          className="checkerboard-bg relative mx-auto h-72 w-full cursor-ew-resize select-none overflow-hidden rounded-2xl border border-stone-200 sm:h-96 dark:border-stone-700"
        >
          {/* Compressed (After) base layer */}
          <img
            src={compressedUrl}
            alt={`Compressed ${imageName}`}
            draggable={false}
            className="pointer-events-none absolute inset-0 h-full w-full object-contain p-2"
          />

          {/* Original (Before) clipped overlay */}
          <div
            style={{ clipPath: `inset(0 ${100 - sliderPos}% 0 0)` }}
            className="pointer-events-none absolute inset-0"
          >
            <img
              src={originalUrl}
              alt={`Original ${imageName}`}
              draggable={false}
              className="checkerboard-bg h-full w-full object-contain p-2"
            />
          </div>

          {/* Labels */}
          <span className="pointer-events-none absolute left-3 top-3 rounded-lg bg-stone-900/75 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-sm">
            Original • {formatBytes(originalSize)}
          </span>
          <span className="pointer-events-none absolute right-3 top-3 rounded-lg bg-accent-600/90 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-sm">
            Compressed • {formatBytes(compressedSize)}
          </span>

          {/* Vertical Divider & Handle */}
          <div
            role="slider"
            tabIndex={0}
            aria-label="Before and after image comparison slider"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(sliderPos)}
            onKeyDown={handleSliderKeyDown}
            style={{ left: `${sliderPos}%` }}
            className="absolute inset-y-0 z-10 -translate-x-1/2 cursor-ew-resize focus:outline-none"
          >
            <div className="h-full w-0.5 bg-white shadow-[0_0_8px_rgba(28,25,23,0.45)]" />
            <div className="absolute left-1/2 top-1/2 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-gradient-to-br from-brand-500 to-accent-600 text-white shadow-lg">
              <MoveHorizontal className="h-4 w-4" aria-hidden="true" />
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="overflow-hidden rounded-2xl border border-stone-200 bg-stone-50 dark:border-stone-700 dark:bg-stone-950">
            <div className="flex items-center justify-between border-b border-stone-200 px-3.5 py-2 text-xs dark:border-stone-800">
              <span className="font-semibold text-stone-700 dark:text-stone-200">
                Original
              </span>
              <span className="text-stone-500 dark:text-stone-400">
                {originalDimensions} • {formatBytes(originalSize)}
              </span>
            </div>
            <div className="checkerboard-bg flex h-64 items-center justify-center p-2 sm:h-80">
              <img
                src={originalUrl}
                alt={`Original ${imageName}`}
                className="max-h-full max-w-full object-contain"
              />
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-brand-200 bg-brand-50/20 dark:border-brand-900/60 dark:bg-stone-950">
            <div className="flex items-center justify-between border-b border-brand-200/70 px-3.5 py-2 text-xs dark:border-brand-900/60">
              <span className="font-semibold text-brand-700 dark:text-brand-300">
                Compressed
              </span>
              <span className="font-medium text-brand-700 dark:text-brand-300">
                {outputDimensions} • {formatBytes(compressedSize)}
              </span>
            </div>
            <div className="checkerboard-bg flex h-64 items-center justify-center p-2 sm:h-80">
              <img
                src={compressedUrl}
                alt={`Compressed ${imageName}`}
                className="max-h-full max-w-full object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
