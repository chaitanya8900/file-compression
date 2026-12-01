import React from 'react';
import { motion } from 'framer-motion';
import { Sparkles } from 'lucide-react';
import { ImageItem, ValidationFailure } from '../types/image';
import { UploadZone } from './UploadZone';

interface HeroProps {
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

export const Hero: React.FC<HeroProps> = (props) => {
  return (
    <section
      id="home"
      className="relative overflow-hidden bg-gradient-to-b from-brand-50/70 via-white to-stone-50 pb-10 pt-10 sm:pb-14 sm:pt-14 dark:from-stone-900 dark:via-stone-950 dark:to-stone-950"
    >
      {/* Subtle decorative radial blobs */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/2 h-72 w-[42rem] -translate-x-1/2 rounded-full bg-gradient-to-r from-brand-300/25 via-accent-400/20 to-brand-400/25 blur-3xl dark:from-brand-600/15 dark:via-accent-600/15 dark:to-brand-500/15"
      />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="mx-auto max-w-3xl text-center"
        >
          <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-200 bg-white/90 px-3.5 py-1 text-xs font-semibold text-brand-700 shadow-sm dark:border-brand-800/70 dark:bg-stone-900 dark:text-brand-300">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Custom Target File Size Compression
          </span>

          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-stone-900 sm:text-5xl dark:text-white">
            Compress Images.{' '}
            <span className="bg-gradient-to-r from-brand-500 to-accent-600 bg-clip-text text-transparent dark:from-brand-400 dark:to-accent-400">
              Not Quality.
            </span>
          </h1>

          <p className="mt-4 text-base leading-relaxed text-stone-600 sm:text-lg dark:text-stone-300">
            Reduce image file sizes in seconds. Choose your desired file size, optimize
            quality, and download instantly.
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.08 }}
          className="mx-auto mt-8 max-w-4xl"
        >
          <UploadZone {...props} />
        </motion.div>
      </div>
    </section>
  );
};
