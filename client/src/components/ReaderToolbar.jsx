import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  Columns2,
  Download,
  FileDown,
  FileText,
  Highlighter,
  Languages,
  Link2,
  Loader2,
  MoveVertical,
  Pause,
  Play,
  SlidersHorizontal,
  Square,
  Volume2,
} from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import {
  LINE_HEIGHT_OPTIONS,
  MAX_FONT_SIZE,
  MIN_FONT_SIZE,
  TRANSLATE_LANGUAGES,
  TTS_SPEEDS,
} from '../utils/constants.js';
import ThemeSwitcher from './ThemeSwitcher.jsx';

export default function ReaderToolbar({
  title,
  onBack,
  highlightsCount,
  highlightsOpen,
  onToggleHighlights,
  isSaved,
  onToggleSave,
  tts,
  fullTranslateActive,
  fullTranslateLoading,
  onToggleFullTranslate,
  onChangeTargetLang,
  onExportMarkdown,
  onExportPdf,
  onCopyLink,
  exportingPdf,
}) {
  const { settings, updateSettings, adjustFontSize } = useApp();
  const [exportOpen, setExportOpen] = useState(false);
  const [mobileControlsOpen, setMobileControlsOpen] = useState(false);
  const exportRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (exportRef.current && !exportRef.current.contains(e.target)) {
        setExportOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') {
        setExportOpen(false);
        setMobileControlsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const cycleLineHeight = () => {
    const idx = LINE_HEIGHT_OPTIONS.findIndex((opt) => opt.value === settings.lineHeight);
    const next = LINE_HEIGHT_OPTIONS[(idx + 1) % LINE_HEIGHT_OPTIONS.length];
    updateSettings({ lineHeight: next.value });
  };

  const toggleReadingWidth = () => {
    updateSettings({
      readingWidth: settings.readingWidth === '65ch' ? '90ch' : '65ch',
    });
  };

  const currentLineHeightLabel =
    LINE_HEIGHT_OPTIONS.find((opt) => opt.value === settings.lineHeight)?.label || '1.6';

  return (
    <header className="sticky top-[3px] z-30 border-b border-theme-border bg-theme-bg/95 backdrop-blur supports-[backdrop-filter]:bg-theme-bg/85 transition-colors duration-150">
      <div className="mx-auto max-w-7xl px-3 sm:px-5 h-14 flex items-center justify-between gap-2">
        {/* Left: Back + Title */}
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <button
            type="button"
            onClick={onBack}
            aria-label="Go back"
            className="inline-flex items-center gap-1 rounded-lg border border-theme-border bg-theme-surface px-2.5 py-1.5 text-xs font-medium text-theme-text hover:border-theme-accent transition-colors duration-150 shrink-0 focus:outline-none focus:ring-2 focus:ring-theme-accent"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden sm:inline">Back</span>
          </button>

          <p
            title={title}
            className="truncate text-sm font-semibold text-theme-text min-w-0"
          >
            {title || 'Loading article...'}
          </p>
        </div>

        {/* Center/Right: Desktop Toolbar Controls */}
        <div className="hidden lg:flex items-center gap-1.5 shrink-0">
          {/* Font size A- / A+ */}
          <div className="inline-flex items-center rounded-lg border border-theme-border bg-theme-surface p-0.5">
            <button
              type="button"
              onClick={() => adjustFontSize(-1)}
              disabled={settings.fontSize <= MIN_FONT_SIZE}
              aria-label="Decrease font size"
              title="Decrease font size (-)"
              className="rounded-md px-2 py-1 text-xs font-semibold text-theme-text hover:bg-theme-elevated disabled:opacity-40 focus:outline-none focus:ring-2 focus:ring-theme-accent"
            >
              A-
            </button>
            <span className="px-1 text-[11px] text-theme-muted tabular-nums">
              {settings.fontSize}px
            </span>
            <button
              type="button"
              onClick={() => adjustFontSize(1)}
              disabled={settings.fontSize >= MAX_FONT_SIZE}
              aria-label="Increase font size"
              title="Increase font size (+)"
              className="rounded-md px-2 py-1 text-xs font-semibold text-theme-text hover:bg-theme-elevated disabled:opacity-40 focus:outline-none focus:ring-2 focus:ring-theme-accent"
            >
              A+
            </button>
          </div>

          {/* Line height toggle */}
          <button
            type="button"
            onClick={cycleLineHeight}
            aria-label={`Line height: ${currentLineHeightLabel}`}
            title={`Line height: ${settings.lineHeight} (${currentLineHeightLabel})`}
            className="inline-flex items-center gap-1 rounded-lg border border-theme-border bg-theme-surface px-2 py-1.5 text-xs font-medium text-theme-text hover:border-theme-accent transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-theme-accent"
          >
            <MoveVertical className="w-3.5 h-3.5 text-theme-muted" />
            <span>{settings.lineHeight}</span>
          </button>

          {/* Width toggle */}
          <button
            type="button"
            onClick={toggleReadingWidth}
            aria-label={`Reading width: ${settings.readingWidth}`}
            title={`Toggle reading width (${settings.readingWidth})`}
            className="inline-flex items-center gap-1 rounded-lg border border-theme-border bg-theme-surface px-2 py-1.5 text-xs font-medium text-theme-text hover:border-theme-accent transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-theme-accent"
          >
            <Columns2 className="w-3.5 h-3.5 text-theme-muted" />
            <span>{settings.readingWidth}</span>
          </button>

          <ThemeSwitcher compact />

          {/* Translate entire article */}
          <div className="inline-flex items-center rounded-lg border border-theme-border bg-theme-surface p-0.5">
            <button
              type="button"
              onClick={onToggleFullTranslate}
              disabled={fullTranslateLoading}
              aria-label="Translate entire article"
              aria-pressed={fullTranslateActive}
              title="Translate entire article"
              className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-theme-accent ${
                fullTranslateActive
                  ? 'bg-theme-accent text-theme-accent-fg'
                  : 'text-theme-text hover:bg-theme-elevated'
              }`}
            >
              {fullTranslateLoading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Languages className="w-3.5 h-3.5" />
              )}
              <span>{fullTranslateActive ? 'Original' : 'Translate'}</span>
            </button>
            <select
              value={settings.targetLang}
              onChange={(e) => onChangeTargetLang(e.target.value)}
              aria-label="Article translation target language"
              className="bg-transparent px-1.5 py-1 text-xs font-medium text-theme-text focus:outline-none"
            >
              {TRANSLATE_LANGUAGES.map((l) => (
                <option key={l.code} value={l.code} className="bg-theme-elevated text-theme-text">
                  {l.short}
                </option>
              ))}
            </select>
          </div>

          {/* TTS controls */}
          <div className="inline-flex items-center rounded-lg border border-theme-border bg-theme-surface p-0.5">
            <button
              type="button"
              onClick={tts.togglePlayPause}
              aria-label={tts.status === 'playing' ? 'Pause text-to-speech' : 'Play text-to-speech'}
              title="Listen to article"
              className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-theme-accent ${
                tts.status !== 'idle'
                  ? 'bg-theme-accent text-theme-accent-fg'
                  : 'text-theme-text hover:bg-theme-elevated'
              }`}
            >
              {tts.status === 'playing' ? (
                <Pause className="w-3.5 h-3.5" />
              ) : (
                <Play className="w-3.5 h-3.5" />
              )}
              <span className="sr-only sm:not-sr-only">
                {tts.status === 'playing' ? 'Pause' : tts.status === 'paused' ? 'Resume' : 'Listen'}
              </span>
            </button>

            {tts.status !== 'idle' && (
              <button
                type="button"
                onClick={tts.stop}
                aria-label="Stop text-to-speech"
                title="Stop listening"
                className="rounded-md p-1 text-theme-muted hover:text-red-500 focus:outline-none focus:ring-2 focus:ring-red-500"
              >
                <Square className="w-3.5 h-3.5" />
              </button>
            )}

            <select
              value={settings.ttsSpeed}
              onChange={(e) => updateSettings({ ttsSpeed: Number(e.target.value) })}
              aria-label="Speech speed"
              title="Speech speed"
              className="bg-transparent px-1 py-1 text-xs font-medium text-theme-text focus:outline-none"
            >
              {TTS_SPEEDS.map((spd) => (
                <option key={spd} value={spd} className="bg-theme-elevated text-theme-text">
                  {spd}x
                </option>
              ))}
            </select>

            {tts.voices.length > 0 && (
              <select
                value={tts.selectedVoiceUri}
                onChange={(e) => tts.setSelectedVoiceUri(e.target.value)}
                aria-label="Speech voice"
                title="Speech voice"
                className="max-w-[95px] truncate bg-transparent px-1 py-1 text-xs text-theme-muted focus:outline-none"
              >
                {tts.voices.map((v) => (
                  <option key={v.voiceURI} value={v.voiceURI} className="bg-theme-elevated text-theme-text">
                    {v.name} ({v.lang})
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        {/* Always-visible right actions: Highlights, Save, Export, Mobile controls toggle */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onToggleHighlights}
            aria-label="Toggle highlights panel"
            aria-pressed={highlightsOpen}
            title="Highlights panel (h)"
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-theme-accent ${
              highlightsOpen
                ? 'border-theme-accent bg-theme-accent text-theme-accent-fg'
                : 'border-theme-border bg-theme-surface text-theme-text hover:border-theme-accent'
            }`}
          >
            <Highlighter className="w-3.5 h-3.5" />
            <span className="tabular-nums">{highlightsCount}</span>
          </button>

          <button
            type="button"
            onClick={onToggleSave}
            aria-label={isSaved ? 'Remove from library' : 'Save to library'}
            aria-pressed={isSaved}
            title={isSaved ? 'Saved in Library' : 'Save to Library'}
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-theme-accent ${
              isSaved
                ? 'border-theme-accent bg-theme-accent text-theme-accent-fg'
                : 'border-theme-border bg-theme-surface text-theme-text hover:border-theme-accent'
            }`}
          >
            {isSaved ? <BookmarkCheck className="w-3.5 h-3.5" /> : <Bookmark className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{isSaved ? 'Saved' : 'Save'}</span>
          </button>

          {/* Export dropdown */}
          <div className="relative" ref={exportRef}>
            <button
              type="button"
              onClick={() => setExportOpen((o) => !o)}
              aria-label="Export article"
              aria-expanded={exportOpen}
              title="Export or share"
              className="inline-flex items-center gap-1 rounded-lg border border-theme-border bg-theme-surface px-2.5 py-1.5 text-xs font-medium text-theme-text hover:border-theme-accent transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-theme-accent"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Export</span>
            </button>

            <AnimatePresence>
              {exportOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 6, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 4, scale: 0.96 }}
                  transition={{ duration: 0.15 }}
                  role="menu"
                  className="absolute right-0 mt-1.5 w-44 rounded-lg border border-theme-border bg-theme-elevated p-1 shadow-xl z-50"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setExportOpen(false);
                      onExportMarkdown();
                    }}
                    className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-xs text-theme-text hover:bg-theme-surface transition-colors"
                  >
                    <FileText className="w-3.5 h-3.5 text-theme-muted" />
                    <span>Export Markdown</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    disabled={exportingPdf}
                    onClick={() => {
                      setExportOpen(false);
                      onExportPdf();
                    }}
                    className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-xs text-theme-text hover:bg-theme-surface disabled:opacity-50 transition-colors"
                  >
                    <FileDown className="w-3.5 h-3.5 text-theme-muted" />
                    <span>{exportingPdf ? 'Generating PDF...' : 'Export PDF'}</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setExportOpen(false);
                      onCopyLink();
                    }}
                    className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-xs text-theme-text hover:bg-theme-surface transition-colors"
                  >
                    <Link2 className="w-3.5 h-3.5 text-theme-muted" />
                    <span>Copy link</span>
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Mobile/tablet controls toggle */}
          <button
            type="button"
            onClick={() => setMobileControlsOpen((v) => !v)}
            aria-label="Toggle reading settings"
            aria-expanded={mobileControlsOpen}
            className="lg:hidden inline-flex items-center justify-center rounded-lg border border-theme-border bg-theme-surface p-1.5 text-theme-text hover:border-theme-accent focus:outline-none focus:ring-2 focus:ring-theme-accent"
          >
            <SlidersHorizontal className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Responsive secondary drawer for mobile/tablet (< lg) */}
      <AnimatePresence>
        {mobileControlsOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="lg:hidden overflow-hidden border-t border-theme-border bg-theme-surface"
          >
            <div className="px-3 py-2.5 flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center rounded-lg border border-theme-border bg-theme-elevated p-0.5">
                <button
                  type="button"
                  onClick={() => adjustFontSize(-1)}
                  disabled={settings.fontSize <= MIN_FONT_SIZE}
                  aria-label="Decrease font size"
                  className="px-2 py-1 text-xs font-semibold"
                >
                  A-
                </button>
                <span className="px-1 text-[11px] text-theme-muted">{settings.fontSize}px</span>
                <button
                  type="button"
                  onClick={() => adjustFontSize(1)}
                  disabled={settings.fontSize >= MAX_FONT_SIZE}
                  aria-label="Increase font size"
                  className="px-2 py-1 text-xs font-semibold"
                >
                  A+
                </button>
              </div>

              <button
                type="button"
                onClick={cycleLineHeight}
                aria-label="Cycle line height"
                className="inline-flex items-center gap-1 rounded-lg border border-theme-border bg-theme-elevated px-2.5 py-1.5 text-xs"
              >
                <MoveVertical className="w-3.5 h-3.5" />
                <span>LH {settings.lineHeight}</span>
              </button>

              <button
                type="button"
                onClick={toggleReadingWidth}
                aria-label="Toggle reading width"
                className="inline-flex items-center gap-1 rounded-lg border border-theme-border bg-theme-elevated px-2.5 py-1.5 text-xs"
              >
                <Columns2 className="w-3.5 h-3.5" />
                <span>{settings.readingWidth}</span>
              </button>

              <ThemeSwitcher />

              <div className="inline-flex items-center rounded-lg border border-theme-border bg-theme-elevated p-0.5">
                <button
                  type="button"
                  onClick={onToggleFullTranslate}
                  disabled={fullTranslateLoading}
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium ${
                    fullTranslateActive ? 'bg-theme-accent text-theme-accent-fg' : ''
                  }`}
                >
                  {fullTranslateLoading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Languages className="w-3.5 h-3.5" />
                  )}
                  <span>{fullTranslateActive ? 'Original' : 'Translate'}</span>
                </button>
                <select
                  value={settings.targetLang}
                  onChange={(e) => onChangeTargetLang(e.target.value)}
                  aria-label="Article translation target language"
                  className="bg-transparent px-1.5 py-1 text-xs"
                >
                  {TRANSLATE_LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code} className="bg-theme-elevated text-theme-text">
                      {l.short}
                    </option>
                  ))}
                </select>
              </div>

              <div className="inline-flex items-center rounded-lg border border-theme-border bg-theme-elevated p-0.5">
                <button
                  type="button"
                  onClick={tts.togglePlayPause}
                  aria-label={tts.status === 'playing' ? 'Pause speech' : 'Play speech'}
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium ${
                    tts.status !== 'idle' ? 'bg-theme-accent text-theme-accent-fg' : ''
                  }`}
                >
                  {tts.status === 'playing' ? (
                    <Pause className="w-3.5 h-3.5" />
                  ) : (
                    <Volume2 className="w-3.5 h-3.5" />
                  )}
                  <span>{tts.status === 'playing' ? 'Pause' : 'Listen'}</span>
                </button>
                {tts.status !== 'idle' && (
                  <button
                    type="button"
                    onClick={tts.stop}
                    aria-label="Stop speech"
                    className="p-1 text-red-500"
                  >
                    <Square className="w-3.5 h-3.5" />
                  </button>
                )}
                <select
                  value={settings.ttsSpeed}
                  onChange={(e) => updateSettings({ ttsSpeed: Number(e.target.value) })}
                  aria-label="Speech speed"
                  className="bg-transparent px-1 py-1 text-xs"
                >
                  {TTS_SPEEDS.map((spd) => (
                    <option key={spd} value={spd} className="bg-theme-elevated text-theme-text">
                      {spd}x
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
