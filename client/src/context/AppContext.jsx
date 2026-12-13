import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { MAX_FONT_SIZE, MIN_FONT_SIZE, THEMES } from '../utils/constants.js';
import { getLibrary, getSettings, saveLibrary, saveSettings } from '../utils/storage.js';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [settings, setSettings] = useState(() => getSettings());
  const [library, setLibrary] = useState(() => getLibrary());
  const [toasts, setToasts] = useState([]);
  const urlInputRef = useRef(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', settings.theme);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    const activeTheme = THEMES.find((t) => t.id === settings.theme);
    if (metaTheme && activeTheme) {
      metaTheme.setAttribute('content', activeTheme.bg);
    }
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    saveLibrary(library);
  }, [library]);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    (message, type = 'info') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
      window.setTimeout(() => {
        dismissToast(id);
      }, 3200);
    },
    [dismissToast]
  );

  const updateSettings = useCallback((patch) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const cycleTheme = useCallback(() => {
    setSettings((prev) => {
      const idx = THEMES.findIndex((t) => t.id === prev.theme);
      const nextTheme = THEMES[(idx + 1) % THEMES.length].id;
      return { ...prev, theme: nextTheme };
    });
  }, []);

  const adjustFontSize = useCallback((delta) => {
    setSettings((prev) => ({
      ...prev,
      fontSize: Math.min(MAX_FONT_SIZE, Math.max(MIN_FONT_SIZE, prev.fontSize + delta)),
    }));
  }, []);

  const isInLibrary = useCallback(
    (url) => library.some((item) => item.url === url),
    [library]
  );

  const toggleSaveArticle = useCallback(
    (article) => {
      if (!article?.url) return false;
      let saved = false;
      setLibrary((prev) => {
        const exists = prev.some((item) => item.url === article.url);
        if (exists) {
          saved = false;
          return prev.filter((item) => item.url !== article.url);
        }
        saved = true;
        const entry = {
          url: article.url,
          title: article.title,
          siteName: article.siteName,
          byline: article.byline,
          excerpt: article.excerpt,
          readingTimeMinutes: article.readingTimeMinutes,
          wordCount: article.wordCount,
          lang: article.lang,
          publishedTime: article.publishedTime,
          savedAt: new Date().toISOString(),
          favorite: false,
          read: false,
        };
        return [entry, ...prev];
      });
      return saved;
    },
    []
  );

  const toggleFavorite = useCallback((url) => {
    setLibrary((prev) =>
      prev.map((item) => (item.url === url ? { ...item, favorite: !item.favorite } : item))
    );
  }, []);

  const toggleReadStatus = useCallback((url) => {
    setLibrary((prev) =>
      prev.map((item) => (item.url === url ? { ...item, read: !item.read } : item))
    );
  }, []);

  const markArticleRead = useCallback((url) => {
    setLibrary((prev) =>
      prev.map((item) => (item.url === url && !item.read ? { ...item, read: true } : item))
    );
  }, []);

  const removeFromLibrary = useCallback((url) => {
    setLibrary((prev) => prev.filter((item) => item.url !== url));
  }, []);

  const clearLibraryItems = useCallback(() => {
    setLibrary([]);
  }, []);

  return (
    <AppContext.Provider
      value={{
        settings,
        updateSettings,
        cycleTheme,
        adjustFontSize,
        library,
        isInLibrary,
        toggleSaveArticle,
        toggleFavorite,
        toggleReadStatus,
        markArticleRead,
        removeFromLibrary,
        clearLibraryItems,
        toasts,
        addToast,
        dismissToast,
        urlInputRef,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
