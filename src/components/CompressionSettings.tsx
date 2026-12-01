import React from 'react';
import {
  Info,
  RotateCcw,
  Sliders,
  Sparkles,
  Target,
  Zap,
} from 'lucide-react';
import {
  CompressionMode,
  CompressionSettings as CompressionSettingsType,
  OutputFormatOption,
  SizeUnit,
} from '../types/image';

interface CompressionSettingsProps {
  settings: CompressionSettingsType;
  imageCount: number;
  isCompressing: boolean;
  livePreviewEnabled: boolean;
  onToggleLivePreview: (enabled: boolean) => void;
  onChange: (next: CompressionSettingsType) => void;
  onCompress: () => void;
  onResetSettings: () => void;
}

const TARGET_PRESETS: Array<{ label: string; value: number; unit: SizeUnit }> = [
  { label: '50 KB', value: 50, unit: 'KB' },
  { label: '100 KB', value: 100, unit: 'KB' },
  { label: '200 KB', value: 200, unit: 'KB' },
  { label: '500 KB', value: 500, unit: 'KB' },
  { label: '1 MB', value: 1, unit: 'MB' },
  { label: '2 MB', value: 2, unit: 'MB' },
];

const MODE_OPTIONS: Array<{
  id: CompressionMode;
  title: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: 'auto',
    title: 'Auto Compress',
    subtitle: 'Smart optimization keeping crisp visual quality',
    icon: Sparkles,
  },
  {
    id: 'target-size',
    title: 'Custom Target Size',
    subtitle: 'Binary search to hit your exact KB/MB budget',
    icon: Target,
  },
  {
    id: 'custom-quality',
    title: 'Custom Quality',
    subtitle: 'Manual quality slider from 1% to 100%',
    icon: Sliders,
  },
];

const FORMAT_OPTIONS: Array<{ value: OutputFormatOption; label: string }> = [
  { value: 'original', label: 'Original Format' },
  { value: 'image/jpeg', label: 'JPEG' },
  { value: 'image/png', label: 'PNG' },
  { value: 'image/webp', label: 'WebP' },
];

