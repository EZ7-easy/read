import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Trash2, X } from 'lucide-react';
import { HIGHLIGHT_COLORS } from '../utils/constants.js';

export default function HighlightPopover({
  highlight,
  position,
  onChangeColor,
  onSaveNote,
  onDelete,
  onClose,
}) {
  const [note, setNote] = useState(highlight?.note || '');

  useEffect(() => {
    setNote(highlight?.note || '');
  }, [highlight]);

  if (!highlight || !position) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 6, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 4, scale: 0.96 }}
      transition={{ duration: 0.15 }}
      style={{
        left: `${position.x}px`,
        top: `${position.y}px`,
        transform: 'translate(-50%, 8px)',
      }}
      role="dialog"
      aria-label="Edit highlight"
      className="fixed z-50 w-72 max-w-[calc(100vw-24px)] rounded-lg border border-theme-border bg-theme-elevated p-3 shadow-xl"
    >
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <div className="flex items-center gap-1.5">
          {HIGHLIGHT_COLORS.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => onChangeColor(highlight.id, c.id)}
              aria-label={`Change highlight color to ${c.label}`}
              style={{ backgroundColor: c.hex }}
              className={`w-5 h-5 rounded-full border transition-transform duration-150 hover:scale-110 focus:outline-none focus:ring-2 focus:ring-theme-accent ${
                highlight.color === c.id ? 'border-theme-text ring-2 ring-theme-accent' : 'border-black/15'
              }`}
            />
          ))}
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onDelete(highlight.id)}
            aria-label="Delete highlight"
            title="Delete highlight"
            className="rounded p-1 text-red-500 hover:bg-red-500/10 transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-red-500"
          >
            <Trash2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close highlight popover"
            className="rounded p-1 text-theme-muted hover:text-theme-text hover:bg-theme-surface transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-theme-accent"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <textarea
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="Add a note about this highlight..."
        rows={3}
        aria-label="Highlight note"
        className="w-full rounded-md border border-theme-border bg-theme-surface px-2.5 py-2 text-xs text-theme-text placeholder:text-theme-muted focus:outline-none focus:ring-2 focus:ring-theme-accent resize-none"
      />

      <div className="mt-2 flex justify-end gap-2">
        <button
          type="button"
          onClick={() => {
            onSaveNote(highlight.id, note.trim());
            onClose();
          }}
          className="inline-flex items-center gap-1 rounded-md bg-theme-accent px-2.5 py-1 text-xs font-medium text-theme-accent-fg hover:opacity-90 transition-opacity duration-150 focus:outline-none focus:ring-2 focus:ring-theme-accent"
        >
          <Check className="w-3.5 h-3.5" />
          <span>Save note</span>
        </button>
      </div>
    </motion.div>
  );
}
