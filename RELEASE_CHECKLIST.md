# ONEORA — Google Play Store & Website Release Checklist (`com.oneora.app`)

**Application ID:** `com.oneora.app`  
**Target / Compile SDK:** Android 16 (API 36) · **Min SDK:** Android 7.0 (API 24)  
**Release Version:** `3.1.0` (`versionCode: 14`, configured in `android/gradle.properties`)  
**Website Origin (`SITE_URL`):** `https://oneora.app` (configured in `site.config.json` & `public/oneora-config.js`)  
**Release Artifacts:** Signed `.aab` (Play Store upload), signed `.apk` (release verification), and `R8-mapping.txt` (Play Console crash deobfuscation).

---

## Stage 10 & Stage 11 Pre-Release QA & Polish Summary (Automated Checks)

- **Stage 10 — Website (`/` landing) & Web App (`/app`) Routing (`vercel.json`, `server.ts`, `landing.html`, `sitemap.xml`, `manifest.json`, `DEPLOY_WEB.md`):**
  - `/` serves the marketing landing page with **Open Web App → `/app`**; Android APK keeps loading its local `index.html`.
  - Canonical tags, `sitemap.xml`, service worker scope, `/app/` trailing-slash handling, and legal pages (`/privacy.html`, `/terms.html`, `/about.html`, `/contact.html`, `/disclaimer.html`) verified with zero 404s or redirect loops at `1280×800` and `1920×1080`.
- **Stage 11 — Overall Polish, First-Run UX & QA (`oneora-permissions.js`, `oneora-onboarding.js`, `oneora-profile.js`, `i18n.js`, `oneora-compat.js`, `haptics.js`, `oneora-design-system.css`, `index.html`, `sw.js`):**
  - Added a non-blocking Cream/Dark **Web Splash Screen** (`#oneoraSplash`, short logo fade, auto-dismisses ≤ 850 ms, skipped on deep links and `prefers-reduced-motion`).
  - Harmonized the **3-screen Onboarding** (Screen 1 live English / বাংলা / हिन्दी picker, Screen 2 persona ordering, Screen 3 privacy & text size scaling) and suppressed the overlapping duplicate `#firstLaunchLangModal` on first launch.
  - Added unified, trilingual **Contextual Pre-Permission Bottom Sheet** (`public/oneora-permissions.js`) for **camera**, **location**, and **notifications** with real permission-state checks, max-2 dismissal cap, calm `"Not now"` fallback, and `OneoraNav`/`OneoraSheets` integration; wired into `oneora-compat.js`, `oneora-notes.js`, `oneora-planner.js`, `oneora-voice-helper.js`, and `oneora-camtools.js`.
  - Localized `#oneoraRateSheet` and `#oneoraReviewPromptModal` across `en`/`bn`/`hi`; gentle prompt remains capped at 3+ completed tasks and once per session.
  - Upgraded 9 bland/low-contrast tool empty states (`pdfOrganize`, `excelMerge`, `imageConvert`, `imageCompress`, `imgToPdf`, `ocrScanner`, `pdfSign`, `imgCropTool`, `csvViewerTool`) to consistent Pastel contrast tokens while keeping all DOM IDs intact.
  - **Real Bug Fixed During Stage 11 QA:** Guarded `controllerchange` reload in `public/oneora-compat.js` with `hadController` so first-visit Service Worker `clients.claim()` no longer reloads `/app` mid-session; guarded `navigator.vibrate` with `userActivation.hasBeenActive` in `public/haptics.js` to eliminate pre-tap console errors.
  - **Service Worker:** Shell cache bumped to `oneora-shell-v95` (now includes `./oneora-permissions.js`).
