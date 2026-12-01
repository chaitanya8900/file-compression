import React, { useEffect, useRef, useState } from 'react';
import { BatchProcessor } from '../components/BatchProcessor';
import { CompressionResults } from '../components/CompressionResults';
import { CompressionSettings } from '../components/CompressionSettings';
import { FAQ } from '../components/FAQ';
import { Features } from '../components/Features';
import { Footer } from '../components/Footer';
import { Hero } from '../components/Hero';
import { HowItWorks } from '../components/HowItWorks';
import { Navbar } from '../components/Navbar';
import { useImageCompression } from '../hooks/useImageCompression';

export const Home: React.FC = () => {
  const [isDark, setIsDark] = useState(false);
  const [livePreviewEnabled, setLivePreviewEnabled] = useState(true);

  const {
    items,
    activeItem,
    activeItemId,
    setActiveItemId,
    settings,
    setSettings,
    maxUploadMB,
    setMaxUploadMB,
    validationErrors,
    dismissValidationErrors,
    isValidating,
    isCompressing,
    batchSummary,
    addFiles,
    removeItem,
    clearAll,
    resetSettings,
    compressAll,
    compressSingle,
  } = useImageCompression();

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
  }, [isDark]);

  // Debounced real-time preview when adjusting custom quality on a single already-compressed image
  const liveTimerRef = useRef<number | null>(null);
  useEffect(() => {
    if (
      !livePreviewEnabled ||
      items.length !== 1 ||
      settings.mode !== 'custom-quality' ||
      !activeItem ||
      activeItem.status !== 'done'
    ) {
      return;
    }

    if (liveTimerRef.current) {
      window.clearTimeout(liveTimerRef.current);
    }
    liveTimerRef.current = window.setTimeout(() => {
      void compressSingle(activeItem.id);
    }, 220);

    return () => {
      if (liveTimerRef.current) {
        window.clearTimeout(liveTimerRef.current);
      }
    };
    // Only trigger when quality or format changes while live preview is active
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings.customQuality, settings.outputFormat, livePreviewEnabled]);

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900 transition-colors dark:bg-stone-950 dark:text-stone-100">
      <Navbar isDark={isDark} onToggleTheme={() => setIsDark((d) => !d)} />

      <main>
        <Hero
          items={items}
          activeItemId={activeItemId}
          maxUploadMB={maxUploadMB}
          isValidating={isValidating}
          validationErrors={validationErrors}
          onFilesAdded={addFiles}
          onSelectItem={setActiveItemId}
          onRemoveItem={removeItem}
          onClearAll={clearAll}
          onMaxUploadChange={setMaxUploadMB}
          onDismissErrors={dismissValidationErrors}
        />

        {items.length > 0 && (
          <div className="mx-auto max-w-5xl space-y-6 px-4 pb-16 sm:px-6 lg:px-8">
            <CompressionSettings
              settings={settings}
              imageCount={items.length}
              isCompressing={isCompressing}
              livePreviewEnabled={livePreviewEnabled}
              onToggleLivePreview={setLivePreviewEnabled}
              onChange={setSettings}
              onCompress={compressAll}
              onResetSettings={resetSettings}
            />

            {activeItem && (
              <CompressionResults
                item={activeItem}
                isCompressing={isCompressing}
                onCompressAgain={compressSingle}
                onReset={clearAll}
              />
            )}

            <BatchProcessor
              items={items}
              activeItemId={activeItemId}
              summary={batchSummary}
              onSelectItem={setActiveItemId}
              onRemoveItem={removeItem}
            />
          </div>
        )}

        <Features />
        <HowItWorks />
        <FAQ />
      </main>

      <Footer />
    </div>
  );
};
