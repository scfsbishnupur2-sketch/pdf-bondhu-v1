# ONEORA — Android APK তৈরির ও শেয়ার করার ৩টি সহজ ধাপ

এই প্রজেক্টের ভেতরে সম্পূর্ণ **Android WebView App (`android/`, Package ID: `com.oneora.app`)** এবং অটোমেটিক **GitHub Actions APK Builder (`.github/workflows/build-apk.yml`)** সেটআপ করা আছে।

একবার `.apk` ফাইল বানিয়ে সবাইকে শেয়ার করলেই কাজ শেষ — এরপর আপনি যখনই ওয়েব আপডেট Push করবেন, সবার ফোনের অ্যাপ **অটোমেটিক OTA আপডেট** হয়ে যাবে (নতুন নেটিভ অ্যান্ড্রয়েড পরিবর্তন ছাড়া নতুন করে APK বানানোর বা পাঠানোর দরকার নেই)!

---

## ৩ ধাপে `ONEORA-3.0.apk` ডাউনলোড করুন (কোনো Android Studio ছাড়াই)

### ধাপ ১: ZIP ডাউনলোড করুন
1. প্রজেক্টের সব ফাইল ডাউনলোড করে Unzip করুন।

### ধাপ ২: GitHub-এ আপলোড করুন
1. [github.com](https://github.com)-এ লগইন করে একটি Repository তৈরি করুন (যেমন: `oneora-app`)।
2. Unzip করা সব ফাইল এবং ফোল্ডার (বিশেষ করে `android/` এবং `.github/` ফোল্ডারসহ) ওই Repository-তে আপলোড/Push করুন।

### ধাপ ৩: ২ মিনিটে `ONEORA-3.0.apk` ডাউনলোড করুন
1. আপনার GitHub Repository-র উপরের **Actions** ট্যাবে ক্লিক করুন।
2. **Build ONEORA 3.0 (APK & Play Store AAB)** workflow-টি নিজে থেকেই চলতে শুরু করবে (অথবা **Run workflow** বাটনে ক্লিক করুন)।
3. ২–৩ মিনিট পর সবুজ টিক (✓) এলে, নিচে **Artifacts** সেকশনে **`ONEORA-3.0-Release`** অথবা ডানপাশের **Releases** সেকশনে সরাসরি **`ONEORA-3.0.apk`** এবং Play Store-এর জন্য **`ONEORA-3.0.aab`** ডাউনলোড লিংক পেয়ে যাবেন।
4. ফাইলটি ফোনে ইনস্টল করুন এবং WhatsApp / Telegram-এ সবার সাথে শেয়ার করুন!

---

## অটো-আপডেট কীভাবে কাজ করে?
- এই APK-টি বিল্ট-ইন অফলাইন ইঞ্জিন (`https://appassets.androidplatform.net/index.html`) থেকে চলে এবং ব্যাকগ্রাউন্ডে GitHub `gh-pages` / `ota-manifest.json` থেকে নতুন ওয়েব আপডেট চেক করে।
- অ্যাপের ভেতরে **Offline Asset Loader + Service Worker Cache** যুক্ত করা আছে। তাই ইন্টারনেট না থাকলেও সব PDF / Image / Excel / Vault টুল ১০০% অফলাইনে চলবে।
- ক্যামেরা স্ক্যানার (`Scan to PDF`), GPS লোকেশন টুল, হ্যাপটিক ফিডব্যাক এবং সব ফাইল ডাউনলোড (`Downloads/ONEORA/` ফোল্ডারে) সম্পূর্ণ নেটিভভাবে কাজ করবে।
