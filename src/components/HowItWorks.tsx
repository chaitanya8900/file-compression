import React from 'react';
import { DownloadCloud, Sliders, Upload } from 'lucide-react';

const STEPS = [
  {
    step: '01',
    icon: Upload,
    title: 'Upload Your Images',
    description:
      'Drag and drop one or multiple JPG, PNG, or WebP files. File signatures and dimensions are validated locally in milliseconds.',
  },
  {
    step: '02',
    icon: Sliders,
    title: 'Set Target Size or Quality',
    description:
      'Pick Custom Target Size (e.g., 100 KB or 500 KB), Auto Compress, or Custom Quality, and choose your preferred output format.',
  },
  {
    step: '03',
    icon: DownloadCloud,
    title: 'Compare & Download',
    description:
      'Inspect the before/after slider, verify exact output file size and dimensions, and download individual files or a batch ZIP.',
  },
];

export const HowItWorks: React.FC = () => {
  return (
    <section
      id="how-it-works"
      className="border-t border-stone-200/80 bg-stone-50 py-16 dark:border-stone-800 dark:bg-stone-900/40"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="text-xs font-bold uppercase tracking-widest text-brand-600 dark:text-brand-400">
            How It Works
          </span>
          <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-stone-900 sm:text-3xl dark:text-white">
            Three steps to lighter, faster images
          </h2>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
          {STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="relative rounded-2xl border border-stone-200 bg-white p-6 shadow-card dark:border-stone-800 dark:bg-stone-900"
              >
                <div className="flex items-center justify-between">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-accent-600 text-white shadow-sm">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="text-2xl font-black text-stone-200 dark:text-stone-800">
                    {item.step}
                  </span>
                </div>
                <h3 className="mt-4 text-base font-bold text-stone-900 dark:text-white">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-stone-600 dark:text-stone-400">
                  {item.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
