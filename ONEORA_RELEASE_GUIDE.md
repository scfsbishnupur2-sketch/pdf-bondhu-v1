# ONEORA v3.1.0 — Play Store & Production Release Guide

**Brand:** ONEORA — *One App, More Possibilities*  
**Package ID (Application ID):** `com.oneora.app`  
**Android Version:** `versionCode = 14`, `versionName = "3.1.0"`  
**Website:** `https://oneora.app` (configurable via `site.config.json` & `public/oneora-config.js`)  
**Developer:** ONEORA

---

## 1. What Works Out of the Box
- **Offline-First Super App:** All PDF Studio tools (including system-camera document scanner, perspective cropper, flat-field filters, virtualized reader & permanent raster-flattened redaction), Photo Lab, Universal Word/Excel/PPT/ZIP Reader, Daily Life Planner (2026–2027 Indian Holidays, Reminders, Tasks, Habits), Personal Finance Manager (with PDF/Excel/CSV Export), AES-256 Private Vault, and Smart Lab utilities run locally using bundled libraries in `public/vendor/`.
- **Firebase Cloud Sync:** Firestore database and Google Authentication are provisioned and protected by hardened owner-only `firestore.rules`.
- **Static SEO Website & Legal Pages:** Independent static pages (`/privacy.html`, `/terms.html`, `/about.html`, `/contact.html`, `/disclaimer.html`), generated tool landing pages (`/tools/<slug>/index.html`), dynamic `sitemap.xml`, `robots.txt`, and `ads.txt`, all driven by `site.config.json` and `vercel.json`.
- **ONEORA AI Status:** ONEORA AI currently displays cleanly as **Upcoming** (`FEATURES.ai = false` in `public/oneora-config.js`) while `/api/ai/chat` stands ready server-side when enabled.
- **Android Native Capabilities:** System camera `onShowFileChooser` + low-memory capture recovery, IndexedDB scan session persistence, `ReminderReceiver` + `ReminderBootReceiver` (`AlarmManager` + `NotificationManager`), GPS Map Camera permission & native LocationManager fallback, unified Haptics (`VIBRATE`), native Flashlight & Share intents, and differential OTA sync (`ota-manifest.json`).

---

## 2. External Setup Required Before Broad Public Launch

Complete these steps in your external accounts before submitting a tagged production release (`v*`) to Google Play:

1. **Google Play App Signing Keystore (Required for `v*` Release Tags):**
   - Generate your permanent private upload keystore (`oneora-upload.jks`) and store `KEYSTORE_BASE64`, `KEYSTORE_PASSWORD`, `KEY_ALIAS`, and `KEY_PASSWORD` in **GitHub Repository → Settings → Secrets and variables → Actions**.
   - `.github/workflows/release.yml` intentionally **fails** any `v*` version tag build if any signing secret is missing (there is no fallback keystore or hardcoded password). Normal pushes build a debug APK for internal testing only.
   - `applicationId` is **`com.oneora.app`**. Create a fresh app listing under `com.oneora.app` in Google Play Console.

2. **AdMob Production App ID & Ad Units (Required for `v*` Release Tags):**
   - Register **`com.oneora.app`** in Google AdMob, create your production App ID and Anchored Adaptive Banner unit ID, configure a GDPR/UMP consent message in **AdMob → Privacy & messaging**, and set `ADMOB_APP_ID_RELEASE` and `ADMOB_BANNER_UNIT_ID_RELEASE` in GitHub Secrets.
   - Gradle enforces that release tag builds **fail** if release AdMob IDs equal Google's test IDs (`ca-app-pub-3940256099942544*`). Debug builds keep official test IDs.

3. **Website Domain, Vercel & AdSense:**
   - Connect your custom domain in Vercel, update `SITE_URL` in `site.config.json` and `public/oneora-config.js`, and re-run `npm run build` so `sitemap.xml`, `robots.txt`, canonical links, Open Graph tags, and all static HTML pages match your live domain.
   - Replace placeholder `pub-0000000000000000` in `public/ads.txt` and `public/app-ads.txt` once AdSense/AdMob accounts are approved, then set `ADSENSE_CLIENT_ID` / `ADSENSE_SLOTS` and flip `ADS_ENABLED = true`.

4. **Firebase Console Review:**
   - Add `appassets.androidplatform.net` and your production domain under **Firebase Console → Authentication → Settings → Authorized Domains**.
   - Review `firestore.rules` in Firebase Console to confirm owner-only access rules are active.

5. **Google Play Billing (When Activating Subscriptions Later):**
   - Keep `SUBSCRIPTION_ENABLED = false` at Free-First launch, or configure Play Console SKUs (`oneora_plus_monthly`, `oneora_plus_yearly`, `oneora_pro_monthly`, `oneora_pro_yearly`, `oneora_ai_pack_100`, `oneora_ai_pack_500`) and set `GOOGLE_PLAY_PACKAGE_NAME=com.oneora.app` + Play Developer service account credentials on your server.

6. **Play Console Data Safety & Permissions:**
   - Declare `CAMERA`, `RECORD_AUDIO`, `ACCESS_FINE_LOCATION` / `ACCESS_COARSE_LOCATION`, `POST_NOTIFICATIONS`, `SCHEDULE_EXACT_ALARM`, `VIBRATE`, `USE_BIOMETRIC`, optional Firebase Auth/Sync, and AdMob Advertising ID (if `ADS_ENABLED = true`). See `RELEASE_CHECKLIST.md` for exact Data Safety answers.
