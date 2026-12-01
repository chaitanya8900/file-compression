import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';

interface FAQItem {
  question: string;
  answer: string;
}

const FAQ_ITEMS: FAQItem[] = [
  {
    question: 'How does image compression work?',
    answer:
      'ImageShrink decodes your image locally in a Web Worker, optionally scales dimensions while preserving aspect ratio, and re-encodes pixels using perceptual JPEG/WebP compression or color-palette quantization for PNG. In Custom Target Size mode, it uses binary search across quality levels (and gradual resizing if permitted) to fit under your chosen byte budget.',
  },
  {
    question: 'Will image quality decrease?',
    answer:
      'Lossy compression (JPEG, WebP, or quantized PNG) trades tiny, often imperceptible visual details for dramatic file size reductions. Using moderate quality settings (75–85%) or Auto Compress preserves crisp visual clarity, while very small target sizes on large images may introduce visible softening or require resizing.',
  },
  {
    question: 'Can I compress an image to exactly 100 KB?',
    answer:
      'ImageShrink aims to get as close as possible to 100 KB without exceeding it. However, an exact target file size cannot always be guaranteed without compromising image quality or reducing dimensions—especially for high-resolution images or lossless PNGs. If a target cannot be reached within safe quality/resolution thresholds, ImageShrink clearly notifies you and shows the true achieved size instead of faking a result.',
  },
  {
    question: 'Which image formats are supported?',
    answer:
      'ImageShrink supports JPEG (.jpg, .jpeg), PNG (.png), and WebP (.webp) for both input and output. You can keep the original format or convert between formats—for example, converting a large PNG photo to WebP or JPEG for much smaller files, while keeping PNG when transparency or lossless output is needed.',
  },
  {
    question: 'Are my uploaded images stored on your server?',
    answer:
      'No. Your images are never uploaded to or stored on any server. All validation, compression, resizing, and ZIP packaging happen 100% locally inside your web browser, and temporary object URLs are automatically revoked when you remove images or leave the page.',
  },
  {
    question: 'Can I compress multiple images at once?',
    answer:
      'Yes! You can drag and drop or select multiple images in a single session, compress the entire batch with one click, inspect individual before/after previews, download files individually, or export every compressed image together as a single ZIP archive.',
  },
  {
    question: 'Is ImageShrink free to use?',
    answer:
      'Yes, ImageShrink is completely free to use with no account registration, watermarks, or server-side upload limits.',
  },
];

export const FAQ: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(2);

  return (
    <section
      id="faq"
      className="border-t border-stone-200/80 bg-white py-16 dark:border-stone-800 dark:bg-stone-950"
    >
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <span className="text-xs font-bold uppercase tracking-widest text-brand-600 dark:text-brand-400">
            FAQ
          </span>
          <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-stone-900 sm:text-3xl dark:text-white">
            Frequently Asked Questions
          </h2>
          <p className="mt-3 text-sm text-stone-600 dark:text-stone-400">
            Clear, honest answers about browser-side compression, quality, and target sizes.
          </p>
        </div>

        <div className="mt-10 space-y-3">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openIndex === idx;
            const panelId = `faq-panel-${idx}`;
            const buttonId = `faq-button-${idx}`;

            return (
              <div
                key={item.question}
                className="overflow-hidden rounded-2xl border border-stone-200 bg-stone-50/50 transition-colors dark:border-stone-800 dark:bg-stone-900/60"
              >
                <button
                  id={buttonId}
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-stone-900 transition-colors hover:bg-stone-100/70 sm:text-base dark:text-white dark:hover:bg-stone-800/50"
                >
                  <span>{item.question}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-stone-500 transition-transform duration-200 ${
                      isOpen ? 'rotate-180 text-brand-600 dark:text-brand-400' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      id={panelId}
                      role="region"
                      aria-labelledby={buttonId}
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="overflow-hidden"
                    >
                      <p className="border-t border-stone-200/70 px-5 py-4 text-sm leading-relaxed text-stone-600 dark:border-stone-800 dark:text-stone-300">
                        {item.answer}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
