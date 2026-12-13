import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import DOMPurify from 'dompurify';
import { AnimatePresence } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  Clock,
  ExternalLink,
  RefreshCw,
} from 'lucide-react';
import ReaderToolbar from '../components/ReaderToolbar.jsx';
import ReaderSkeleton from '../components/ReaderSkeleton.jsx';
import SelectionToolbar from '../components/SelectionToolbar.jsx';
import HighlightPopover from '../components/HighlightPopover.jsx';
import TranslatePopover from '../components/TranslatePopover.jsx';
import HighlightsSidebar from '../components/HighlightsSidebar.jsx';
import { useApp } from '../context/AppContext.jsx';
import { useSpeechSynthesis } from '../hooks/useSpeechSynthesis.js';
import { extractArticleApi, translateBatchApi, translateTextApi } from '../utils/api.js';
import { exportArticleToMarkdown, exportArticleToPdf } from '../utils/export.js';
import { applyHighlightsToDom, getSelectionOffsets } from '../utils/highlights.js';
import {
  getCachedArticle,
  getHighlightsForUrl,
  saveHighlightsForUrl,
  setCachedArticle,
} from '../utils/storage.js';

function sanitizeArticleHtml(html) {
  return DOMPurify.sanitize(html || '', {
    USE_PROFILES: { html: true },
    ADD_ATTR: ['target', 'rel', 'loading', 'referrerpolicy'],
  });
}

async function translateHtmlContent(sanitizedHtml, targetLang) {
  const parser = new DOMParser();
  const doc = parser.parseFromString(`<div id="ar-tr-root">${sanitizedHtml}</div>`, 'text/html');
  const root = doc.getElementById('ar-tr-root');
  if (!root) return sanitizedHtml;

  const blocks = Array.from(
    root.querySelectorAll('p, h1, h2, h3, h4, h5, h6, li, blockquote, figcaption')
  ).filter((el) => !el.querySelector('p, h1, h2, h3, h4, h5, h6, li, blockquote'));

  if (blocks.length === 0) {
    const rawText = root.textContent?.trim();
    if (!rawText) return sanitizedHtml;
    const res = await translateTextApi({ text: rawText, targetLang });
    return `<p>${res.translatedText}</p>`;
  }

  const texts = blocks.map((el) => el.textContent?.trim() || '');
  const nonEmptyIndices = [];
  const nonEmptyTexts = [];
  texts.forEach((t, idx) => {
    if (t) {
      nonEmptyIndices.push(idx);
      nonEmptyTexts.push(t);
    }
  });

  if (nonEmptyTexts.length === 0) return sanitizedHtml;

  const res = await translateBatchApi({ texts: nonEmptyTexts, targetLang });
  const translated = res.translations || [];
  nonEmptyIndices.forEach((blockIdx, i) => {
    if (translated[i]) {
      blocks[blockIdx].textContent = translated[i];
    }
  });

  return sanitizeArticleHtml(root.innerHTML);
}