- **Automated Verification Results:**
  - **Syntax:** All **47** `public/*.js` files pass `node --check` (`fail=0`).
  - **i18n Parity (`public/i18n.js`):** **531** keys each in `en`, `bn`, `hi` — **0 missing, 0 extra, 0 empty**; all **120** `data-i18n` / `data-i18n-placeholder` keys in `index.html` resolve cleanly.
  - **Entry Points & Share Safety:** All **36** `data-open-tool` targets resolve to valid DOM IDs; **6** `manifest.json` shortcuts valid; `shareFile` & `shareText` helpers verified; **0** `window.alert` / `window.open` calls.
  - **Playwright QA (`360×800` Light & Dark + `1280×800` Desktop):** `0` page errors, `0` console errors, `0 px` horizontal overflow across fresh-launch Onboarding (EN/BN/HI), deep-link skip, Permission sheets (camera/location/notifications + EN/BN/HI + max-2 nag cap), Rating prompt/sheet, Home, all **8** categories, and **15** core/empty-state tools.
- **Pending for Play Store Launch (Real-Device & Manual Steps):**
  - Real-device Android 360 dp & Android 13–16 physical test of camera intent, GPS outdoor lock, exact/inexact reminders, biometric Vault unlock, native splash transition, Play In-App Review dialog, and Play Store `.aab` internal testing track.
  - Manual publisher setup below (Upload Keystore + GitHub Secrets, AdMob IDs/UMP/`app-ads.txt`, Vercel custom domain + `ads.txt`, Firebase authorized domains, and `v3.1.0` tag).

---

## Stage 12 — First-Run, Permissions, In-App Review, Size & Crash Visibility Summary

- **Contextual Pre-Permission Bottom Sheet (`public/oneora-permissions.js`, `public/oneora-voice-helper.js`, `MainActivity.kt`):**
  - Extended to all **4** permissions: **camera**, **location**, **notifications**, and **microphone** (wired into `startVoiceDictation` right before `SpeechRecognition`).
  - Added native `AndroidBridge` helpers: `hasCameraPermission()`, `hasMicPermission()`, `hasLocationPermission()`, `shouldShowPermissionRationale(kind)`, `getDeviceModel()`, and `getAndroidVersion()`.
  - Checks real permission state before prompting, caps dismissals at **2** per permission (`MAX_NAGS = 2`), shows calm fallback copy when denied, and offers **Open Settings** when permanently blocked.
- **Native Splash Screen & Reordered 3-Screen Onboarding (`themes.xml`, `colors.xml`, `values-night/colors.xml`, `AndroidManifest.xml`, `activity_main.xml`, `MainActivity.kt`, `oneora-onboarding.js`, `index.html`):**
  - Integrated AndroidX SplashScreen API (`androidx.core:core-splashscreen:1.0.1`) with cream (`#FFF7EE`) / dark (`#110D1B`) matching WebView background so there is zero white flash.
  - Web splash (`#oneoraSplash`) skips immediately on deep links or when `document.readyState === 'complete'`.
  - Onboarding reordered to: **(1) Language** (EN / BN / HI applied immediately), **(2) What ONEORA does** (*"Scan, stamp and organize offline"* + privacy summary), **(3) Personalise** (Student, Shop Owner, Job Seeker, General + text size scaling). Zero permission requests inside onboarding.
- **Policy-Safe Google Play In-App Review (`MainActivity.kt`, `build.gradle.kts`, `oneora-profile.js`, `index.html`):**
  - Added `com.google.android.play:review-ktx:2.0.2` via `AndroidBridge.requestInAppReview()` (fails silently when Play chooses not to display).
  - Removed custom star-rating gate from `#oneoraRateCard`; manual **Rate ONEORA on Play Store** opens the Play listing directly.
  - Enforced strict rules: ≥ 3 completed tasks, ≥ 3 days since install, ≥ 60 days since last request, never on first launch, never twice in one session; debug override helpers exposed on `window.OneoraProfile` for QA.
- **Bundle Size & Startup Speed (`scripts/optimize-dist.mjs`, `package.json`, `public/sw.js`, `public/oneora-compat.js`):**

