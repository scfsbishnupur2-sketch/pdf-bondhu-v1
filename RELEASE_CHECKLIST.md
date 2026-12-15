# ONEORA — Google Play Store Release Checklist (`com.oneora.app`)

**Application ID:** `com.oneora.app`  
**Target / Compile SDK:** Android 16 (API 36) · **Min SDK:** Android 7.0 (API 24)  
**Release Version:** `3.1.0` (`versionCode: 14`, configured in `android/gradle.properties`)  
**Release Artifacts:** Signed `.aab` (Play Store upload), signed `.apk` (direct testing), and `R8-mapping.txt` (Play Console deobfuscation upload).

---

## 1. GitHub Actions Secrets Setup (`.github/workflows/release.yml`)

Create these repository secrets under **GitHub Repository → Settings → Secrets and variables → Actions → New repository secret**:

### Required Signing Secrets
| Secret Name | Value |
|---|---|
| `KEYSTORE_BASE64` | Base64-encoded `.jks` upload keystore file (single line, no line breaks) |
| `KEYSTORE_PASSWORD` | Password for the `.jks` keystore |
| `KEY_ALIAS` | Alias name inside the keystore (e.g. `oneora-upload`) |
| `KEY_PASSWORD` | Password for the key alias |

**Generate a permanent upload keystore (run once on your computer, back it up securely, NEVER commit to Git):**
```bash
keytool -genkeypair -v -storetype PKCS12 \
  -keystore oneora-upload.jks \
  -keyalg RSA -keysize 2048 -validity 10000 \
  -alias oneora-upload

# Encode to single-line base64 for KEYSTORE_BASE64 (Linux/macOS):
base64 -w 0 oneora-upload.jks   # Linux
base64 -i oneora-upload.jks | tr -d '\n'  # macOS
```

### Required Before Going Live with Real Ads (AdMob Release Secrets)
Until these secrets are set, `android/gradle.properties` uses official Google AdMob TEST IDs as safe placeholders so builds never crash.
| Secret Name | Example Format |
|---|---|
| `ADMOB_APP_ID_RELEASE` | `ca-app-pub-XXXXXXXXXXXXXXXX~YYYYYYYYYY` |
| `ADMOB_BANNER_UNIT_ID_RELEASE` | `ca-app-pub-XXXXXXXXXXXXXXXX/1111111111` |
| `ADMOB_NATIVE_UNIT_ID_RELEASE` | `ca-app-pub-XXXXXXXXXXXXXXXX/2222222222` |
| `ADMOB_REWARDED_UNIT_ID_RELEASE` | `ca-app-pub-XXXXXXXXXXXXXXXX/3333333333` |

---

## 2. Google Play Console Steps

1. **Create New App**:
   - Create a new app in Google Play Console with Application ID **`com.oneora.app`** (Play Console does not allow changing the package name of an old `com.nayak.pdfbondhu` app).
2. **Enable Play App Signing**:
   - Under **Release → Setup → App signing**, opt in to Google Play App Signing and use your `oneora-upload.jks` as the upload key.
3. **Store Listing & Policies**:
   - App Name: **ONEORA — Everyday Documents, Money & Life**
   - Privacy Policy URL: Live HTTPS link to your privacy policy (e.g. `https://<your-domain>/privacy`).
   - Category: **Productivity** (or **Tools**).
   - Content Rating: Complete IARC questionnaire (no violence, gambling, or user-generated social feed).
   - Target Audience: **18+ / General audience (not designed for children under 13)** — keeps AdMob/UMP consent standard without Families Policy restrictions.
   - Advertising Declaration: Select **Yes, my app contains ads** (once AdMob live IDs are active).
   - Government Apps Declaration: Select **No** (India Essentials only links to public official portals and includes an independent-utility disclaimer).
4. **Upload Release Bundle & Mapping File**:
   - Download `oneora-android-release` artifact from GitHub Actions.
   - Upload `ONEORA-3.1.0-vc14.aab` to **Internal testing** first → verify on real Android 14/15/16 devices → promote to Closed Testing / Production.
   - Upload `R8-mapping-3.1.0-vc14.txt` under **App bundle explorer → Downloads → ReTrace mapping file** so Play Console crash stack traces are readable.
