import crypto from 'crypto';
import axios from 'axios';
import { AppError } from './extractor.js';

const SUPPORTED_LANGS = new Set([
  'en', 'ru', 'de', 'fr', 'es', 'it', 'tr', 'ar', 'zh', 'ja', 'ko', 'pl', 'uk',
]);

const MAX_CACHE_ENTRIES = 1000;
const translationCache = new Map();

function setCache(key, value) {
  if (translationCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = translationCache.keys().next().value;
    translationCache.delete(oldestKey);
  }
  translationCache.set(key, value);
}

function normalizeLang(code) {
  if (!code || typeof code !== 'string') return '';
  return code.trim().toLowerCase().split(/[-_]/)[0];
}

function splitTextIntoChunks(text, maxLen = 2500) {
  if (text.length <= maxLen) return [text];
  const paragraphs = text.split(/(\n+)/);
  const chunks = [];
  let current = '';

  for (const part of paragraphs) {
    if ((current + part).length <= maxLen) {
      current += part;
    } else {
      if (current) chunks.push(current);
      if (part.length <= maxLen) {
        current = part;
      } else {
        // Hard-split oversized paragraph on sentence/space boundaries
        let remaining = part;
        while (remaining.length > maxLen) {
          let splitAt = remaining.lastIndexOf('. ', maxLen);
          if (splitAt < maxLen * 0.4) splitAt = remaining.lastIndexOf(' ', maxLen);
          if (splitAt < maxLen * 0.2) splitAt = maxLen;
          chunks.push(remaining.slice(0, splitAt + 1));
          remaining = remaining.slice(splitAt + 1);
        }
        current = remaining;
      }
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

async function translateWithYandexCloud(chunks, targetLang, sourceLang, apiKey, folderId) {
  const body = {
    folderId,
    texts: chunks,
    targetLanguageCode: targetLang,
  };
  if (sourceLang && sourceLang !== 'auto') {
    body.sourceLanguageCode = sourceLang;
  }

  const res = await axios.post(
    'https://translate.api.cloud.yandex.net/translate/v2/translate',
    body,
    {
      timeout: 15000,
      headers: {
        Authorization: `Api-Key ${apiKey}`,
        'Content-Type': 'application/json',
      },
      validateStatus: () => true,
    }
  );

  if (res.status >= 400) {
    const msg = res.data?.message || `Yandex Cloud Translate error (HTTP ${res.status})`;
    throw new AppError(502, msg);
  }

  const translations = res.data?.translations || [];
  const translatedText = translations.map((t) => t.text).join('');
  const detectedSourceLang = translations[0]?.detectedLanguageCode || sourceLang || 'auto';

  return { translatedText, detectedSourceLang };
}

async function translateWithPublicYandex(chunks, targetLang, sourceLang) {
  const langPair = sourceLang && sourceLang !== 'auto' ? `${sourceLang}-${targetLang}` : targetLang;
  const translatedChunks = [];
  let detectedSourceLang = sourceLang && sourceLang !== 'auto' ? sourceLang : 'auto';

  for (const chunk of chunks) {
    if (!chunk.trim()) {
      translatedChunks.push(chunk);
      continue;
    }

    const ucid = crypto.randomUUID().replace(/-/g, '');
    const params = new URLSearchParams();
    params.append('text', chunk);

    const res = await axios.post(
      `https://translate.yandex.net/api/v1/tr.json/translate?ucid=${ucid}&srv=android&format=text&lang=${encodeURIComponent(langPair)}`,
      params.toString(),
      {
        timeout: 15000,
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'User-Agent': 'ru.yandex.translate/21.15.4.21402814 (Linux; Android 13)',
        },
        validateStatus: () => true,
      }
    );

    if (res.status >= 400 || !res.data || res.data.code >= 400) {
      const msg =
        res.data?.message ||
        `Yandex public translation endpoint failed (HTTP ${res.status}). Configure YANDEX_API_KEY and YANDEX_FOLDER_ID in .env for reliable Cloud API access.`;
      throw new AppError(502, msg);
    }

    if (res.data.lang && res.data.lang.includes('-')) {
      detectedSourceLang = res.data.lang.split('-')[0];
    }
    const textParts = Array.isArray(res.data.text) ? res.data.text : [String(res.data.text || '')];
    translatedChunks.push(textParts.join('\n'));
  }

  return {
    translatedText: translatedChunks.join(''),
    detectedSourceLang,
  };
}

export async function translateText({ text, targetLang, sourceLang }) {
  if (typeof text !== 'string' || !text.trim()) {
    throw new AppError(400, 'Text to translate is required.');
  }

  const normalizedTarget = normalizeLang(targetLang);
  if (!normalizedTarget || !SUPPORTED_LANGS.has(normalizedTarget)) {
    throw new AppError(400, `Unsupported or missing targetLang: ${targetLang || 'none'}`);
  }

  const normalizedSource = sourceLang ? normalizeLang(sourceLang) : 'auto';
  const cacheKey = `${normalizedSource}:${normalizedTarget}:${text}`;
  const cached = translationCache.get(cacheKey);
  if (cached) {
    return { ...cached, cached: true };
  }

  const chunks = splitTextIntoChunks(text, 2500);
  const apiKey = process.env.YANDEX_API_KEY?.trim();
  const folderId = process.env.YANDEX_FOLDER_ID?.trim();

  let result;
  if (apiKey && folderId) {
    result = await translateWithYandexCloud(chunks, normalizedTarget, normalizedSource, apiKey, folderId);
  } else {
    result = await translateWithPublicYandex(chunks, normalizedTarget, normalizedSource);
  }

  setCache(cacheKey, result);
  return { ...result, cached: false };
}

export async function translateBatch({ texts, targetLang, sourceLang }) {
  if (!Array.isArray(texts) || texts.length === 0) {
    throw new AppError(400, 'texts array is required.');
  }
  const normalizedTarget = normalizeLang(targetLang);
  if (!normalizedTarget || !SUPPORTED_LANGS.has(normalizedTarget)) {
    throw new AppError(400, `Unsupported or missing targetLang: ${targetLang || 'none'}`);
  }
  const normalizedSource = sourceLang ? normalizeLang(sourceLang) : 'auto';

  const results = new Array(texts.length);
  const uncachedIndices = [];
  const uncachedTexts = [];
  let detectedSourceLang = normalizedSource;

  for (let i = 0; i < texts.length; i++) {
    const item = typeof texts[i] === 'string' ? texts[i] : '';
    if (!item.trim()) {
      results[i] = item;
      continue;
    }
    const key = `${normalizedSource}:${normalizedTarget}:${item}`;
    const cached = translationCache.get(key);
    if (cached) {
      results[i] = cached.translatedText;
      if (cached.detectedSourceLang && cached.detectedSourceLang !== 'auto') {
        detectedSourceLang = cached.detectedSourceLang;
      }
    } else {
      uncachedIndices.push(i);
      uncachedTexts.push(item);
    }
  }

  if (uncachedTexts.length > 0) {
    const apiKey = process.env.YANDEX_API_KEY?.trim();
    const folderId = process.env.YANDEX_FOLDER_ID?.trim();

    if (apiKey && folderId) {
      // Batch in groups keeping total length under 8000 chars
      let batch = [];
      let batchIndices = [];
      let batchLen = 0;

      const flushCloudBatch = async () => {
        if (batch.length === 0) return;
        const res = await axios.post(
          'https://translate.api.cloud.yandex.net/translate/v2/translate',
          {
            folderId,
            texts: batch,
            targetLanguageCode: normalizedTarget,
            ...(normalizedSource && normalizedSource !== 'auto' ? { sourceLanguageCode: normalizedSource } : {}),
          },
          {
            timeout: 15000,
            headers: {
              Authorization: `Api-Key ${apiKey}`,
              'Content-Type': 'application/json',
            },
            validateStatus: () => true,
          }
        );
        if (res.status >= 400) {
          throw new AppError(502, res.data?.message || `Yandex Cloud Translate error (HTTP ${res.status})`);
        }
        const translations = res.data?.translations || [];
        for (let j = 0; j < batchIndices.length; j++) {
          const idx = batchIndices[j];
          const trText = translations[j]?.text ?? batch[j];
          const detLang = translations[j]?.detectedLanguageCode || normalizedSource;
          if (detLang && detLang !== 'auto') detectedSourceLang = detLang;
          results[idx] = trText;
          setCache(`${normalizedSource}:${normalizedTarget}:${batch[j]}`, {
            translatedText: trText,
            detectedSourceLang: detLang,
          });
        }
        batch = [];
        batchIndices = [];
        batchLen = 0;
      };

      for (let i = 0; i < uncachedTexts.length; i++) {
        const t = uncachedTexts[i];
        if (batchLen + t.length > 7500 && batch.length > 0) {
          await flushCloudBatch();
        }
        batch.push(t);
        batchIndices.push(uncachedIndices[i]);
        batchLen += t.length;
      }
      await flushCloudBatch();
    } else {
      // Translate with public endpoint using separator chunks to minimize round trips
      const SEP = '\n[[[AR_SEP_9182]]]\n';
      let group = [];
      let groupIndices = [];
      let groupLen = 0;

      const flushPublicGroup = async () => {
        if (group.length === 0) return;
        const joined = group.join(SEP);
        const tr = await translateWithPublicYandex([joined], normalizedTarget, normalizedSource);
        if (tr.detectedSourceLang && tr.detectedSourceLang !== 'auto') {
          detectedSourceLang = tr.detectedSourceLang;
        }
        const parts = tr.translatedText.split(/\s*\[\[\[AR_SEP_9182\]\]\]\s*/);
        if (parts.length === group.length) {
          for (let j = 0; j < groupIndices.length; j++) {
            const idx = groupIndices[j];
            results[idx] = parts[j];
            setCache(`${normalizedSource}:${normalizedTarget}:${group[j]}`, {
              translatedText: parts[j],
              detectedSourceLang: tr.detectedSourceLang,
            });
          }
        } else {
          // Fallback per item if separator got altered
          for (let j = 0; j < groupIndices.length; j++) {
            const single = await translateText({
              text: group[j],
              targetLang: normalizedTarget,
              sourceLang: normalizedSource,
            });
            results[groupIndices[j]] = single.translatedText;
          }
        }
        group = [];
        groupIndices = [];
        groupLen = 0;
      };

      for (let i = 0; i < uncachedTexts.length; i++) {
        const t = uncachedTexts[i];
        if (t.length > 2200) {
          await flushPublicGroup();
          const single = await translateText({
            text: t,
            targetLang: normalizedTarget,
            sourceLang: normalizedSource,
          });
          results[uncachedIndices[i]] = single.translatedText;
          if (single.detectedSourceLang && single.detectedSourceLang !== 'auto') {
            detectedSourceLang = single.detectedSourceLang;
          }
          continue;
        }
        if (groupLen + t.length + SEP.length > 2400 && group.length > 0) {
          await flushPublicGroup();
        }
        group.push(t);
        groupIndices.push(uncachedIndices[i]);
        groupLen += t.length + SEP.length;
      }
      await flushPublicGroup();
    }
  }

  return {
    translations: results,
    detectedSourceLang,
  };
}
