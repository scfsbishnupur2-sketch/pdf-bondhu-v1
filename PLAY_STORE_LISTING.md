# ONEORA — Google Play Store Release Kit

## Brand Identity
- **App Name:** ONEORA
- **Tagline:** One App, More Possibilities
- **Package ID:** `com.oneora.app`
- **Version:** `3.1.0` (`versionCode: 14`)
- **Website:** `https://oneora.app`
- **Developer:** ONEORA
- **Price:** 100% Free (No paid subscriptions, no locked tools at launch)
- **Languages:** English, Bengali (বাংলা), Hindi (हिन्दी)

## Short Description (80 chars max)
> 100% Free offline PDF Studio, Document Scanner, Image Tools, Planner & Vault.

## Full Description
**ONEORA — One App, More Possibilities.**

Transform your smartphone into a fast, private, and completely free document & daily utility studio. ONEORA processes your PDFs, photos, spreadsheets, and personal documents **100% locally on your device** — no forced cloud uploads, no watermarks, no subscriptions.

### PDF Studio & Document Scanner
- **System-Camera Document Scanner:** Instant auto 4-corner perspective crop, corner & edge-midpoint handles with magnifier loupe, Auto Clean / Colour / Grayscale / B&W enhancement filters, and fast multi-page PDF saving.
- **Compress, Merge & Split PDF:** Shrink large files to exact KB/MB targets, boost PDF size up to 50 MB for portal limits, combine documents, or extract pages.
- **Edit, E-Sign & Watermark:** Add text, whiteout mistakes, highlight, draw signatures, stamp watermarks & page numbers.
- **Organize, Repair & Verify:** Rotate/reorder pages, rescue damaged PDFs, inspect e-Aadhaar/PAN digital signatures.
- **PDF to Images, PDF Unlock & Compare:** Export pages as HD JPG/PNG, unlock authorized PDFs, compare two PDFs side-by-side.

### Photo Lab
- **Exact KB Image Reducer & Size Booster:** Shrink any photo to exact KB (20 KB, 50 KB, 100 KB, or custom) or boost image size cleanly up to 50 MB for form portals.
- **Passport Size Photo Maker:** India 35×45mm, PAN 25×35mm, US Visa 51×51mm, background color change & printable A4/4×6 sheets.
- **ID Card 2-in-1 A4 Maker, Photo/Signature Resizer, Cropper, Format Converter, JPG to PDF & Offline OCR (English & Bengali).**

### Work Desk & Everyday Hub
- **Work Desk:** Excel Merger, Excel Cleaner, PDF to Excel, Word/PowerPoint/CSV/ZIP Viewer & Converter.
- **Everyday Hub:** 2026–2027 Indian Holidays Calendar, To-Do, Habits, Reminders, Expense Tracker, Khata Ledger, EMI/GST/SIP/FD/PF Calculators.
- **Smart Lab Tools:** GPS Map Camera, QR & Barcode Scanner, UPI/Wi-Fi QR Generator, Real Internet Speed Test, Level, Compass, Magnifier & Unit Converters.

### Private Vault & Bharat Desk
- Organize local documents into folders with **4-digit PIN lock**, **AES-GCM local encryption**, and **Android Biometric Unlock**.
- Curated **Bharat Desk** with verified official government portal links and PAN/Aadhaar/Voter/Passport checklists (independent utility app — not affiliated with any government agency).

## Privacy Policy Summary
- **Zero File Uploads:** All PDF, image, scanner, spreadsheet, OCR, and vault operations execute strictly on your device.
- **Local Storage Only:** Documents saved in Personal Document Center stay in private device storage (`IndexedDB` / encrypted local records).
- **Minimal Permissions:** Camera is requested when scanning documents/QR codes; Microphone when measuring sound (dB) or voice helper; Location when using GPS Map Camera; Notifications when you set reminders.

## Building & Releasing the Android App Bundle (`.aab`)
1. Normal pushes to `main` build a **debug APK** via `.github/workflows/release.yml` for quick testing on your phone.
2. When ready for Play Store release, ensure GitHub Secrets (`KEYSTORE_BASE64`, `KEYSTORE_PASSWORD`, `KEY_ALIAS`, `KEY_PASSWORD`, `ADMOB_APP_ID_RELEASE`, `ADMOB_BANNER_UNIT_ID_RELEASE`) are set, then push a version tag (e.g. `git tag v3.1.0 && git push origin v3.1.0`):
   - `ONEORA-3.1.0-vc14.aab` (Signed Android App Bundle for Google Play Console)
   - `ONEORA-3.1.0-vc14.apk` (Signed Release APK for verification)
   - `R8-mapping-3.1.0-vc14.txt` (ProGuard/R8 mapping file for Play Console)
