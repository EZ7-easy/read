import React, { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import ToastContainer from './components/ToastContainer.jsx';
import { AppProvider, useApp } from './context/AppContext.jsx';
import HomePage from './pages/HomePage.jsx';
import ReaderPage from './pages/ReaderPage.jsx';
import LibraryPage from './pages/LibraryPage.jsx';

function GlobalShortcuts() {
  const navigate = useNavigate();
  const location = useLocation();
  const { cycleTheme, adjustFontSize, urlInputRef, settings, addToast } = useApp();

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const activeTag = document.activeElement?.tagName?.toLowerCase();
      const isTyping =
        activeTag === 'input' ||
        activeTag === 'textarea' ||
        activeTag === 'select' ||
        document.activeElement?.isContentEditable;

      if (e.key === 'Escape' && isTyping) {
        document.activeElement?.blur?.();
        return;
      }

      if (isTyping) return;

      if (e.key === '/') {
        e.preventDefault();
        if (location.pathname !== '/') {
          navigate('/');
          window.setTimeout(() => urlInputRef.current?.focus(), 60);
        } else {
          urlInputRef.current?.focus();
        }
        return;
      }

      const keyLower = e.key.toLowerCase();
      if (keyLower === 't') {
        e.preventDefault();
        cycleTheme();
        return;
      }

      if (keyLower === 'l') {
        e.preventDefault();
        if (location.pathname === '/library') {
          navigate('/');
        } else {
          navigate('/library');
        }
        return;
      }

      if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        adjustFontSize(1);
        addToast(`Font size: ${Math.min(24, settings.fontSize + 1)}px`, 'info');
        return;
      }

      if (e.key === '-' || e.key === '_') {
        e.preventDefault();
        adjustFontSize(-1);
        addToast(`Font size: ${Math.max(12, settings.fontSize - 1)}px`, 'info');
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [location.pathname, navigate, cycleTheme, adjustFontSize, urlInputRef, settings.fontSize, addToast]);

  return null;
}

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <GlobalShortcuts />
        <ToastContainer />
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/read" element={<ReaderPage />} />
          <Route path="/library" element={<LibraryPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AppProvider>
  );
}
