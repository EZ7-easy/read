import React from 'react';
import { BookOpen, Moon, Sun } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { THEMES } from '../utils/constants.js';

const THEME_ICONS = {
  light: Sun,
  sepia: BookOpen,
  dark: Moon,
};

export default function ThemeSwitcher({ compact = false }) {
  const { settings, updateSettings } = useApp();

  return (
    <div
      role="group"
      aria-label="Color theme"
      className="inline-flex items-center rounded-lg border border-theme-border bg-theme-surface p-0.5 transition-colors duration-150"
    >
      {THEMES.map((theme) => {
        const Icon = THEME_ICONS[theme.id];
        const active = settings.theme === theme.id;
        return (
          <button
            key={theme.id}
            type="button"
            onClick={() => updateSettings({ theme: theme.id })}
            aria-label={`${theme.label} theme`}
            aria-pressed={active}
            title={`${theme.label} theme (t)`}
            className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-theme-accent ${
              active
                ? 'bg-theme-elevated text-theme-text shadow-sm'
                : 'text-theme-muted hover:text-theme-text'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            {!compact && <span className="hidden sm:inline">{theme.label}</span>}
          </button>
        );
      })}
    </div>
  );
}
