import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Highlighter, Trash2, X } from 'lucide-react';
import { HIGHLIGHT_COLORS } from '../utils/constants.js';

export default function HighlightsSidebar({
  open,
  highlights,
  onClose,
  onJumpTo,
  onDelete,
}) {
  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            onClick={onClose}
            className="fixed inset-0 z-40 bg-black/25 lg:hidden"
            aria-hidden="true"
          />

          <motion.aside
            initial={{ x: '100%', opacity: 0.6 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: '100%', opacity: 0.6 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            aria-label="Highlights panel"
            className="fixed top-14 right-0 bottom-0 z-40 w-80 max-w-full border-l border-theme-border bg-theme-elevated shadow-xl flex flex-col"
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-theme-border">
              <div className="flex items-center gap-2">
                <Highlighter className="w-4 h-4 text-theme-accent" />
                <h2 className="text-sm font-semibold text-theme-text">
                  Highlights ({highlights.length})
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close highlights panel"
                className="rounded-md p-1 text-theme-muted hover:text-theme-text hover:bg-theme-surface transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-theme-accent"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
              {highlights.length === 0 ? (
                <div className="py-12 px-4 text-center">
                  <Highlighter className="w-8 h-8 mx-auto mb-2.5 text-theme-muted opacity-60" />
                  <p className="text-sm font-medium text-theme-text mb-1">No highlights yet</p>
                  <p className="text-xs text-theme-muted">
                    Select any text in the article to highlight it in yellow, green, blue, or pink.
                  </p>
                </div>
              ) : (
                highlights.map((hl) => {
                  const colorMeta = HIGHLIGHT_COLORS.find((c) => c.id === hl.color) || HIGHLIGHT_COLORS[0];
                  return (
                    <div
                      key={hl.id}
                      className="group rounded-lg border border-theme-border bg-theme-surface p-3 transition-colors duration-150 hover:border-theme-accent"
                    >
                      <div className="flex items-start justify-between gap-2 mb-1.5">
                        <div className="flex items-center gap-1.5">
                          <span
                            className="w-3 h-3 rounded-full border border-black/15 shrink-0"
                            style={{ backgroundColor: colorMeta.hex }}
                          />
                          <span className="text-[11px] text-theme-muted">
                            {new Date(hl.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => onDelete(hl.id)}
                          aria-label="Remove highlight"
                          className="opacity-70 group-hover:opacity-100 rounded p-1 text-theme-muted hover:text-red-500 transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-red-500"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => onJumpTo(hl.id)}
                        className="w-full text-left focus:outline-none focus:ring-2 focus:ring-theme-accent rounded"
                      >
                        <p className="text-xs leading-relaxed text-theme-text line-clamp-4 border-l-2 pl-2" style={{ borderColor: colorMeta.hex }}>
                          {hl.text}
                        </p>
                      </button>

                      {hl.note && (
                        <p className="mt-2 text-xs text-theme-muted bg-theme-elevated rounded px-2 py-1.5 border border-theme-border">
                          {hl.note}
                        </p>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
