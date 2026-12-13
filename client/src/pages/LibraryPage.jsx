import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Circle,
  Clock,
  Plus,
  Search,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import ThemeSwitcher from '../components/ThemeSwitcher.jsx';
import { useApp } from '../context/AppContext.jsx';

const TABS = [
  { id: 'all', label: 'All' },
  { id: 'favorites', label: 'Favorites' },
  { id: 'unread', label: 'Unread' },
];

export default function LibraryPage() {
  const {
    library,
    toggleFavorite,
    toggleReadStatus,
    removeFromLibrary,
    clearLibraryItems,
    addToast,
  } = useApp();

  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState('all');
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return library.filter((item) => {
      if (activeTab === 'favorites' && !item.favorite) return false;
      if (activeTab === 'unread' && item.read) return false;
      if (!q) return true;
      return (
        (item.title || '').toLowerCase().includes(q) ||
        (item.siteName || '').toLowerCase().includes(q) ||
        (item.excerpt || '').toLowerCase().includes(q)
      );
    });
  }, [library, activeTab, search]);

  const handleClearAll = () => {
    clearLibraryItems();
    setConfirmClearOpen(false);
    addToast('Library cleared', 'info');
  };

  return (
    <div className="min-h-screen bg-theme-bg text-theme-text transition-colors duration-150">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-theme-border bg-theme-bg/95 backdrop-blur">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              to="/"
              aria-label="Back to home"
              className="inline-flex items-center gap-1.5 rounded-lg border border-theme-border bg-theme-surface px-2.5 py-1.5 text-xs font-medium text-theme-text hover:border-theme-accent transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-theme-accent"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Home</span>
            </Link>
            <h1 className="text-base sm:text-lg font-bold tracking-tight">Library</h1>
          </div>

          <div className="flex items-center gap-2">
            <ThemeSwitcher compact />
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 rounded-lg bg-theme-accent px-3 py-1.5 text-xs font-semibold text-theme-accent-fg hover:opacity-90 transition-opacity focus:outline-none focus:ring-2 focus:ring-theme-accent"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Read URL</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 sm:px-6 py-8">
        {/* Controls bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
          {/* Tabs */}
          <div
            role="tablist"
            aria-label="Library filter"
            className="inline-flex items-center rounded-lg border border-theme-border bg-theme-surface p-0.5 self-start"
          >
            {TABS.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.id)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-theme-accent ${
                    active
                      ? 'bg-theme-elevated text-theme-text shadow-sm'
                      : 'text-theme-muted hover:text-theme-text'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 flex-1 sm:max-w-md justify-end">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-theme-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search saved articles..."
                aria-label="Search saved articles"
                className="w-full rounded-lg border border-theme-border bg-theme-surface pl-9 pr-3 py-1.5 text-sm text-theme-text placeholder:text-theme-muted focus:outline-none focus:ring-2 focus:ring-theme-accent"
              />
            </div>

            {library.length > 0 && (
              <button
                type="button"
                onClick={() => setConfirmClearOpen(true)}
                className="inline-flex items-center gap-1 rounded-lg border border-theme-border bg-theme-surface px-3 py-1.5 text-xs font-medium text-red-500 hover:bg-red-500/10 hover:border-red-500/40 transition-colors shrink-0 focus:outline-none focus:ring-2 focus:ring-red-500"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear all</span>
              </button>
            )}
          </div>
        </div>

        {/* Empty states or Grid */}
        {library.length === 0 ? (
          <div className="rounded-xl border border-dashed border-theme-border bg-theme-surface/50 py-16 px-6 text-center">
            <BookOpen className="w-10 h-10 mx-auto mb-3 text-theme-muted opacity-60" />
            <h2 className="text-lg font-semibold text-theme-text mb-1.5">
              Your reading library is empty
            </h2>
            <p className="text-sm text-theme-muted max-w-md mx-auto mb-6">
              Save articles from the reader toolbar to build your distraction-free offline reading list.
            </p>
            <Link
              to="/"
              className="inline-flex items-center gap-2 rounded-lg bg-theme-accent px-4 py-2 text-sm font-semibold text-theme-accent-fg hover:opacity-90"
            >
              <Plus className="w-4 h-4" />
              <span>Open an article</span>
            </Link>
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-xl border border-theme-border bg-theme-surface/50 py-12 px-6 text-center">
            <p className="text-sm font-medium text-theme-text mb-1">No matching articles</p>
            <p className="text-xs text-theme-muted mb-4">
              Try changing your search query or filter tab.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setActiveTab('all');
              }}
              className="rounded-lg border border-theme-border bg-theme-elevated px-3 py-1.5 text-xs font-medium hover:border-theme-accent"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((item) => (
              <article
                key={item.url}
                className="group flex flex-col justify-between rounded-xl border border-theme-border bg-theme-elevated p-4 shadow-sm hover:border-theme-accent transition-all duration-150"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-theme-accent truncate">
                      {item.siteName || new URL(item.url).hostname}
                    </span>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => toggleFavorite(item.url)}
                        aria-label={item.favorite ? 'Remove from favorites' : 'Add to favorites'}
                        aria-pressed={item.favorite}
                        title={item.favorite ? 'Unfavorite' : 'Favorite'}
                        className="rounded p-1 text-theme-muted hover:text-amber-500 focus:outline-none focus:ring-2 focus:ring-theme-accent"
                      >
                        <Star
                          className={`w-4 h-4 ${
                            item.favorite ? 'fill-amber-400 text-amber-400' : ''
                          }`}
                        />
                      </button>

                      <button
                        type="button"
                        onClick={() => toggleReadStatus(item.url)}
                        aria-label={item.read ? 'Mark as unread' : 'Mark as read'}
                        title={item.read ? 'Read (click to mark unread)' : 'Unread (click to mark read)'}
                        className="rounded p-1 text-theme-muted hover:text-theme-accent focus:outline-none focus:ring-2 focus:ring-theme-accent"
                      >
                        {item.read ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                        ) : (
                          <Circle className="w-4 h-4" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          removeFromLibrary(item.url);
                          addToast('Article removed from Library', 'info');
                        }}
                        aria-label={`Delete ${item.title} from library`}
                        title="Delete"
                        className="rounded p-1 text-theme-muted hover:text-red-500 focus:outline-none focus:ring-2 focus:ring-red-500"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <Link
                    to={`/read?url=${encodeURIComponent(item.url)}`}
                    className="block focus:outline-none focus:ring-2 focus:ring-theme-accent rounded"
                  >
                    <h2 className="font-serif text-lg font-bold leading-snug text-theme-text group-hover:text-theme-accent transition-colors line-clamp-2 mb-2">
                      {item.title}
                    </h2>
                    {item.excerpt && (
                      <p className="text-xs leading-relaxed text-theme-muted line-clamp-3 mb-3">
                        {item.excerpt}
                      </p>
                    )}
                  </Link>
                </div>

                <div className="pt-3 border-t border-theme-border flex items-center justify-between text-[11px] text-theme-muted">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {item.readingTimeMinutes || 1} min read
                  </span>
                  <span>
                    {item.savedAt
                      ? new Date(item.savedAt).toLocaleDateString(undefined, {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })
                      : ''}
                  </span>
                </div>
              </article>
            ))}
          </div>
        )}
      </main>

      {/* Clear all confirmation modal */}
      <AnimatePresence>
        {confirmClearOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="clear-library-title"
          >
            <motion.div
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="w-full max-w-sm rounded-xl border border-theme-border bg-theme-elevated p-5 shadow-2xl"
            >
              <div className="flex items-center justify-between mb-2">
                <h2 id="clear-library-title" className="text-base font-semibold text-theme-text">
                  Clear entire library?
                </h2>
                <button
                  type="button"
                  onClick={() => setConfirmClearOpen(false)}
                  aria-label="Close confirmation dialog"
                  className="rounded p-1 text-theme-muted hover:text-theme-text"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-sm text-theme-muted mb-5">
                This will remove all {library.length} saved articles from your local library. This action cannot be undone.
              </p>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmClearOpen(false)}
                  className="rounded-lg border border-theme-border bg-theme-surface px-3.5 py-1.5 text-xs font-medium text-theme-text hover:border-theme-accent"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleClearAll}
                  className="rounded-lg bg-red-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
                >
                  Clear all
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
