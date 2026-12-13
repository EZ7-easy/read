import axios from 'axios';
import { Readability } from '@mozilla/readability';
import { JSDOM } from 'jsdom';

const REQUEST_TIMEOUT_MS = 15000;

export class AppError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
  }
}

export function validateArticleUrl(rawUrl) {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) {
    throw new AppError(400, 'URL is required.');
  }

  let parsed;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    throw new AppError(400, 'Invalid URL format. Include http:// or https://.');
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new AppError(400, 'Only http:// and https:// URLs are supported.');
  }

  if (!parsed.hostname || parsed.hostname.length < 1) {
    throw new AppError(400, 'Invalid URL hostname.');
  }

  return parsed.toString();
}

function resolveUrlSafe(raw, baseUrl) {
  if (!raw || typeof raw !== 'string') return raw;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.startsWith('data:') || trimmed.startsWith('mailto:') || trimmed.startsWith('javascript:') || trimmed.startsWith('#')) {
    return trimmed;
  }
  try {
    return new URL(trimmed, baseUrl).toString();
  } catch {
    return trimmed;
  }
}

function resolveSrcset(srcset, baseUrl) {
  if (!srcset || typeof srcset !== 'string') return srcset;
  return srcset
    .split(',')
    .map((entry) => {
      const parts = entry.trim().split(/\s+/);
      if (!parts[0]) return entry;
      parts[0] = resolveUrlSafe(parts[0], baseUrl);
      return parts.join(' ');
    })
    .join(', ');
}

function extractMetadata(doc, finalUrl) {
  const htmlLang =
    doc.documentElement?.getAttribute('lang') ||
    doc.querySelector('meta[http-equiv="content-language"]')?.getAttribute('content') ||
    doc.querySelector('meta[property="og:locale"]')?.getAttribute('content') ||
    '';

  const publishedTime =
    doc.querySelector('meta[property="article:published_time"]')?.getAttribute('content') ||
    doc.querySelector('meta[name="article:published_time"]')?.getAttribute('content') ||
    doc.querySelector('meta[name="pubdate"]')?.getAttribute('content') ||
    doc.querySelector('meta[name="publishdate"]')?.getAttribute('content') ||
    doc.querySelector('meta[name="date"]')?.getAttribute('content') ||
    doc.querySelector('meta[property="og:updated_time"]')?.getAttribute('content') ||
    doc.querySelector('time[datetime]')?.getAttribute('datetime') ||
    null;

  const siteName =
    doc.querySelector('meta[property="og:site_name"]')?.getAttribute('content') ||
    new URL(finalUrl).hostname.replace(/^www\./, '');

  const ogDescription =
    doc.querySelector('meta[property="og:description"]')?.getAttribute('content') ||
    doc.querySelector('meta[name="description"]')?.getAttribute('content') ||
    '';

  return {
    lang: htmlLang ? htmlLang.split(/[-_]/)[0].toLowerCase() : 'en',
    publishedTime,
    siteName,
    ogDescription,
  };
}

function prepareDomForReadability(doc) {
  const lazyAttrs = ['data-src', 'data-original', 'data-lazy-src', 'data-url'];
  doc.querySelectorAll('img').forEach((img) => {
    const currentSrc = img.getAttribute('src') || '';
    if (!currentSrc || currentSrc.startsWith('data:image/')) {
      for (const attr of lazyAttrs) {
        const val = img.getAttribute(attr);
        if (val) {
          img.setAttribute('src', val);
          break;
        }
      }
    }
    const dataSrcset = img.getAttribute('data-srcset');
    if (!img.getAttribute('srcset') && dataSrcset) {
      img.setAttribute('srcset', dataSrcset);
    }
  });
}

