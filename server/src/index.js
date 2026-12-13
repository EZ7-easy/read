import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import { AppError, extractArticle } from './services/extractor.js';
import { translateBatch, translateText } from './services/translator.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 4000;

app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginResourcePolicy: false,
  })
);
app.use(cors());
app.use(compression());
app.use(express.json({ limit: '2mb' }));

const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests. Please wait a moment and try again.' },
});

app.use('/api', apiLimiter);

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    hasYandexCloudConfig: Boolean(process.env.YANDEX_API_KEY && process.env.YANDEX_FOLDER_ID),
  });
});

app.post('/api/extract', async (req, res, next) => {
  try {
    const { url } = req.body || {};
    const article = await extractArticle(url);
    res.json(article);
  } catch (err) {
    next(err);
  }
});

app.post('/api/translate', async (req, res, next) => {
  try {
    const { text, texts, targetLang, sourceLang } = req.body || {};
    if (Array.isArray(texts)) {
      const result = await translateBatch({ texts, targetLang, sourceLang });
      return res.json(result);
    }
    const result = await translateText({ text, targetLang, sourceLang });
    return res.json(result);
  } catch (err) {
    next(err);
  }
});

app.use((err, _req, res, _next) => {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({ error: err.message });
  }
  console.error('[server error]', err);
  return res.status(500).json({ error: 'Internal server error.' });
});

app.listen(PORT, () => {
  console.log(`Article Reader server listening on http://localhost:${PORT}`);
});