export default function ReaderPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const articleUrl = searchParams.get('url') || '';

  const {
    settings,
    updateSettings,
    isInLibrary,
    toggleSaveArticle,
    markArticleRead,
    addToast,
  } = useApp();

  const [article, setArticle] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [highlights, setHighlights] = useState([]);
  const [highlightsOpen, setHighlightsOpen] = useState(false);

  // Selection toolbar state
  const [selectionState, setSelectionState] = useState(null); // { text, startOffset, endOffset, position }

  // Clicked highlight popover state
  const [activeHighlight, setActiveHighlight] = useState(null); // { highlight, position }

  // Translation popover state
  const [translateState, setTranslateState] = useState({
    open: false,
    position: null,
    sourceText: '',
    sourceLang: 'auto',
    detectedSourceLang: 'auto',
    targetLang: settings.targetLang,
    translatedText: '',
    loading: false,
    error: null,
  });

  // Full-article translation state
  const [fullTranslateActive, setFullTranslateActive] = useState(false);
  const [fullTranslateLoading, setFullTranslateLoading] = useState(false);
  const [translatedCache, setTranslatedCache] = useState({}); // { [lang]: { title, html } }

  // Reading progress
  const [scrollProgress, setScrollProgress] = useState(0);
  const [exportingPdf, setExportingPdf] = useState(false);

  const articleExportRef = useRef(null);
  const bodyRef = useRef(null);

  const loadArticle = useCallback(
    async (forceRefresh = false) => {
      if (!articleUrl) {
        setLoading(false);
        setError('No article URL provided.');
        return;
      }

      setError(null);
      if (!forceRefresh) {
        const cached = getCachedArticle(articleUrl);
        if (cached) {
          setArticle(cached);
          setLoading(false);
          return;
        }
      }

      setLoading(true);
      try {
        const data = await extractArticleApi(articleUrl);
        setCachedArticle(articleUrl, data);
        if (data.url && data.url !== articleUrl) {
          setCachedArticle(data.url, data);
        }
        setArticle(data);
      } catch (err) {
        setError(err.message || 'Failed to load article.');
      } finally {
        setLoading(false);
      }
    },
    [articleUrl]
  );

  useEffect(() => {
    setFullTranslateActive(false);
    setTranslatedCache({});
    setSelectionState(null);
    setActiveHighlight(null);
    setTranslateState((prev) => ({ ...prev, open: false }));
    loadArticle(false);
  }, [loadArticle]);

  const storageKeyUrl = article?.url || articleUrl;

  useEffect(() => {
    if (storageKeyUrl) {
      setHighlights(getHighlightsForUrl(storageKeyUrl));
    }
  }, [storageKeyUrl]);

  const sanitizedOriginalHtml = useMemo(
    () => sanitizeArticleHtml(article?.contentHtml || ''),
    [article?.contentHtml]
  );

  const displayedTitle =
    fullTranslateActive && translatedCache[settings.targetLang]?.title
      ? translatedCache[settings.targetLang].title
      : article?.title || '';

  const displayedHtml =
    fullTranslateActive && translatedCache[settings.targetLang]?.html
      ? translatedCache[settings.targetLang].html
      : sanitizedOriginalHtml;

  const activeTtsLang = fullTranslateActive ? settings.targetLang : article?.lang || 'en';
  const handleTtsError = useCallback((msg) => addToast(msg, 'error'), [addToast]);

  const tts = useSpeechSynthesis({
    containerRef: bodyRef,
    articleLang: activeTtsLang,
    rate: settings.ttsSpeed,
    onError: handleTtsError,
  });

  // Render sanitized HTML + re-apply highlights into bodyRef safely outside React's diff
  useEffect(() => {
    const container = bodyRef.current;
    if (!container || loading || !article) return;

    if (tts.status !== 'idle') {
      tts.stop();
    }

    container.innerHTML = displayedHtml;
    if (!fullTranslateActive) {
      applyHighlightsToDom(container, highlights);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [displayedHtml, highlights, fullTranslateActive, loading, article]);

  // Reading progress & auto-mark read at 80%
  useEffect(() => {
    const updateProgress = () => {
      const docEl = document.documentElement;
      const scrollTop = window.scrollY || docEl.scrollTop;
      const scrollable = docEl.scrollHeight - window.innerHeight;
      if (scrollable <= 0) {
        setScrollProgress(100);
        return;
      }
      const pct = Math.min(100, Math.max(0, Math.round((scrollTop / scrollable) * 100)));
      setScrollProgress(pct);
      if (pct >= 80 && storageKeyUrl) {
        markArticleRead(storageKeyUrl);
      }
    };

    updateProgress();
    window.addEventListener('scroll', updateProgress, { passive: true });
    window.addEventListener('resize', updateProgress);
    return () => {
      window.removeEventListener('scroll', updateProgress);
      window.removeEventListener('resize', updateProgress);
    };
  }, [article, storageKeyUrl, markArticleRead]);

  // Keyboard shortcuts specific to Reader (`h` and `Esc`)
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setSelectionState(null);
        setActiveHighlight(null);
        setTranslateState((prev) => ({ ...prev, open: false }));
        setHighlightsOpen(false);
        return;
      }

      const tag = document.activeElement?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || document.activeElement?.isContentEditable) {
        return;
      }

      if (e.key.toLowerCase() === 'h' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        setHighlightsOpen((open) => !open);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Text selection listener inside article body
  const handleMouseUp = useCallback(() => {
    if (fullTranslateActive) return;
    const container = bodyRef.current;
    if (!container) return;

    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || sel.rangeCount === 0) {
      setSelectionState(null);
      return;
    }

    const range = sel.getRangeAt(0);
    if (!container.contains(range.commonAncestorContainer)) {
      setSelectionState(null);
      return;
    }

    const text = sel.toString().trim();
    if (!text) {
      setSelectionState(null);
      return;
    }

    const offsets = getSelectionOffsets(container, range);
    if (!offsets) {
      setSelectionState(null);
      return;
    }

    const rect = range.getBoundingClientRect();
    const clampedX = Math.min(window.innerWidth - 130, Math.max(130, rect.left + rect.width / 2));
    const topY = Math.max(76, rect.top - 10);

    setActiveHighlight(null);
    setSelectionState({
      text,
      startOffset: offsets.startOffset,
      endOffset: offsets.endOffset,
      position: { x: clampedX, y: topY, bottomY: Math.min(window.innerHeight - 240, rect.bottom) },
    });
  }, [fullTranslateActive]);

  // Click existing <mark> highlight
  const handleArticleClick = useCallback(
    (e) => {
      const mark = e.target.closest?.('mark[data-highlight-id]');
      if (!mark) {
        if (!window.getSelection()?.toString()?.trim()) {
          setActiveHighlight(null);
        }
        return;
      }

      const hlId = mark.getAttribute('data-highlight-id');
      const found = highlights.find((h) => h.id === hlId);
      if (!found) return;

      const rect = mark.getBoundingClientRect();
      const clampedX = Math.min(window.innerWidth - 155, Math.max(155, rect.left + rect.width / 2));
      const clampedY = Math.min(window.innerHeight - 220, rect.bottom);

      setSelectionState(null);
      setActiveHighlight({
        highlight: found,
        position: { x: clampedX, y: clampedY },
      });
    },
    [highlights]
  );

  const createHighlight = (color) => {
    if (!selectionState || !storageKeyUrl) return;
    const newHighlight = {
      id: `hl-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      text: selectionState.text,
      color,
      note: '',
      createdAt: new Date().toISOString(),
      startOffset: selectionState.startOffset,
      endOffset: selectionState.endOffset,
    };

    const next = [...highlights, newHighlight];
    setHighlights(next);
    saveHighlightsForUrl(storageKeyUrl, next);
    setSelectionState(null);
    window.getSelection()?.removeAllRanges();
    addToast('Highlight saved', 'success');
  };

  const changeHighlightColor = (id, color) => {
    const next = highlights.map((h) => (h.id === id ? { ...h, color } : h));
    setHighlights(next);
    saveHighlightsForUrl(storageKeyUrl, next);
    setActiveHighlight((prev) =>
      prev && prev.highlight.id === id ? { ...prev, highlight: { ...prev.highlight, color } } : prev
    );
  };

  const saveHighlightNote = (id, note) => {
    const next = highlights.map((h) => (h.id === id ? { ...h, note } : h));
    setHighlights(next);
    saveHighlightsForUrl(storageKeyUrl, next);
    addToast('Note saved', 'success');
  };

  const deleteHighlight = (id) => {
    const next = highlights.filter((h) => h.id !== id);
    setHighlights(next);
    saveHighlightsForUrl(storageKeyUrl, next);
    setActiveHighlight(null);
    addToast('Highlight deleted', 'info');
  };

  const jumpToHighlight = (id) => {
    const el = bodyRef.current?.querySelector(`mark[data-highlight-id="${id}"]`);
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    el.classList.add('ar-highlight-pulse');
    window.setTimeout(() => {
      el.classList.remove('ar-highlight-pulse');
    }, 1400);
  };

  const runSelectionTranslation = async ({ text, targetLang, sourceLang = 'auto', position }) => {
    setTranslateState({
      open: true,
      position,
      sourceText: text,
      sourceLang,
      detectedSourceLang: sourceLang,
      targetLang,
      translatedText: '',
      loading: true,
      error: null,
    });

    try {
      const res = await translateTextApi({ text, targetLang, sourceLang });
      setTranslateState((prev) => ({
        ...prev,
        translatedText: res.translatedText,
        detectedSourceLang: res.detectedSourceLang || sourceLang,
        loading: false,
      }));
    } catch (err) {
      setTranslateState((prev) => ({
        ...prev,
        loading: false,
        error: err.message || 'Translation failed.',
      }));
    }
  };

  const handleOpenTranslateFromSelection = () => {
    if (!selectionState) return;
    const { text, position } = selectionState;
    setSelectionState(null);
    runSelectionTranslation({
      text,
      targetLang: settings.targetLang,
      sourceLang: 'auto',
      position: { x: position.x, y: position.bottomY },
    });
  };

  const handleSwapTranslation = () => {
    if (!translateState.translatedText) return;
    const nextTarget =
      translateState.detectedSourceLang && translateState.detectedSourceLang !== 'auto'
        ? translateState.detectedSourceLang
        : 'en';
    const nextSource = translateState.targetLang;
    runSelectionTranslation({
      text: translateState.translatedText,
      targetLang: nextTarget,
      sourceLang: nextSource,
      position: translateState.position,
    });
  };

  const handleCopyText = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      addToast('Copied to clipboard', 'success');
    } catch {
      addToast('Could not copy to clipboard', 'error');
    }
  };

  const translateFullArticleTo = async (langCode) => {
    if (!article) return;
    if (translatedCache[langCode]) {
      setFullTranslateActive(true);
      return;
    }

    setFullTranslateLoading(true);
    try {
      const [titleRes, bodyHtml] = await Promise.all([
        translateTextApi({ text: article.title, targetLang: langCode }),
        translateHtmlContent(sanitizedOriginalHtml, langCode),
      ]);

      setTranslatedCache((prev) => ({
        ...prev,
        [langCode]: {
          title: titleRes.translatedText || article.title,
          html: bodyHtml,
        },
      }));
      setFullTranslateActive(true);
      addToast(`Article translated to ${langCode.toUpperCase()}`, 'success');
    } catch (err) {
      addToast(err.message || 'Failed to translate article', 'error');
    } finally {
      setFullTranslateLoading(false);
    }
  };

  const handleToggleFullTranslate = () => {
    if (fullTranslateActive) {
      setFullTranslateActive(false);
      return;
    }
    translateFullArticleTo(settings.targetLang);
  };

  const handleChangeFullTranslateLang = (newLang) => {
    updateSettings({ targetLang: newLang });
    if (fullTranslateActive) {
      translateFullArticleTo(newLang);
    }
  };

  const handleToggleSave = () => {
    if (!article) return;
    const saved = toggleSaveArticle(article);
    addToast(saved ? 'Saved to Library' : 'Removed from Library', saved ? 'success' : 'info');
  };

  const handleExportMarkdown = () => {
    if (!article) return;
    exportArticleToMarkdown(article, highlights);
    addToast('Markdown downloaded', 'success');
  };

  const handleExportPdf = async () => {
    if (!article || !articleExportRef.current) return;
    setExportingPdf(true);
    try {
      await exportArticleToPdf(articleExportRef.current, displayedTitle || article.title);
      addToast('PDF exported', 'success');
    } catch {
      addToast('Failed to export PDF', 'error');
    } finally {
      setExportingPdf(false);
    }
  };

  const handleCopyLink = async () => {
    const shareUrl = `${window.location.origin}/read?url=${encodeURIComponent(storageKeyUrl)}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      addToast('Article reader link copied', 'success');
    } catch {
      addToast('Could not copy link', 'error');
    }
  };

  const remainingMinutes = useMemo(() => {
    if (!article?.readingTimeMinutes) return 0;
    const ratio = Math.max(0, 1 - scrollProgress / 100);
    return Math.ceil(article.readingTimeMinutes * ratio);
  }, [article?.readingTimeMinutes, scrollProgress]);

  const savedInLibrary = isInLibrary(storageKeyUrl);

  return (
    <div className="min-h-screen bg-theme-bg text-theme-text transition-colors duration-150">
      {/* Top reading progress bar */}
      <div
        role="progressbar"
        aria-valuenow={scrollProgress}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Reading progress"
        className="fixed top-0 left-0 right-0 z-50 h-[3px] bg-theme-border"
      >
        <div
          className="h-full bg-theme-accent transition-[width] duration-150 ease-out"
          style={{ width: `${scrollProgress}%` }}
        />
      </div>

      <ReaderToolbar
        title={displayedTitle}
        onBack={() => navigate(-1)}
        highlightsCount={highlights.length}
        highlightsOpen={highlightsOpen}
        onToggleHighlights={() => setHighlightsOpen((v) => !v)}
        isSaved={savedInLibrary}
        onToggleSave={handleToggleSave}
        tts={tts}
        fullTranslateActive={fullTranslateActive}
        fullTranslateLoading={fullTranslateLoading}
        onToggleFullTranslate={handleToggleFullTranslate}
        onChangeTargetLang={handleChangeFullTranslateLang}
        onExportMarkdown={handleExportMarkdown}
        onExportPdf={handleExportPdf}
        onCopyLink={handleCopyLink}
        exportingPdf={exportingPdf}
      />

      <main className="relative pb-24">
        {loading ? (
          <ReaderSkeleton />
        ) : error ? (
          <div className="mx-auto max-w-lg px-5 py-16 text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-500/10 text-red-500">
              <AlertCircle className="w-6 h-6" />
            </div>
            <h1 className="text-lg font-semibold text-theme-text mb-2">Unable to load article</h1>
            <p className="text-sm text-theme-muted mb-6">{error}</p>
            <div className="flex items-center justify-center gap-3">
              {articleUrl && (
                <button
                  type="button"
                  onClick={() => loadArticle(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-theme-accent px-4 py-2 text-sm font-medium text-theme-accent-fg hover:opacity-90"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>Retry</span>
                </button>
              )}
              <Link
                to="/"
                className="inline-flex items-center gap-1.5 rounded-lg border border-theme-border bg-theme-surface px-4 py-2 text-sm font-medium text-theme-text hover:border-theme-accent"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back home</span>
              </Link>
            </div>
          </div>
        ) : article ? (
          <article
            ref={articleExportRef}
            className="mx-auto px-5 sm:px-8 pt-10 transition-[max-width] duration-150"
            style={{ maxWidth: settings.readingWidth }}
          >
            {/* Article Header */}
            <header className="mb-8 pb-6 border-b border-theme-border">
              <div className="flex flex-wrap items-center gap-2 text-xs text-theme-muted mb-3">
                {article.siteName && (
                  <span className="font-semibold text-theme-accent uppercase tracking-wider">
                    {article.siteName}
                  </span>
                )}
                {article.publishedTime && (
                  <>
                    <span>·</span>
                    <time dateTime={article.publishedTime}>
                      {new Date(article.publishedTime).toLocaleDateString(undefined, {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                      })}
                    </time>
                  </>
                )}
                <span>·</span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  {article.readingTimeMinutes} min read ({article.wordCount?.toLocaleString()} words)
                </span>
              </div>

              <h1 className="font-serif text-3xl sm:text-4xl font-bold leading-tight tracking-tight text-theme-text mb-4">
                {displayedTitle}
              </h1>

              <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-theme-muted">
                {article.byline ? <span>By {article.byline}</span> : <span />}
                <a
                  href={article.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs text-theme-accent hover:underline"
                >
                  <span>Original source</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </header>

            {/* Article Body */}
            <div
              ref={bodyRef}
              onMouseUp={handleMouseUp}
              onTouchEnd={handleMouseUp}
              onClick={handleArticleClick}
              className="article-prose"
              style={{
                fontSize: `${settings.fontSize}px`,
                lineHeight: settings.lineHeight,
              }}
            />
          </article>
        ) : null}
      </main>

      {/* Sticky "X min left" indicator */}
      {!loading && !error && article && (
        <div
          aria-live="polite"
          className="fixed bottom-4 right-4 z-20 rounded-full border border-theme-border bg-theme-elevated/95 backdrop-blur px-3 py-1.5 text-xs font-medium text-theme-muted shadow-md"
        >
          {scrollProgress >= 98
            ? 'Finished · 100%'
            : `${remainingMinutes} min left · ${scrollProgress}%`}
        </div>
      )}

      {/* Selection floating toolbar */}
      <AnimatePresence>
        {selectionState && (
          <SelectionToolbar
            position={selectionState.position}
            onHighlight={createHighlight}
            onTranslate={handleOpenTranslateFromSelection}
            onCopy={() => {
              handleCopyText(selectionState.text);
              setSelectionState(null);
            }}
          />
        )}
      </AnimatePresence>

      {/* Clicked highlight popover */}
      <AnimatePresence>
        {activeHighlight && (
          <HighlightPopover
            highlight={activeHighlight.highlight}
            position={activeHighlight.position}
            onChangeColor={changeHighlightColor}
            onSaveNote={saveHighlightNote}
            onDelete={deleteHighlight}
            onClose={() => setActiveHighlight(null)}
          />
        )}
      </AnimatePresence>

      {/* Translation popover */}
      <AnimatePresence>
        {translateState.open && (
          <TranslatePopover
            open={translateState.open}
            position={translateState.position}
            sourceText={translateState.sourceText}
            detectedSourceLang={translateState.detectedSourceLang}
            targetLang={translateState.targetLang}
            translatedText={translateState.translatedText}
            loading={translateState.loading}
            error={translateState.error}
            onChangeTargetLang={(lang) => {
              updateSettings({ targetLang: lang });
              runSelectionTranslation({
                text: translateState.sourceText,
                targetLang: lang,
                sourceLang: translateState.sourceLang,
                position: translateState.position,
              });
            }}
            onSwap={handleSwapTranslation}
            onCopy={handleCopyText}
            onRetry={() =>
              runSelectionTranslation({
                text: translateState.sourceText,
                targetLang: translateState.targetLang,
                sourceLang: translateState.sourceLang,
                position: translateState.position,
              })
            }
            onClose={() => setTranslateState((prev) => ({ ...prev, open: false }))}
          />
        )}
      </AnimatePresence>

      {/* Highlights sidebar */}
      <HighlightsSidebar
        open={highlightsOpen}
        highlights={highlights}
        onClose={() => setHighlightsOpen(false)}
        onJumpTo={jumpToHighlight}
        onDelete={deleteHighlight}
      />
    </div>
  );
}
