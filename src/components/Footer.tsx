import React from 'react';
import { Lock, Minimize2 } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="border-t border-slate-200 bg-slate-50 py-10 dark:border-slate-800 dark:bg-slate-950">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 px-4 sm:flex-row sm:px-6 lg:px-8">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-brand-500 to-accent-600 text-white">
            <Minimize2 className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <p className="text-sm font-bold text-slate-900 dark:text-white">
              ImageShrink
            </p>
            <p className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
              <Lock className="h-3 w-3 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              100% client-side compression — no server uploads
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-slate-500 dark:text-slate-400">
          <a href="#home" className="hover:text-brand-600 dark:hover:text-brand-400">
            Home
          </a>
          <a href="#features" className="hover:text-brand-600 dark:hover:text-brand-400">
            Features
          </a>
          <a href="#how-it-works" className="hover:text-brand-600 dark:hover:text-brand-400">
            How It Works
          </a>
          <a href="#faq" className="hover:text-brand-600 dark:hover:text-brand-400">
            FAQ
          </a>
        </div>
      </div>
    </footer>
  );
};
