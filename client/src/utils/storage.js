const KEYS = {
  SETTINGS: 'ar:settings:v1',
  ARTICLES: 'ar:articles:v1',
  HIGHLIGHTS: 'ar:highlights:v1',
  LIBRARY: 'ar:library:v1',
};

const ARTICLE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const MAX_CACHED_ARTICLES = 30;

export const DEFAULT_SETTINGS = {
  theme: 'light',
  fontSize: 19,
  lineHeight: 1.6,
  readingWidth: '65ch',
  ttsSpeed: 1,
  targetLang: 'en',
};

function safeRead(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function safeWrite(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function getSettings() {
  const stored = safeRead(KEYS.SETTINGS, {});
  return { ...DEFAULT_SETTINGS, ...(stored && typeof stored === 'object' ? stored : {}) };
}

export function saveSettings(settings) {
  return safeWrite(KEYS.SETTINGS, settings);
}

function pruneArticleCache(cacheObj) {
  const now = Date.now();
  const entries = Object.entries(cacheObj).filter(
    ([, item]) => item && typeof item.cachedAt === 'number' && now - item.cachedAt < ARTICLE_TTL_MS && item.article
  );
  entries.sort((a, b) => b[1].cachedAt - a[1].cachedAt);
  return Object.fromEntries(entries.slice(0, MAX_CACHED_ARTICLES));
}

export function getCachedArticle(url) {
  if (!url) return null;
  const cache = safeRead(KEYS.ARTICLES, {});
  if (!cache || typeof cache !== 'object') return null;

  const entry = cache[url];
  if (!entry || typeof entry.cachedAt !== 'number') return null;

  if (Date.now() - entry.cachedAt >= ARTICLE_TTL_MS) {
    const pruned = pruneArticleCache(cache);
    safeWrite(KEYS.ARTICLES, pruned);
    return null;
  }

  return entry.article || null;
}

export function setCachedArticle(url, article) {
  if (!url || !article) return;
  const cache = safeRead(KEYS.ARTICLES, {});
  const pruned = pruneArticleCache(cache && typeof cache === 'object' ? cache : {});
  pruned[url] = { article, cachedAt: Date.now() };
  if (!safeWrite(KEYS.ARTICLES, pruned)) {
    // Evict older items if quota exceeded
    const reduced = Object.fromEntries(Object.entries(pruned).slice(0, 10));
    safeWrite(KEYS.ARTICLES, reduced);
  }
}

export function getHighlightsForUrl(url) {
  if (!url) return [];
  const all = safeRead(KEYS.HIGHLIGHTS, {});
  if (!all || typeof all !== 'object') return [];
  const list = all[url];
  return Array.isArray(list) ? list : [];
}

export function saveHighlightsForUrl(url, highlights) {
  if (!url) return false;
  const all = safeRead(KEYS.HIGHLIGHTS, {});
  const next = all && typeof all === 'object' ? { ...all } : {};
  if (!highlights || highlights.length === 0) {
    delete next[url];
  } else {
    next[url] = highlights;
  }
  return safeWrite(KEYS.HIGHLIGHTS, next);
}

export function getLibrary() {
  const list = safeRead(KEYS.LIBRARY, []);
  return Array.isArray(list) ? list : [];
}

export function saveLibrary(items) {
  return safeWrite(KEYS.LIBRARY, items);
}
