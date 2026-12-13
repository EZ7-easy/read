import React from 'react';
import { motion } from 'framer-motion';
import { ArrowLeftRight, Copy, Loader2, RefreshCw, X } from 'lucide-react';
import { TRANSLATE_LANGUAGES } from '../utils/constants.js';

export default function TranslatePopover({
  open,
  position,
  sourceText,
  detectedSourceLang,
  targetLang,
  translatedText,
  loading,
  error,
  onChangeTargetLang,
  onSwap,
  onCopy,
  onRetry,
  onClose,
}) {
  if (!open || !position) return null;

  const sourceLabel =
    TRANSLATE_LANGUAGES.find((l) => l.code === detectedSourceLang)?.short ||
    (detectedSourceLang && detectedSourceLang !== 'auto'
      ? detectedSourceLang.toUpperCase()
      : 'AUTO');

  return (
    <motion.div
      initial={{ opacity: 0, y: 8, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 6, scale: 0.96 }}
      transition={{ duration: 0.15 }}
      style={{
        left: `${position.x}px`,
        top: `${position.y}px`,
        transform: 'translate(-50%, 10px)',
      }}
      role="dialog"
      aria-label="Translation"
      className="fixed z-50 w-80 sm:w-96 max-w-[calc(100vw-24px)] rounded-lg border border-theme-border bg-theme-elevated p-3.5 shadow-xl"
    >
      <div className="flex items-center justify-between gap-2 pb-2.5 mb-2.5 border-b border-theme-border">
        <div className="flex items-center gap-1.5 text-xs">
          <span className="inline-flex items-center rounded bg-theme-surface px-2 py-1 font-semibold text-theme-text border border-theme-border">
            {sourceLabel}
          </span>

          <button
            type="button"
            onClick={onSwap}
            disabled={loading || !translatedText}
            aria-label="Swap languages and re-translate"
            title="Swap languages"
            className="rounded p-1 text-theme-muted hover:text-theme-text hover:bg-theme-surface disabled:opacity-40 transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-theme-accent"
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
          </button>

          <select
            value={targetLang}
            onChange={(e) => onChangeTargetLang(e.target.value)}
            aria-label="Target translation language"
            className="rounded border border-theme-border bg-theme-surface px-2 py-1 text-xs font-medium text-theme-text focus:outline-none focus:ring-2 focus:ring-theme-accent"
          >
            {TRANSLATE_LANGUAGES.map((lang) => (
              <option key={lang.code} value={lang.code}>
                {lang.short} · {lang.label}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close translation popover"
          className="rounded p-1 text-theme-muted hover:text-theme-text hover:bg-theme-surface transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-theme-accent"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="max-h-52 overflow-y-auto text-sm leading-relaxed">
        {loading ? (
          <div className="flex items-center gap-2 py-4 text-theme-muted justify-center">
            <Loader2 className="w-4 h-4 animate-spin text-theme-accent" />
            <span>Translating with Yandex...</span>
          </div>
        ) : error ? (
          <div className="rounded-md bg-red-500/10 border border-red-500/25 p-2.5 text-xs text-red-500">
            <p className="mb-2">{error}</p>
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-1 font-medium underline hover:opacity-80"
            >
              <RefreshCw className="w-3 h-3" />
              Retry
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            <p className="text-xs text-theme-muted line-clamp-2 italic">“{sourceText}”</p>
            <p className="text-theme-text whitespace-pre-wrap">{translatedText}</p>
          </div>
        )}
      </div>

      {!loading && !error && translatedText && (
        <div className="mt-3 pt-2 border-t border-theme-border flex justify-end">
          <button
            type="button"
            onClick={() => onCopy(translatedText)}
            className="inline-flex items-center gap-1.5 rounded-md bg-theme-surface border border-theme-border px-2.5 py-1 text-xs font-medium text-theme-text hover:border-theme-accent transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-theme-accent"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>Copy</span>
          </button>
        </div>
      )}
    </motion.div>
  );
}