5. **Google Play Billing (Optional — When Ready Later)**:
   - Currently `SUBSCRIPTION_ENABLED=false` and `OneoraBillingManager` returns safe non-crashing responses when no products exist.
   - When activating subscriptions later: create products (`oneora_plus_monthly`, `oneora_plus_yearly`, `oneora_pro_monthly`, `oneora_pro_yearly`, `oneora_ai_pack_100`, `oneora_ai_pack_500`) under `com.oneora.app`, grant Play Developer API access to your backend service account, and set `GOOGLE_PLAY_PACKAGE_NAME=com.oneora.app`.

---

## 3. Google AdMob Console Steps

1. **Register Android App**:
   - In AdMob → **Apps → Add app → Android**, add **`com.oneora.app`** (link it to the Play Store listing once published).
2. **Create Ad Units**:
   - Create an Anchored Adaptive **Banner** unit (Home / Category / Result screens only), plus optional Native and Rewarded units.
   - Copy the App ID and Ad Unit IDs into the GitHub Secrets listed in Section 1 (or `android/gradle.properties` for local release builds).
3. **Configure UMP Privacy & Messaging (Required for EEA/UK/Switzerland & US States)**:
   - In AdMob → **Privacy & messaging → European regulations (GDPR)**, create and publish a consent message for `com.oneora.app` so `UserMessagingPlatform` presents Google's certified consent dialog before any ads load.
   - Users who decline consent will have ads completely disabled by `OneoraAdManager`.
4. **Publish `app-ads.txt`**:
   - Host `app-ads.txt` on the developer website URL listed in your Google Play Store listing with your real `pub-XXXXXXXXXXXXXXXX` line.

---

## 4. Firebase & Google Cloud Console Steps (If Cloud Sync / Auth Is Used)

1. **Web Firebase Auth in WebView (Current Setup)**:
   - Project: `charming-operation-ztgzl` (configured in `firebase-applet-config.json`).
   - Verify `appassets.androidplatform.net` and your production domain are added under **Firebase Console → Authentication → Settings → Authorized domains**.
   - Confirm `firestore.rules` are deployed and owner-only rules are active.
2. **If Adding Native Firebase SDKs Later (FCM / Crashlytics / Native Google Sign-In)**:
   - Register a new Android app in Firebase Console with package name **`com.oneora.app`**.
   - Add SHA-1 and SHA-256 certificates from **Google Play Console → App signing** (plus your local upload/debug keys).
   - Download `google-services.json` into `android/app/`.
3. **Google Cloud Console Credentials**:
   - Under **APIs & Services → Credentials**, add `com.oneora.app` (and `com.oneora.app.debug` for dev) + SHA-1 fingerprints to any Android-restricted API key or OAuth 2.0 Android client ID.

---

## 5. Google Play Data Safety Form Answers

| Question / Data Category | Recommended Answer | Details / Notes |
|---|---|---|
| Does your app collect or share any required user data types? | **Yes** | Advertising ID (via AdMob SDK when ads enabled) + optional account email/UID only if user signs in for Firebase Cloud Sync. |
| Are all user data encrypted in transit? | **Yes** | `network_security_config.xml` enforces HTTPS (`cleartextTrafficPermitted="false"`). |
| Do you provide a way for users to request data deletion? | **Yes** | In-app **Profile → Privacy & Backup → Delete Cloud Data** plus contact/deletion URL on website. |
| **Personal Files, Photos, PDFs, Documents, Vault** | **Not collected / Not shared** | **Zero personal files are ever uploaded.** All PDF, image, OCR, scanner, and AES-GCM encrypted Vault processing runs 100% locally on-device. |
| **Camera** | **Not collected / Not shared** | Processed strictly on-device for Document Scanner, QR Scanner, GPS Camera, Magnifier, and Flashlight. |
| **Microphone / Audio** | **Not collected / Not shared** | Processed strictly on-device for Sound Meter (dB) and Voice Helper; never recorded to a server. |
| **Location (Precise & Approximate)** | **Optional · Not collected by developer** | Used on-device for GPS Map Camera coordinates (offline-first). Only lat/lon reverse-geocoding / map tile fetch occurs if user enables online address/map stamp. |
| **Device or other IDs (Advertising ID)** | **Collected & Shared (Optional / Consent-gated)** | Used solely by Google Mobile Ads SDK for **Advertising or marketing** and **Fraud prevention/analytics** after UMP consent. |
| **Personal Info (Email / Name / User ID)** | **Optional · Collected only if signed in · Not shared** | Used strictly for optional Firebase Authentication & owner-only Cloud Backup/Sync of Planner/Finance records. |
| **App Info & Performance (Crash logs / Diagnostics)** | **Collected by Google Play / AdMob SDK** | Basic SDK diagnostics/performance telemetry for stability and ad fraud prevention. |