| Metric | Before Stage 12 | After Stage 12 | Reduction |
|---|---:|---:|---:|
| `dist/` total size | **71.99 MB** | **45.62 MB** | **−26.37 MB** |
| Unused `dist/assets/aistudio/` | **25.11 MB** | **0 MB** | **−25.11 MB** |
| Top-level `dist/*.js` (46 files, ES2017 minified) | **3.47 MB** | **2.26 MB** | **−1.21 MB** |
| `dist/oneora-design-system.css` (minified) | **195.0 KB** | **144.5 KB** | **−50.5 KB** |
| SW precache (`APP_SHELL_ASSETS`) | **4.59 MB (73 files)** | **1.51 MB (33 files)** | **−3.08 MB (−67%)** |
| Lazy-loaded `dist/vendor/` (cached on first use) | **40 MB** | **40 MB** | unchanged (on-demand) |
| Source maps (`*.map`) in `public/` & `dist/` | **0** | **0** | clean |

  - Added `window.OneoraPerf` startup timing log inside **Settings → Diagnostics** (`#oneoraDiagStartupGrid`). Measured headless Chromium timings: `compatInit: 184 ms`, `DOM Ready: 1090 ms`, `Interactive Home: 1511 ms`, `Load: 1666 ms` (target: `< 2500 ms`).
  - Added `RUNTIME_ASSETS_CACHE` (`oneora-runtime-v1`) in `public/sw.js` (shell bumped to **`oneora-shell-v97`**) so feature scripts are cached on first use and continue working offline.
  - Wired `oneora:taskcompleted` into successful saves in `public/app.js` (`utils.downloadBlob` chunked, native, and web download paths — never inside error handlers) so every saved PDF, export, and report counts accurately toward the Google Play In-App Review trigger.
- **Crash Visibility Without Analytics (`build.gradle.kts`, `oneora-compat.js`, `index.html`, `.github/workflows/release.yml`):**
  - Confirmed **0** analytics or crash SDKs in web app and Android Gradle config; release AAB includes `ndk { debugSymbolLevel = "FULL" }` alongside R8 mapping artifact uploaded by GitHub Actions.
  - Added **Settings → Help & Feedback → "Report a problem"** (`#oneoraReportProblemBtn`) and **Diagnostics → "Report a problem"** (`#oneoraDiagReportBtn`) preparing a `mailto:support@oneora.app` draft containing app version, device model, Android version, startup timings, and the last 20 local errors (user reviews & sends; nothing auto-sent).
- **Stage 12 Automated Verification:**
  - All `public/*.js` + `scripts/optimize-dist.mjs` pass `node --check`.
  - i18n parity: **542** keys each in `en`, `bn`, `hi` — **0 missing, 0 extra, 0 empty**; **123** `data-i18n` tags in `index.html` resolve cleanly.
  - `npm run build` succeeded (`optimize-dist` + OTA manifest `v4.7.0`, 104 files).
  - Playwright QA (`360×800` Light/Dark + `1280×800` Desktop): **0** page errors, **0** console errors, **0 px** horizontal overflow; verified 3-screen onboarding (EN/BN/HI), all 4 permission sheets (`camera`, `location`, `notifications`, `microphone`, 2-ask cap & blocked state), all 6 rating trigger rules, deep-link splash skip, startup timing rows, and `mailto:` problem report draft.

---

## Remaining Manual Steps Before Public Launch

### 1. Create Upload Keystore & Add GitHub Actions Signing Secrets
Run once on your computer (keep `oneora-upload.jks` backed up offline — NEVER commit it to Git):
```bash
keytool -genkeypair -v -storetype PKCS12 \
  -keystore oneora-upload.jks \
  -keyalg RSA -keysize 2048 -validity 10000 \
  -alias oneora-upload

# Encode to single-line base64:
base64 -w 0 oneora-upload.jks            # Linux
base64 -i oneora-upload.jks | tr -d '\n' # macOS
```
Add these 4 secrets in **GitHub Repository → Settings → Secrets and variables → Actions**:
- `KEYSTORE_BASE64` — single-line base64 of `oneora-upload.jks`
- `KEYSTORE_PASSWORD` — keystore password
- `KEY_ALIAS` — e.g. `oneora-upload`
- `KEY_PASSWORD` — key password

