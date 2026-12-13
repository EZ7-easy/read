import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  BookMarked,
  BookOpen,
  Clock,
  Library,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import ThemeSwitcher from '../components/ThemeSwitcher.jsx';
import ReaderSkeleton from '../components/ReaderSkeleton.jsx';
import { useApp } from '../context/AppContext.jsx';
import { extractArticleApi } from '../utils/api.js';
import { getCachedArticle, setCachedArticle } from '../utils/storage.js';

export default function HomePage() {
  const navigate = useNavigate();
  const { library, urlInputRef, addToast } = useApp();

  const [urlInput, setUrlInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleExtract = async (targetUrl) => {
    const raw = (targetUrl ?? urlInput).trim();
    if (!raw) {
      setError('Please paste an article URL to read.');
      urlInputRef.current?.focus();
      return;
    }

    setError(null);
    const cached = getCachedArticle(raw);
    if (cached) {
      navigate(`/read?url=${encodeURIComponent(cached.url || raw)}`);
      return;
    }

    setLoading(true);
    try {
      const article = await extractArticleApi(raw);
      setCachedArticle(raw, article);
      if (article.url && article.url !== raw) {
        setCachedArticle(article.url, article);
      }
      navigate(`/read?url=${encodeURIComponent(article.url || raw)}`);
    } catch (err) {
      const msg = err.message || 'Could not extract article from that URL.';
      setError(msg);
      addToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  const onSubmit = (e) => {
    e.preventDefault();
    handleExtract();
  };

  const recentArticles = library.slice(0, 3);

  return (
    <div className="min-h-screen flex flex-col bg-theme-bg text-theme-text transition-colors duration-150">
      {/* Top navigation */}
      <nav className="border-b border-theme-border">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <Link
            to="/"
            className="inline-flex items-center gap-2 font-semibold text-theme-text tracking-tight focus:outline-none focus:ring-2 focus:ring-theme-accent rounded-md px-1"
          >
            <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-theme-accent text-theme-accent-fg">
              <BookOpen className="w-4 h-4" />
            </span>
            <span>Article Reader</span>
          </Link>

          <div className="flex items-center gap-2.5">
            <ThemeSwitcher />
            <Link
              to="/library"
              aria-label="Open Library"
              className="inline-flex items-center gap-1.5 rounded-lg border border-theme-border bg-theme-surface px-3 py-1.5 text-xs font-medium text-theme-text hover:border-theme-accent transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-theme-accent"
            >
              <Library className="w-3.5 h-3.5 text-theme-accent" />
              <span>Library</span>
              {library.length > 0 && (
                <span className="rounded-full bg-theme-accent/15 text-theme-accent px-1.5 py-0.5 text-[10px] font-semibold tabular-nums">
                  {library.length}
                </span>
              )}
            </Link>
          </div>
        </div>
      </nav>

      {/* Main hero */}
      <main className="flex-1 flex flex-col items-center justify-center px-4 sm:px-6 py-12">
        {loading ? (
          <div className="w-full max-w-2xl">
            <p className="text-center text-sm text-theme-muted mb-2">
              Extracting clean article content...
            </p>
            <ReaderSkeleton />
          </div>
        ) : (
          <div className="w-full max-w-2xl">
            <div className="text-center mb-8">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-theme-border bg-theme-surface px-3 py-1 text-xs font-medium text-theme-muted mb-4">
                <Sparkles className="w-3.5 h-3.5 text-theme-accent" />
                <span>Distraction-free reading · Local-first</span>
              </div>
              <h1 className="font-serif text-3xl sm:text-5xl font-bold tracking-tight text-theme-text mb-3">
                Read any article without the clutter.
              </h1>
              <p className="text-sm sm:text-base text-theme-muted max-w-lg mx-auto leading-relaxed">
                Paste a web article URL to strip ads and sidebars, highlight passages, translate with Yandex, or listen aloud.
              </p>
            </div>

            {/* URL Form */}
            <form onSubmit={onSubmit} className="w-full" noValidate>
              <div className="flex flex-col sm:flex-row gap-2.5 p-1.5 rounded-xl border border-theme-border bg-theme-elevated shadow-sm focus-within:ring-2 focus-within:ring-theme-accent focus-within:border-theme-accent transition-all duration-150">
                <label htmlFor="article-url-input" className="sr-only">
                  Article URL
                </label>
                <input
                  id="article-url-input"
                  ref={urlInputRef}
                  type="url"
                  value={urlInput}
                  onChange={(e) => {
                    setUrlInput(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="Paste any article URL (https://...)"
                  autoComplete="url"
                  className="flex-1 bg-transparent px-3.5 py-2.5 text-sm sm:text-base text-theme-text placeholder:text-theme-muted focus:outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-theme-accent px-5 py-2.5 text-sm font-semibold text-theme-accent-fg hover:opacity-90 transition-opacity duration-150 focus:outline-none focus:ring-2 focus:ring-theme-accent focus:ring-offset-2"
                >
                  <span>Read</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </form>

            {/* Error state */}
            {error && (
              <div
                role="alert"
                className="mt-4 flex items-start justify-between gap-3 rounded-lg border border-red-500/30 bg-red-500/10 p-3.5 text-sm text-red-600 dark:text-red-400"
              >
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                  <span>{error}</span>
                </div>
                <button
                  type="button"
                  onClick={() => handleExtract()}
                  className="inline-flex items-center gap-1 rounded-md border border-red-500/30 px-2.5 py-1 text-xs font-medium hover:bg-red-500/15 shrink-0 focus:outline-none focus:ring-2 focus:ring-red-500"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Retry</span>
                </button>
              </div>
            )}

            {/* Recent saved articles */}
            {recentArticles.length > 0 && (
              <section className="mt-12" aria-label="Recently saved">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-theme-muted flex items-center gap-1.5">
                    <BookMarked className="w-3.5 h-3.5" />
                    <span>Recently Saved</span>
                  </h2>
                  <Link
                    to="/library"
                    className="text-xs font-medium text-theme-accent hover:underline"
                  >
                    View all ({library.length})
                  </Link>
                </div>

                <div className="grid gap-2.5 sm:grid-cols-3">
                  {recentArticles.map((item) => (
                    <Link
                      key={item.url}
                      to={`/read?url=${encodeURIComponent(item.url)}`}
                      className="group rounded-lg border border-theme-border bg-theme-surface p-3.5 hover:border-theme-accent transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-theme-accent"
                    >
                      <p className="text-[11px] font-medium text-theme-muted truncate mb-1">
                        {item.siteName || new URL(item.url).hostname}
                      </p>
                      <h3 className="text-sm font-semibold text-theme-text line-clamp-2 group-hover:text-theme-accent transition-colors">
                        {item.title}
                      </h3>
                      <div className="mt-2 flex items-center gap-1.5 text-[11px] text-theme-muted">
                        <Clock className="w-3 h-3" />
                        <span>{item.readingTimeMinutes || 1} min read</span>
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </main>

      {/* Shortcut hint footer */}
      <footer className="border-t border-theme-border py-3.5 px-4 text-center text-xs text-theme-muted">
        <div className="mx-auto max-w-5xl flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
          <span>
            <kbd className="rounded border border-theme-border bg-theme-surface px-1.5 py-0.5 font-mono text-[11px]">/</kbd> Focus URL
          </span>
          <span>
            <kbd className="rounded border border-theme-border bg-theme-surface px-1.5 py-0.5 font-mono text-[11px]">t</kbd> Cycle theme
          </span>
          <span>
            <kbd className="rounded border border-theme-border bg-theme-surface px-1.5 py-0.5 font-mono text-[11px]">l</kbd> Library
          </span>
          <span>
            <kbd className="rounded border border-theme-border bg-theme-surface px-1.5 py-0.5 font-mono text-[11px]">h</kbd> Highlights
          </span>
          <span>
            <kbd className="rounded border border-theme-border bg-theme-surface px-1.5 py-0.5 font-mono text-[11px]">+</kbd>{' '}
            <kbd className="rounded border border-theme-border bg-theme-surface px-1.5 py-0.5 font-mono text-[11px]">-</kbd> Font size
          </span>
        </div>
      </footer>
    </div>
  );
}