export const CompressionSettings: React.FC<CompressionSettingsProps> = ({
  settings,
  imageCount,
  isCompressing,
  livePreviewEnabled,
  onToggleLivePreview,
  onChange,
  onCompress,
  onResetSettings,
}) => {
  const update = (patch: Partial<CompressionSettingsType>) => {
    onChange({ ...settings, ...patch });
  };

  const isInvalidTarget =
    settings.mode === 'target-size' &&
    (!Number.isFinite(settings.targetSizeValue) || settings.targetSizeValue <= 0);

  return (
    <section
      aria-labelledby="compression-settings-heading"
      className="rounded-2xl border border-stone-200 bg-white p-5 shadow-card sm:p-6 dark:border-stone-800 dark:bg-stone-900"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-4 dark:border-stone-800">
        <div>
          <h2
            id="compression-settings-heading"
            className="text-base font-bold text-stone-900 sm:text-lg dark:text-white"
          >
            Compression Settings
          </h2>
          <p className="text-xs text-stone-500 dark:text-stone-400">
            Configure target size, quality, and output format
          </p>
        </div>

        <button
          type="button"
          onClick={onResetSettings}
          className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 px-3 py-1.5 text-xs font-medium text-stone-600 transition-colors hover:bg-stone-50 hover:text-stone-900 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800 dark:hover:text-white"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Reset Settings
        </button>
      </div>

      {/* Mode Selection */}
      <div className="mt-5">
        <span className="block text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
          Compression Mode
        </span>
        <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-3" role="radiogroup" aria-label="Compression mode">
          {MODE_OPTIONS.map((mode) => {
            const Icon = mode.icon;
            const active = settings.mode === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => update({ mode: mode.id })}
                className={`flex flex-col items-start rounded-xl border p-3.5 text-left transition-all ${
                  active
                    ? 'border-brand-500 bg-brand-50/70 ring-1 ring-brand-500/30 dark:border-brand-400 dark:bg-brand-950/40'
                    : 'border-stone-200 bg-stone-50/50 hover:border-stone-300 dark:border-stone-800 dark:bg-stone-800/30 dark:hover:border-stone-700'
                }`}
              >
                <div className="flex items-center gap-2">
                  <Icon
                    className={`h-4 w-4 ${
                      active
                        ? 'text-brand-600 dark:text-brand-400'
                        : 'text-stone-500 dark:text-stone-400'
                    }`}
                  />
                  <span className="text-sm font-semibold text-stone-900 dark:text-white">
                    {mode.title}
                  </span>
                </div>
                <p className="mt-1 text-xs leading-snug text-stone-500 dark:text-stone-400">
                  {mode.subtitle}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Mode-specific Controls */}
      <div className="mt-5 rounded-xl border border-stone-100 bg-stone-50/80 p-4 dark:border-stone-800 dark:bg-stone-950/50">
        {settings.mode === 'auto' && (
          <div className="flex items-start gap-2.5 text-xs text-stone-600 dark:text-stone-300">
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-brand-600 dark:text-brand-400" aria-hidden="true" />
            <p className="leading-relaxed">
              <strong>Auto Compress</strong> balances perceptual quality and file size automatically
              (approx. 78–85% perceptual encoding for JPEG/WebP and smart palette optimization for PNG)
              while keeping original dimensions intact.
            </p>
          </div>
        )}

        {settings.mode === 'target-size' && (
          <div className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="flex-1">
                <label
                  htmlFor="target-size-input"
                  className="block text-xs font-semibold text-stone-700 dark:text-stone-200"
                >
                  Desired Output File Size
                </label>
                <div className="mt-1.5 flex overflow-hidden rounded-xl border border-stone-300 bg-white focus-within:border-brand-500 focus-within:ring-2 focus-within:ring-brand-500/20 dark:border-stone-700 dark:bg-stone-900">
                  <input
                    id="target-size-input"
                    type="number"
                    min={1}
                    max={settings.targetSizeUnit === 'MB' ? 100 : 102400}
                    step="any"
                    value={settings.targetSizeValue || ''}
                    onChange={(e) => {
                      const val = parseFloat(e.target.value);
                      update({ targetSizeValue: Number.isNaN(val) ? 0 : val });
                    }}
                    placeholder="e.g. 200"
                    className="w-full bg-transparent px-3.5 py-2 text-sm font-semibold text-stone-900 focus:outline-none dark:text-white"
                  />
                  <select
                    aria-label="Target size unit"
                    value={settings.targetSizeUnit}
                    onChange={(e) =>
                      update({ targetSizeUnit: e.target.value as SizeUnit })
                    }
                    className="border-l border-stone-200 bg-stone-50 px-3 py-2 text-xs font-semibold text-stone-700 focus:outline-none dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200"
                  >
                    <option value="KB">KB</option>
                    <option value="MB">MB</option>
                  </select>
                </div>
                {isInvalidTarget && (
                  <p className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400">
                    Please enter a target size greater than 0.
                  </p>
                )}
              </div>
            </div>

            {/* Presets */}
            <div>
              <span className="block text-xs font-medium text-stone-500 dark:text-stone-400">
                Quick Presets
              </span>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {TARGET_PRESETS.map((preset) => {
                  const isMatch =
                    settings.targetSizeValue === preset.value &&
                    settings.targetSizeUnit === preset.unit;
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() =>
                        update({
                          targetSizeValue: preset.value,
                          targetSizeUnit: preset.unit,
                        })
                      }
                      className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                        isMatch
                          ? 'bg-accent-600 text-white shadow-sm'
                          : 'border border-stone-200 bg-white text-stone-700 hover:border-brand-300 hover:text-accent-600 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-300 dark:hover:border-brand-500'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Allow Resize Toggle */}
            <label className="flex cursor-pointer items-start gap-2.5 pt-1">
              <input
                type="checkbox"
                checked={settings.allowResize}
                onChange={(e) => update({ allowResize: e.target.checked })}
                className="mt-0.5 h-4 w-4 rounded border-stone-300 accent-accent-600 text-accent-600 focus:ring-brand-500"
              />
              <span className="text-xs leading-relaxed text-stone-600 dark:text-stone-300">
                <strong className="font-semibold text-stone-800 dark:text-stone-100">
                  Allow automatic resizing
                </strong>{' '}
                if quality reduction alone cannot reach the target size (aspect ratio is always preserved).
              </span>
            </label>
          </div>
        )}

        {settings.mode === 'custom-quality' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label
                htmlFor="custom-quality-slider"
                className="text-xs font-semibold text-stone-700 dark:text-stone-200"
              >
                Compression Quality
              </label>
              <span className="rounded-lg bg-brand-100 px-2.5 py-0.5 text-xs font-bold text-brand-700 dark:bg-brand-950 dark:text-brand-300">
                {settings.customQuality}%
              </span>
            </div>

            <input
              id="custom-quality-slider"
              type="range"
              min={1}
              max={100}
              value={settings.customQuality}
              onChange={(e) => update({ customQuality: Number(e.target.value) })}
              className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-stone-200 accent-accent-600 dark:bg-stone-700"
            />

            <div className="flex justify-between text-[11px] text-stone-500 dark:text-stone-400">
              <span>1% (Smallest size)</span>
              <span>50%</span>
              <span>100% (Max quality)</span>
            </div>

            {imageCount === 1 && (
              <label className="flex cursor-pointer items-center gap-2 pt-1 text-xs text-stone-600 dark:text-stone-300">
                <input
                  type="checkbox"
                  checked={livePreviewEnabled}
                  onChange={(e) => onToggleLivePreview(e.target.checked)}
                  className="h-4 w-4 rounded border-stone-300 accent-accent-600 text-accent-600 focus:ring-brand-500"
                />
                Real-time compression preview when adjusting quality
              </label>
            )}
          </div>
        )}
      </div>

      {/* Output Format Selection */}
      <div className="mt-5">
        <span className="block text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
          Output Format
        </span>
        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4" role="radiogroup" aria-label="Output format">
          {FORMAT_OPTIONS.map((fmt) => {
            const active = settings.outputFormat === fmt.value;
            return (
              <button
                key={fmt.value}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => update({ outputFormat: fmt.value })}
                className={`rounded-xl border px-3 py-2 text-xs font-semibold transition-all ${
                  active
                    ? 'border-accent-600 bg-accent-600 text-white shadow-sm'
                    : 'border-stone-200 bg-white text-stone-700 hover:border-stone-300 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200 dark:hover:border-stone-600'
                }`}
              >
                {fmt.label}
              </button>
            );
          })}
        </div>
        <p className="mt-2.5 flex items-start gap-2 text-xs text-stone-500 dark:text-stone-400">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-500" aria-hidden="true" />
          <span>
            <strong>Tip:</strong> JPEG and WebP are generally better for reducing file size, while
            PNG is useful when transparency or lossless output is required.
          </span>
        </p>
      </div>

      {/* Primary Action */}
      <div className="mt-6 flex flex-wrap items-center justify-end gap-3 border-t border-stone-100 pt-4 dark:border-stone-800">
        <button
          type="button"
          disabled={imageCount === 0 || isCompressing || isInvalidTarget}
          onClick={onCompress}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-500 to-accent-600 px-6 py-3 text-sm font-semibold text-white shadow-md transition-all hover:from-brand-600 hover:to-accent-700 hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
        >
          <Zap className="h-4 w-4" aria-hidden="true" />
          {isCompressing
            ? 'Compressing...'
            : imageCount > 1
              ? `Compress ${imageCount} Images`
              : 'Compress Image'}
        </button>
      </div>
    </section>
  );
};