### 2. Google AdMob Console & Release Ad Secrets
1. In Google AdMob → **Apps → Add app → Android**, register **`com.oneora.app`**.
2. Create your production **Banner** unit (Home / Category / Result screens only), plus optional Native and Rewarded units.
3. Under **AdMob → Privacy & messaging → European regulations (GDPR)**, create and publish a UMP consent message for `com.oneora.app`.
4. Add these required secrets in **GitHub Repository → Settings → Secrets and variables → Actions** (before tagging a `v*` release):
   - `ADMOB_APP_ID_RELEASE` (`ca-app-pub-XXXXXXXXXXXXXXXX~YYYYYYYYYY`)
   - `ADMOB_BANNER_UNIT_ID_RELEASE` (`ca-app-pub-XXXXXXXXXXXXXXXX/1111111111`)
   - *(Optional if used)* `ADMOB_NATIVE_UNIT_ID_RELEASE`, `ADMOB_REWARDED_UNIT_ID_RELEASE`
5. Replace `pub-0000000000000000` in `public/app-ads.txt` with your real publisher ID and deploy so `https://<your-domain>/app-ads.txt` is reachable.

### 3. Website Custom Domain, Vercel & Google AdSense
1. Attach your custom domain (e.g. `oneora.app`) in **Vercel → Project Settings → Domains** (or set your final domain in `site.config.json` and `public/oneora-config.js`, then run `npm run build` and push).
2. Add your server environment variables in Vercel if/when enabling optional backend features (`GEMINI_API_KEY`, `ALLOWED_ORIGINS`).
3. Add your production domain AND `appassets.androidplatform.net` under **Firebase Console → Authentication → Settings → Authorized domains**, and confirm `firestore.rules` is deployed.
4. Once Google AdSense approves your site:
   - Replace `pub-0000000000000000` in `public/ads.txt` with your real publisher line.
   - Set `ADSENSE_CLIENT_ID` and `ADSENSE_SLOTS` in `public/oneora-config.js` and flip `ADS_ENABLED = true` (ads stay consent-gated and only render on landing, SEO tool pages, and result screens).

### 4. Build the Signed Release `.aab` & `.apk` via Version Tag
After Secrets in Steps 1 & 2 are saved on GitHub, bump `ONEORA_VERSION_CODE` / `ONEORA_VERSION_NAME` in `android/gradle.properties` if needed and push a version tag:
```bash
git tag v3.1.0
git push origin v3.1.0
```
Wait ~3–5 minutes for **GitHub Actions → `oneora-android-release`** and download:
- `ONEORA-3.1.0-vc14.aab` (for Google Play Console)
- `ONEORA-3.1.0-vc14.apk` (for real-device release testing)
- `R8-mapping-3.1.0-vc14.txt` (for Play Console crash deobfuscation)

### 5. Google Play Console Submission Steps
1. **Create App:** Create a new listing under Application ID **`com.oneora.app`**.
2. **Play App Signing:** Opt in under **Release → Setup → App signing** using `oneora-upload.jks` as your upload key.
3. **Store Listing & Declarations:**
   - App Name: **ONEORA — Everyday Documents, Money & Life**
   - Privacy Policy URL: `https://oneora.app/privacy.html` (replace with your live domain)
   - Category: **Productivity**
   - Content Rating: Complete IARC questionnaire
   - Target Audience: **18+ / General audience (not designed for children under 13)**
   - Ads Declaration: **Yes, my app contains ads** (once `ADS_ENABLED = true` with live AdMob IDs)
   - Government Apps Declaration: **No** (Bharat Desk is an independent utility linking to public official portals)
4. **Upload Bundle & Mapping:** Upload `ONEORA-3.1.0-vc14.aab` to **Internal testing** first, attach `R8-mapping-3.1.0-vc14.txt` under **App bundle explorer → ReTrace mapping file**, test on Android devices, then promote to Closed Testing / Production.

---

## Google Play Data Safety Form Answers

