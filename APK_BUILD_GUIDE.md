# ONEORA — Android APK ও Play Store Bundle (`.aab`) তৈরির সহজ গাইড

এই প্রজেক্টের ভেতরে সম্পূর্ণ **Android WebView App (`android/`, Package ID: `com.oneora.app`, Version: `3.1.0` / `vc14`)** এবং অটোমেটিক **GitHub Actions Workflow (`.github/workflows/release.yml`)** সেটআপ করা আছে।

---

## ১. বন্ধুদের টেস্টের জন্য Debug APK (কীভাবে ডাউনলোড করবেন)
1. আপনার GitHub Repository-তে সব ফাইল Push করুন।
2. উপরের **Actions** ট্যাবে যান → **ONEORA Android Release & Debug Build** (`.github/workflows/release.yml`) স্বয়ংক্রিয়ভাবে চলবে।
3. ২–৩ মিনিট পর **Artifacts** সেকশনে **`oneora-android-debug`** (`ONEORA-3.1.0-vc14-debug.apk`) ডাউনলোড করে ফোনে ইনস্টল করুন।

*(নোট: Debug APK শুধু পরীক্ষার জন্য এবং Google-এর official Test Ad IDs ব্যবহার করে।)*

---

## ২. Google Play Store-এর জন্য Signed `.aab` ও `.apk` তৈরি (Version Tag দিয়ে)
Play Store-এ আপলোডের আগে **GitHub Repository → Settings → Secrets and variables → Actions**-এ আপনার স্থায়ী Signing Keystore এবং আসল AdMob Release Secrets যোগ করুন:
- `KEYSTORE_BASE64`, `KEYSTORE_PASSWORD`, `KEY_ALIAS`, `KEY_PASSWORD`
- `ADMOB_APP_ID_RELEASE`, `ADMOB_BANNER_UNIT_ID_RELEASE`

তারপর একটি release tag Push করুন:
```bash
git tag v3.1.0
git push origin v3.1.0
```
কয়েক মিনিট পর **Actions → `oneora-android-release`** আর্টিফ্যাক্টে পাবেন:
- **`ONEORA-3.1.0-vc14.aab`** (Play Store-এ আপলোড করুন)
- **`ONEORA-3.1.0-vc14.apk`** (Signed রিলিজ টেস্টিংয়ের জন্য)
- **`R8-mapping-3.1.0-vc14.txt`** (Play Console crash symbolication-এর জন্য)

---

## অটো-আপডেট ও অফলাইন ইঞ্জিন কীভাবে কাজ করে?
- অ্যাপের ভেতরে সম্পূর্ণ **Offline Asset Loader + Service Worker (`oneora-shell`)** যুক্ত আছে, তাই ইন্টারনেট ছাড়াই PDF, Image, Document Scanner, Office, Planner, Money ও Encrypted Vault সব টুল চলে।
- নতুন ওয়েব আপডেট `main`-এ Push করলে `deploy-ota.yml` ও `ota-manifest.json` থেকে ফোনের অ্যাপে ছোট ওয়েব আপডেট পৌঁছে যায় (বড় নেটিভ পরিবর্তন না থাকলে নতুন APK ছাড়াই)।
- ক্যামেরা স্ক্যানার (`Scan Now` সিস্টেম ক্যামেরা + অটো ক্রপ), GPS Map Camera, হ্যাপটিক ফিডব্যাক এবং ফাইল সেভ (`Downloads/ONEORA/`) সম্পূর্ণ নেটিভভাবে কাজ করে।
