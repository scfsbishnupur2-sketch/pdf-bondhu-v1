# Deploying ONEORA Web & PWA on Vercel

ONEORA uses a single build output (`dist/`) that serves both the public marketing/directory website at `/` and the full offline-first Web App / PWA at `/app`—while keeping `dist/index.html` untouched at the root of the bundle so the Android APK and OTA updater continue loading their local `index.html`.

---

## 1. Exact Vercel Project Settings

| Vercel Setting | Value | Notes |
| --- | --- | --- |
| **Framework Preset** | `Other` (or `Vite`) | Routing is explicitly handled by `vercel.json`. |
| **Build Command** | `npm run build` | Runs `tsx scripts/generate-static-site.mjs && vite build && node scripts/generate-ota-manifest.mjs`. |
| **Output Directory** | `dist` | Contains the built Web App, `landing.html`, static policy pages, 95 `/tools/<slug>/` SEO pages, `sitemap.xml`, and `ota-manifest.json`. |
| **Install Command** | `npm install` | Standard npm install (default). |
| **Root Directory** | `./` (repository root) | Leave blank / root. |
| **Node.js Version** | `22.x` | Recommended LTS (`@types/node` 22.x). |
| **Trailing Slash** | `false` (default) | Do **not** enable Vercel `trailingSlash: true`; `vercel.json` redirects `/app/` → `/app` with `308` so `./` relative assets resolve cleanly. |

---

## 2. Environment Variables (Vercel Dashboard → Settings → Environment Variables)

Set these for **Production** and **Preview** deployments:

| Variable | Required? | Default / Example | Purpose |
| --- | --- | --- | --- |
| `GEMINI_API_KEY` | Required for AI tools | `AIza...` | Server-side Gemini API key used exclusively by `/api/ai/chat`. Never exposed to client JS. |
| `SITE_URL` | Recommended | `https://oneora.app` | Origin used at build time for `<link rel="canonical">`, OpenGraph URLs, `sitemap.xml`, `robots.txt`, and `manifest.json`. |
| `APP_URL` | Optional | `https://oneora.app` | Public app URL fallback for sharing and server origin checks. |
| `ONEORA_APP_KEY` | Optional (Security) | *(empty or shared token)* | If set, requests to `/api/ai/chat` and `/api/feedback` must include matching `X-Oneora-Key` header. Leave unset for open public web access unless pairing with a custom proxy/client key. |
| `ALLOWED_ORIGINS` | Optional (CORS) | `https://oneora.app,https://appassets.androidplatform.net` | Comma-separated extra allowed origins for API CORS (defaults cover `https://oneora.app`, Vercel preview hosts, localhost, and Android WebView assets). |
| `GEOCODER_URL` | Optional | *(empty)* | Custom reverse geocoder endpoint supporting `{lat}`, `{lon}`, `{lang}`, `{apiKey}` for `/api/geocode/reverse` (Node `server.ts`). Leave empty to use built-in cached Nominatim lookup. |
| `GEOCODER_API_KEY` | Optional | *(empty)* | API key passed into `GEOCODER_URL` if configured. |
| `GEOCODER_USER_AGENT` | Optional | `ONEORA-GPS-MapCamera/4.7 (https://oneora.app; support@oneora.app)` | Policy-compliant User-Agent header for Nominatim reverse geocoding. |

> **Firebase & Auth (`firebase-applet-config.json`)**: Optional Google Sign-In / Cloud Sync config lives in `firebase-applet-config.json` (public client config) and is bundled automatically. Remember to add your custom domain (e.g., `oneora.app`) and `*.vercel.app` preview domains to **Firebase Console → Authentication → Settings → Authorized domains** if using optional Cloud Sync.

---

## 3. URL & Routing Architecture (`vercel.json` & `server.ts`)

| Path | Destination | Notes |
| --- | --- | --- |
| `/` | `landing.html` | Public website landing page, pricing overview, and interactive all-tools directory. `"Open Web App"` links to `/app`. |
| `/app` | `index.html` | Full ONEORA Web App (desktop rail/sidebar, mobile bottom tabs, offline tools, deep links like `/app?tool=pdfMerge`). |
| `/app/` | `308` redirect → `/app` | Preserves query strings (`?tool=...`) so relative `./` scripts and vendor files never 404. |
| `/privacy`, `/privacy.html` | `privacy.html` | Privacy Policy static page. |
| `/terms`, `/terms.html` | `terms.html` | Terms of Use static page. |
| `/about`, `/about.html` | `about.html` | About ONEORA static page. |
| `/disclaimer`, `/disclaimer.html` | `disclaimer.html` | Accuracy & independence disclosures. |
| `/contact`, `/contact.html` | `contact.html` | Contact & feedback static page. |
| `/tools/<slug>/` | `tools/<slug>/index.html` | Prerendered static guide & FAQ page for each built-in tool; `"Open tool →"` links to `/app?tool=...`. |
| `/sitemap.xml`, `/robots.txt`, `/ads.txt` | Static root files | Search engine indexing and crawler directives. |
| `/sw.js` | Service Worker (`Service-Worker-Allowed: /`, `no-cache`) | Registered at scope `/` with offline shell support for both `/` and `/app`. |
| `/api/*` | Serverless Functions / Express API | `/api/health`, `/api/ai/chat`, `/api/feedback`. Never cached by Service Worker or Edge CDN. |
| Android APK (`assets/www/index.html`) | Local `index.html` | Unaffected; Android `WebViewAssetLoader` continues loading local `index.html` directly inside the APK. |

---

## 4. Pre-Deploy & Post-Deploy Checklist

1. Run `npm run build` locally and verify `dist/landing.html`, `dist/index.html`, `dist/sitemap.xml`, `dist/privacy.html`, `dist/terms.html`, `dist/about.html`, `dist/contact.html`, and `dist/tools/*/index.html` exist.
2. Push / deploy to Vercel with **Build Command** `npm run build` and **Output Directory** `dist`.
3. After deploy, verify:
   - `https://oneora.app/` returns the landing page (`200 OK`, `<link rel="canonical" href="https://oneora.app/">`)
   - `https://oneora.app/app` opens the interactive Web App (`200 OK`, `<link rel="canonical" href="https://oneora.app/app">`)
   - `https://oneora.app/app/` redirects `308` → `/app`
   - `https://oneora.app/privacy`, `/terms`, `/about`, `/contact`, `/disclaimer`, `/sitemap.xml`, and `/tools/merge-pdf/` all return `200 OK`
   - `https://oneora.app/api/health` returns `{ "ok": true, ... }`
   - Service Worker `/sw.js` returns `Service-Worker-Allowed: /` and `Cache-Control: no-cache, no-store, must-revalidate`