| Question / Data Category | Recommended Answer | Details / Notes |
|---|---|---|
| Does your app collect or share any required user data types? | **Yes** | Advertising ID (via AdMob SDK when ads enabled) + optional account email/UID only if user signs in for Firebase Cloud Sync. |
| Are all user data encrypted in transit? | **Yes** | `network_security_config.xml` enforces HTTPS (`cleartextTrafficPermitted="false"`). |
| Do you provide a way for users to request data deletion? | **Yes** | In-app **Profile → Privacy & Backup → Delete Cloud Data** plus contact/deletion instructions at `/privacy.html` and `/contact.html`. |
| **Personal Files, Photos, PDFs, Documents, Vault** | **Not collected / Not shared** | **Zero personal files are ever uploaded.** All PDF, image, OCR, scanner, and AES-GCM encrypted Vault processing runs 100% locally on-device. |
| **Camera** | **Not collected / Not shared** | Processed strictly on-device for Document Scanner, QR Scanner, GPS Camera, Magnifier, and Flashlight. |
| **Microphone / Audio** | **Not collected / Not shared** | Processed strictly on-device for Sound Meter (dB) and Voice Helper; never recorded to a server. |
| **Location (Precise & Approximate)** | **Optional · Not collected by developer** | Used on-device for GPS Map Camera coordinates (offline-first). Optional reverse-geocoding / map thumbnail fetch occurs only if online. |
| **Device or other IDs (Advertising ID)** | **Collected & Shared (Optional / Consent-gated)** | Used solely by Google Mobile Ads SDK for **Advertising or marketing** and **Fraud prevention/analytics** after UMP consent. |
| **Personal Info (Email / Name / User ID)** | **Optional · Collected only if signed in · Not shared** | Used strictly for optional Firebase Authentication & owner-only Cloud Backup/Sync of Planner/Finance records. |
| **App Info & Performance (Crash logs / Diagnostics)** | **Collected by Google Play / AdMob SDK** | Basic SDK diagnostics/performance telemetry for stability and ad fraud prevention. |

---

## Android Permissions & Play Policy Summary

- **Active Permissions:** `INTERNET`, `ACCESS_NETWORK_STATE`, `CAMERA`, `RECORD_AUDIO`, `ACCESS_FINE_LOCATION`, `ACCESS_COARSE_LOCATION`, `POST_NOTIFICATIONS`, `SCHEDULE_EXACT_ALARM` *(with automatic inexact fallback)*, `RECEIVE_BOOT_COMPLETED`, `WAKE_LOCK`, `SET_ALARM`, `VIBRATE`, `USE_BIOMETRIC`, `WRITE_EXTERNAL_STORAGE` *(strictly `maxSdkVersion="28"`)*.
- **Restricted Permissions Removed:** `REQUEST_IGNORE_BATTERY_OPTIMIZATIONS`, `USE_EXACT_ALARM`, `requestLegacyExternalStorage`, and `allowBackup` (`false`).

---

## Stages 1–8 Upgrade & Final QA Summary (`oneora-shell-v105`)

- **Stage 1 — Screen Transition Jitter & Ghosting (`oneora-shell-v98`):**
  - Enforced single visible full screen at a time, solid scrims on sheets/overlays, `scrollTop = 0` on newly opened screens with scroll restoration on Back, `history.scrollRestoration = "manual"`, fixed-height compact sticky category header, and deferred heavy list rendering with skeleton state.
- **Stage 2 — Clean Category Screens (`oneora-shell-v99`):**
  - Removed filter chip rows and redundant `"Offline"` card badges; kept search, grid/list toggle, tool count, pin star, and a subtle cloud icon solely on tools that require internet; Popular row shown only when holding 3+ tools.
- **Stage 3 — Letters & Applications Library (`oneora-shell-v100`):**
  - Placed **Letters & Applications** as the featured first large card in Bharat Desk (`#oneoraFeaturedLettersCard`), opening straight into a searchable offline library of **108 templates** across 10 categories in **English, Bengali, and Hindi** (`public/data/letters-templates.json`, lazily fetched — not precached in SW).
  - Includes form + live preview + direct edit, Voice-to-text, upcoming AI polish hook, Copy, multi-page A4 Unicode PDF export, UTF-8 OOXML `.docx` export, Share, Save to My Files, and draft-only disclaimer.
