import React from 'react';
import { motion } from 'framer-motion';
import { Copy, Languages } from 'lucide-react';
import { HIGHLIGHT_COLORS } from '../utils/constants.js';

export default function SelectionToolbar({
  position,
  onHighlight,
  onTranslate,
  onCopy,
}) {
  if (!position) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 6, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 4, scale: 0.96 }}
      transition={{ duration: 0.15 }}
      style={{
        left: `${position.x}px`,
        top: `${position.y}px`,
        transform: 'translate(-50%, -100%)',
      }}
      role="toolbar"
      aria-label="Selection actions"
      onMouseDown={(e) => e.preventDefault()}
      className="fixed z-50 flex items-center gap-1.5 rounded-lg border border-theme-border bg-theme-elevated px-2.5 py-1.5 shadow-xl"
    >
      <div className="flex items-center gap-1 pr-1.5 border-r border-theme-border">
        {HIGHLIGHT_COLORS.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => onHighlight(c.id)}
            aria-label={`Highlight ${c.label}`}
            title={`Highlight ${c.label}`}
            style={{ backgroundColor: c.hex }}
            className="w-5 h-5 rounded-full border border-black/15 transition-transform duration-150 hover:scale-110 focus:outline-none focus:ring-2 focus:ring-theme-accent"
          />
        ))}
      </div>

      <button
        type="button"
        onClick={onTranslate}
        aria-label="Translate selected text"
        className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-theme-text hover:bg-theme-surface transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-theme-accent"
      >
        <Languages className="w-3.5 h-3.5 text-theme-accent" />
        <span>Translate</span>
      </button>

      <button
        type="button"
        onClick={onCopy}
        aria-label="Copy selected text"
        className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-theme-text hover:bg-theme-surface transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-theme-accent"
      >
        <Copy className="w-3.5 h-3.5 text-theme-muted" />
        <span>Copy</span>
      </button>
    </motion.div>
  );
}