---

## 6. Android Permissions & In-App Justification Text

### Active Permissions in `AndroidManifest.xml`

| Permission | Required / Runtime | Play Policy Purpose | In-App User Justification Text |
|---|---|---|---|
| `INTERNET` & `ACCESS_NETWORK_STATE` | Normal (Install-time) | Optional OTA web updates, Speed Test, optional Firebase Cloud Sync, optional AdMob/UMP consent. | *"Used only for optional updates, cloud backup, internet speed testing, and online address lookup. Core PDF & Vault tools work 100% offline."* |
| `CAMERA` | Runtime (`onPermissionRequest` / file chooser) | Document Scanner, QR/Barcode Scanner, GPS Map Camera, Magnifier, Mirror, Flashlight. | *"ONEORA needs camera access to scan documents to PDF, read QR codes, and capture GPS-stamped photos. Images stay on your device."* |
| `RECORD_AUDIO` | Runtime (`onPermissionRequest`) | Sound Meter (dB) and Voice Helper. | *"ONEORA needs microphone access to measure ambient sound levels (dB) and listen for voice commands locally on your device."* |
| `ACCESS_FINE_LOCATION` & `ACCESS_COARSE_LOCATION` | Runtime (`onGeolocationPermissionsShowPrompt`) | GPS Map Camera coordinates, altitude, and accuracy stamp (works offline via GPS). | *"ONEORA uses your location only when you open GPS Map Camera to stamp accurate coordinates onto your photo. Your location is never tracked in the background."* |
| `POST_NOTIFICATIONS` | Runtime (Android 13+) | User-scheduled Daily Planner, bill, medicine, and document-expiry reminders. | *"Allow notifications so ONEORA can alert you when your scheduled reminders are due."* |
| `SCHEDULE_EXACT_ALARM` | Special App Access (Android 12+, **falls back to inexact alarm if denied**) | Timely user-created Daily Planner / medicine / bill reminders. | *"Allow exact alarms if you want your scheduled reminders to ring at the exact minute. Without this, reminders still work using approximate timing."* |
| `RECEIVE_BOOT_COMPLETED` & `WAKE_LOCK` | Normal | Restore user-scheduled reminders after phone reboot and wake briefly to post notification. | *"Keeps your saved reminders active after you restart your phone."* |
| `com.android.alarm.permission.SET_ALARM` | Normal | Open the system Clock app when the user taps "Open System Alarm". | *"Allows opening your phone's built-in Clock alarms when requested."* |
| `VIBRATE` | Normal | Crisp haptic feedback on UI interactions and reminder notifications. | *"Provides tactile haptic feedback for taps and alerts."* |
| `USE_BIOMETRIC` | Normal (System BiometricPrompt) | Fingerprint / Face / Device PIN unlock for the local Encrypted Document Vault. | *"Verify your identity with fingerprint, face unlock, or device PIN to open your private local Vault."* |
| `WRITE_EXTERNAL_STORAGE` (`maxSdkVersion="28"`) | Legacy Android 7–9 only (disabled on Android 10+) | Save exported PDFs/images to `Downloads/ONEORA/` on Android 7–9 devices. | *"Needed on Android 9 and older to save your exported PDFs and photos into the Downloads folder."* |
| `com.google.android.gms.permission.AD_ID` *(auto-merged by AdMob SDK)* | Normal (Declared in Play Console) | Google Mobile Ads SDK delivery & measurement after UMP consent. | *"Used only after your consent to show non-intrusive ads on Home, Category, and Result screens."* |

### Restricted Permissions Explicitly Removed for Google Play Compliance
- **`REQUEST_IGNORE_BATTERY_OPTIMIZATIONS`** — **Removed** (prohibited by Play policy for non-exempt utility apps; button now opens standard App Info settings).
- **`USE_EXACT_ALARM`** — **Removed** (restricted strictly to dedicated Calendar/Alarm-Clock core apps; replaced by `SCHEDULE_EXACT_ALARM` with automatic inexact `setAndAllowWhileIdle` fallback).
- **`WRITE_EXTERNAL_STORAGE` on SDK 29+** — **Scoped strictly to `maxSdkVersion="28"`** (Android 10–16 uses Scoped Storage `MediaStore.Downloads`).
- **`requestLegacyExternalStorage`** — **Removed** (deprecated on API 30+).
- **`allowBackup`** — **Set to `false`** with explicit `data_extraction_rules.xml` & `backup_rules.xml` so private local documents/vault keys are never backed up unencrypted.