- **Stage 4 — GPS Map Camera High Quality & Premium Stamp (`oneora-shell-v101`):**
  - Stamping processes full camera photo up to **4000 px** (never below **2400 px** on long edge, JPEG `0.92`, graceful OOM downscale ladder `4000 → 3200 → 2400 → 1600`) and reports final pixel dimensions + file size.
  - Removed all unconfigured map tiles & `"API KEY REQUIRED"` boxes; added premium vector **Location Card** (pin, village, coordinates) plus offline **Open Location Code (Plus Code)** encoder (`47.365562, 8.524813 → 8FVC9G8F+6W`).
  - Added 4 stamp templates (`classic`, `compact`, `report`, `minimal`), 4 colour themes, 18 field toggles remembered per project, post-capture quick sheet with `"Keep same note for next photos"`, IndexedDB project Collections, multi-photo share, and A4 PDF report export.
- **Stage 5 — 6 New Offline Pastel Games in Play Zone (`oneora-shell-v102`):**
  - Added **Arrow Flow**, **Block Fit**, **Math Grid**, **Word Hunt (EN/BN/HI)**, **Sudoku (4 levels, notes & hints)**, and **Tile Merge (pastel orbs)** in `public/oneora-games-plus.js`.
  - Features SVG preview thumbnails, `"New"` badges (no duplicate rows in Popular), first-launch tutorials, soft Web Audio SFX + haptic toggles, daily challenges, streaks, local top-5 leaderboards, auto-save/resume, 15-minute `"Take a break"` reminder, and `rewardedHintHook` (zero ads inside gameplay).
- **Stage 6 — 10-Second Slow-Motion Feature Reel on Home (`oneora-shell-v103`):**
  - Added **"See what ONEORA can do"** card (`public/oneora-feature-reel.js`) above the Home footer with 6 looping HTML/CSS/SVG mock-up scenes (Scan to PDF, GPS Map Camera, PDF Studio, Passport Photo, EMI Report, Play Zone), Ken Burns zoom, parallax drift, frosted glass captions in EN/BN/HI, `IntersectionObserver` visibility autoplay, tap-to-pause, clickable 6-segment progress bar, reduced-motion support, and unchanged ONEORA logo (`./icon.svg`).
- **Stage 7 — Website Tool Deep Links (`oneora-shell-v104`):**
  - Updated `src/oneora-seo-catalog.ts` and `public/landing.html` so **all 95 `/tools/<slug>` pages** and directory `"Open Tool →"` links point to **`/app#tool=<slug>`**.
  - Added startup and `hashchange` deep-link routing in `public/india-vault.js` (and splash skip on `#tool=` in `index.html`) supporting SEO slugs, Stage 5 game slugs, and legacy `?tool=` links.
- **Stage 8 — Final Automated QA Verification (`oneora-shell-v105`):**
  - `node --check`: **0 syntax errors** across all modified/new scripts.
  - `npm run build`: **Succeeded** (`50` minified JS files, `1` minified CSS file, `95` static SEO tool pages, OTA manifest `v4.7.0`, `109` files).
  - Headless Chromium regression sweep (`360×800` Light & Dark mode against built `dist/`):
    - Single visible screen (`visCount: 1`), `filterChips: 0`, `offlineBadges: 0`, `lettersFirst: true`, `tplCount: 108`.
    - `OneoraGpsPro`: Plus Code verified (`8FVC9G8F+6W`), `apiKeyText: false`, `blockedTiles: 0`.
    - Play Zone: `cards: 6`, `badges: 6`, `popularDupes: 0`.
    - Feature Reel: `reelPresent: true`, `scenes: 6`, `logoUnchanged: true`.
    - Website Deep Links: `95 / 95` `/tools/<slug>` pages use `/app#tool=<slug>`.
    - **0** horizontal overflow (dark mode), **0** page errors, **0** console errors.
  - **Pending Real-Device Checks before Play Store Launch:**
    - Physical Android phone test of rapid category transitions, camera full-res EXIF stamping, GPS/compass/barometer sensors, offline Word Hunt (BN/HI), and Play Store `.aab` internal testing release with signing secrets.

