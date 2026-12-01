import React from 'react';
import {
  Archive,
  Cpu,
  FileCheck2,
  ShieldCheck,
  SlidersHorizontal,
  Target,
} from 'lucide-react';

const FEATURES = [
  {
    icon: Target,
    title: 'Custom Target File Size',
    description:
      'Need an image under 100 KB or 500 KB for a form or web budget? Our binary-search compressor converges on your exact size limit.',
  },
  {
    icon: ShieldCheck,
    title: '100% Browser-Side Privacy',
    description:
      'Your images never leave your device. Every decode, resize, and encode runs locally inside isolated Web Workers.',
  },
  {
    icon: SlidersHorizontal,
    title: 'Three Precision Modes',
    description:
      'Switch effortlessly between Auto Compress, Custom Target Size, and manual 1–100% Quality control.',
  },
  {
    icon: Archive,
    title: 'Batch Processing & ZIP Export',
    description:
      'Drop dozens of images at once, monitor individual progress, inspect every comparison, and download everything as a single ZIP.',
  },
  {
    icon: FileCheck2,
    title: 'Smart Format & Alpha Support',
    description:
      'Convert between JPEG, PNG, and WebP while preserving alpha transparency whenever your chosen format supports it.',
  },
  {
    icon: Cpu,
    title: 'Non-Blocking Web Workers',
    description:
      'OffscreenCanvas and quantized PNG encoding run off the main thread so the UI stays smooth even with large photos.',
  },
];

export const Features: React.FC = () => {
  return (
    <section
      id="features"
      className="border-t border-slate-200/80 bg-white py-16 dark:border-slate-800 dark:bg-slate-950"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="text-xs font-bold uppercase tracking-widest text-brand-600 dark:text-brand-400">
            Features
          </span>
          <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
            Engineered for precision, speed, and privacy
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            Everything you need to optimize photos, graphics, and product assets without
            uploading a single byte to external servers.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feat) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.title}
                className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-6 transition-all hover:-translate-y-0.5 hover:border-brand-200 hover:bg-white hover:shadow-soft dark:border-slate-800 dark:bg-slate-900/60 dark:hover:border-brand-800 dark:hover:bg-slate-900"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-brand-50 to-accent-100 text-brand-600 dark:from-brand-950 dark:to-accent-700/30 dark:text-brand-400">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="mt-4 text-base font-bold text-slate-900 dark:text-white">
                  {feat.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  {feat.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
