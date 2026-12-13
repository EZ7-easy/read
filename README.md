# Article Reader

A clean, distraction-free single-page article reader built with React 18, Vite, TailwindCSS, Express, and `@mozilla/readability`. Paste any article URL to strip ads and navigation clutter, highlight passages in 4 colors with notes, translate selections or full articles via Yandex Translate, listen with Web Speech API text-to-speech, export to Markdown/PDF, and organize a local reading library—all persisted in `localStorage`.

## Features

- **URL Extraction (`POST /api/extract`)**: Fetches pages with a 15s timeout, extracts the main readable article using `@mozilla/readability` + `jsdom`, resolves relative image/link URLs, sanitizes HTML with `DOMPurify` on the client, and caches extracted articles in `localStorage` for 24 hours.
- **Text Highlighting**: Select text inside any article to highlight in Yellow, Green, Blue, or Pink, attach notes, change colors, delete, or jump to highlights from the sidebar.
- **Yandex Translation (`POST /api/translate`)**: Translate selected snippets with auto-detected source language, 13 target languages (`EN, RU, DE, FR, ES, IT, TR, AR, ZH, JA, KO, PL, UK`), swap/copy controls, and a full-article translation toggle.
- **Reader Controls & Themes**: Sticky reader toolbar with Light / Sepia / Dark themes, font size (`12–24px`), line height, reading width (`65ch` / `90ch`), reading progress bar, and remaining time indicator.
- **Text-to-Speech**: Web Speech API playback with sentence-by-sentence highlighting, auto-scroll, speed selector (`0.5x–2x`), and language-filtered voices.
- **Library & Export**: Local reading library with search, `All` / `Favorites` / `Unread` tabs, favorites, read status, clear-all confirmation, Markdown export, PDF export (`html2pdf.js`), and shareable link copy.
- **Keyboard Shortcuts**: `/` focus URL input · `t` cycle theme · `h` toggle highlights · `l` toggle library · `+`/`-` font size · `Esc` close popovers.
- **PWA**: Includes `manifest.webmanifest` and `sw.js` service worker for offline app shell caching.

## Setup

1. Install dependencies from the repository root:

   ```bash
   npm install
   ```

2. (Optional) Configure environment variables:

   ```bash
   cp .env.example .env
   ```

3. Start both the Express API server (`http://localhost:4000`) and Vite dev server (`http://localhost:5173`):

   ```bash
   npm run dev
   ```

4. Open `http://localhost:5173` in your browser.

### Building for production

```bash
npm run build
npm start
```

## Getting a Yandex Translate API Key

Without credentials, the backend falls back to the public `translate.yandex.net` endpoint, which may be rate-limited. For reliable production translation:

1. Sign in to the [Yandex Cloud Console](https://console.yandex.cloud/) and create or select a folder (copy its **Folder ID**).
2. Create a **Service Account** with the `ai.translate.user` role.
3. Generate an **API key** for that service account.
4. Add both values to `.env` in the project root:

   ```env
   PORT=4000
   NODE_ENV=development
   YANDEX_API_KEY=your_api_key_here
   YANDEX_FOLDER_ID=your_folder_id_here
   ```

## Project Structure

```text
.
├── .env.example
├── package.json              # npm workspaces + concurrently dev script
├── README.md
├── client/                   # React 18 + Vite + TailwindCSS 3
│   ├── index.html
│   ├── public/
│   │   ├── manifest.webmanifest
│   │   ├── sw.js
│   │   └── icons/
│   └── src/
│       ├── components/       # ReaderToolbar, SelectionToolbar, popovers, sidebar, toasts
│       ├── context/          # AppContext (settings, library, toasts)
│       ├── hooks/            # useSpeechSynthesis
│       ├── pages/            # HomePage, ReaderPage, LibraryPage
│       └── utils/            # api, storage, highlights, export, constants
└── server/                   # Node + Express backend
    └── src/
        ├── index.js          # Express app, helmet, cors, compression, rate-limit
        └── services/
            ├── extractor.js  # Axios + JSDOM + @mozilla/readability
            └── translator.js # Yandex Cloud / public endpoint + in-memory cache
```

## Known Limitations

- **Client-rendered SPAs & anti-bot sites**: Sites that require JavaScript execution, login cookies, or aggressive anti-bot checks (e.g. Cloudflare challenges, strict paywalls) return `403` or `422` since the backend fetches static HTML via Axios.
- **Public Yandex fallback**: When `YANDEX_API_KEY` and `YANDEX_FOLDER_ID` are unset, the public `translate.yandex.net` endpoint may occasionally rate-limit heavy requests.
- **Browser Text-to-Speech**: Available voices depend on the user's operating system and browser Web Speech API implementation.
- **PDF Image CORS**: External images that disallow cross-origin canvas access may be omitted in `html2pdf.js` PDF exports depending on source server CORS headers.
- **Local-only persistence**: Highlights, cached articles, settings, and library items are stored per browser in `localStorage` and do not sync across devices.