function postProcessContent(contentHtml, baseUrl) {
  const fragmentDom = new JSDOM(`<div id="__ar_root__">${contentHtml}</div>`, { url: baseUrl });
  const root = fragmentDom.window.document.getElementById('__ar_root__');

  root.querySelectorAll('script, style, noscript, iframe, object, embed, form, input, button, nav').forEach((el) => {
    el.remove();
  });

  root.querySelectorAll('img').forEach((img) => {
    const src = img.getAttribute('src');
    if (src) {
      img.setAttribute('src', resolveUrlSafe(src, baseUrl));
    }
    const srcset = img.getAttribute('srcset');
    if (srcset) {
      img.setAttribute('srcset', resolveSrcset(srcset, baseUrl));
    }
    img.setAttribute('loading', 'lazy');
    img.setAttribute('referrerpolicy', 'no-referrer');
    img.removeAttribute('width');
    img.removeAttribute('height');
  });

  root.querySelectorAll('source').forEach((source) => {
    const src = source.getAttribute('src');
    if (src) source.setAttribute('src', resolveUrlSafe(src, baseUrl));
    const srcset = source.getAttribute('srcset');
    if (srcset) source.setAttribute('srcset', resolveSrcset(srcset, baseUrl));
  });

  root.querySelectorAll('a[href]').forEach((a) => {
    const href = a.getAttribute('href');
    if (href && !href.startsWith('#')) {
      a.setAttribute('href', resolveUrlSafe(href, baseUrl));
      a.setAttribute('target', '_blank');
      a.setAttribute('rel', 'noopener noreferrer');
    }
  });

  return root.innerHTML;
}

export async function extractArticle(rawUrl) {
  const targetUrl = validateArticleUrl(rawUrl);

  let response;
  try {
    response = await axios.get(targetUrl, {
      timeout: REQUEST_TIMEOUT_MS,
      maxRedirects: 5,
      responseType: 'text',
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
      },
      validateStatus: () => true,
    });
  } catch (err) {
    if (err.code === 'ECONNABORTED' || err.code === 'ETIMEDOUT') {
      throw new AppError(502, 'Request timed out while fetching the article (15s limit).');
    }
    throw new AppError(502, `Could not reach the URL: ${err.message || 'network error'}.`);
  }

  const status = response.status;
  if (status === 401 || status === 402 || status === 403 || status === 451) {
    throw new AppError(403, `Access blocked or paywalled by the source site (HTTP ${status}).`);
  }
  if (status >= 400) {
    throw new AppError(502, `Failed to fetch the page (HTTP ${status}).`);
  }

  const contentType = String(response.headers?.['content-type'] || '').toLowerCase();
  if (contentType && !contentType.includes('text/html') && !contentType.includes('application/xhtml+xml') && !contentType.includes('text/plain')) {
    throw new AppError(422, `Unsupported content type (${contentType}). Only HTML articles can be extracted.`);
  }

  const html = typeof response.data === 'string' ? response.data : String(response.data || '');
  if (!html.trim()) {
    throw new AppError(422, 'The page returned empty content.');
  }

  const finalUrl = response.request?.res?.responseUrl || targetUrl;
  const dom = new JSDOM(html, { url: finalUrl });
  const doc = dom.window.document;

  const meta = extractMetadata(doc, finalUrl);
  prepareDomForReadability(doc);

  const reader = new Readability(doc);
  const article = reader.parse();

  if (!article || !article.content || !article.textContent || article.textContent.trim().length < 40) {
    throw new AppError(
      422,
      'Could not extract article content from this page. It may require JavaScript or may not be an article.'
    );
  }

  const contentHtml = postProcessContent(article.content, finalUrl);
  const textContent = article.textContent.replace(/\s+\n/g, '\n').trim();
  const words = textContent.split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  const readingTimeMinutes = Math.max(1, Math.ceil(wordCount / 225));

  return {
    url: finalUrl,
    title: (article.title || doc.title || 'Untitled Article').trim(),
    byline: article.byline ? article.byline.trim() : null,
    siteName: (article.siteName || meta.siteName || '').trim() || null,
    contentHtml,
    textContent,
    wordCount,
    readingTimeMinutes,
    excerpt: (article.excerpt || meta.ogDescription || textContent.slice(0, 220)).trim(),
    lang: article.lang ? article.lang.split(/[-_]/)[0].toLowerCase() : meta.lang,
    publishedTime: article.publishedTime || meta.publishedTime,
  };
}
