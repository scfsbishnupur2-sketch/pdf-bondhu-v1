(function(global) {
  const LANG_KEY = "oneora_lang_v2";
  const DICT = {
    en: {
      brandTagline: "One App. Everyday Solutions.",
      navHome: "Home",
      navAllTools: "All Tools",
      navMyFiles: "My Files",
      navRecent: "Recent",
      navProfile: "Profile",
      welcomeMorning: "Good Morning",
      welcomeAfternoon: "Good Afternoon",
      welcomeEvening: "Good Evening",
      welcomeSubtitle: "All your documents, images & daily tools — 100% free and private on your device.",
      searchPlaceholder: "Search tools or ask AI",
      quickActionsTitle: "Quick Actions",
      qaScan: "Scan",
      qaCompress: "Compress",
      qaMerge: "Merge",
      qaQr: "QR Scanner",
      popularTools: "Popular Tools",
      recentTools: "Recently Used",
      favouriteTools: "Favourite Tools",
      browseCategories: "Explore Categories",
      catPdfStudio: "PDF Studio",
      catPdfSub: "Compress, Merge, Scan, Edit, Verify & more",
      catImageStudio: "Image Studio",
      catImageSub: "Exact KB Reducer, Passport Photo, Crop, OCR",
      catOfficeStudio: "Office Studio",
      catOfficeSub: "Excel Merge/Clean, CSV Viewer, ZIP Studio",
      catDailyUtils: "Daily Utilities",
      catDailySub: "Calculators, Converters, Notes, Expenses, QR",
      catIndiaEss: "India Essentials",
      catIndiaSub: "Official Portals, Checklists, GST, Calendar",
      catDocCenter: "Personal Document Center",
      catDocSub: "Folders, PIN & AES-GCM Encrypted Local Vault",
      recentDocsTitle: "Recently Processed Documents",
      recentDocsEmpty: "No processed documents yet. Any PDF, image, or spreadsheet you save will appear here.",
      dailyRecsTitle: "Useful Daily Recommendations",
      rec1Title: "Apply for Govt Exam or PAN?",
      rec1Sub: "Resize photo to exact 20KB–50KB or make a 35×45mm Passport Photo sheet.",
      rec2Title: "Check e-Aadhaar or Certificate",
      rec2Sub: "Verify embedded PDF digital signature & tamper integrity offline.",
      rec3Title: "Calculate GST, EMI & Monthly Bills",
      rec3Sub: "Open Daily Utilities for instant GST, Loan EMI & Electricity Bill calculators.",
      allToolsTitle: "All Tools Directory",
      allToolsSub: "Every tool is 100% free, fast, and works locally without uploading your private files.",
      tabAll: "All",
      tabPdf: "PDF Studio",
      tabImage: "Image Studio",
      tabOffice: "Office Studio",
      tabDaily: "Daily Utilities",
      tabIndia: "India Essentials",
      myFilesTitle: "Personal Document Center",
      myFilesSub: "Store, organize, preview, and encrypt personal documents locally on your device.",
      recentTabTitle: "Recent Activity",
      recentTabSub: "Jump back into your recently used tools and saved documents with one tap.",
      profileTitle: "Profile & Settings",
      profileSub: "Personalize language, theme, vault security, and local storage preferences.",
      langModalTitle: "Choose Your Language",
      langModalSub: "Select your preferred language for ONEORA. You can switch anytime in Settings.",
      langContinue: "Continue to ONEORA",
      appearanceTitle: "Appearance",
      themeLight: "Light",
      themeDark: "Dark",
      themeSystem: "System",
      languageTitle: "Language",
      privacyGuaranteeTitle: "100% Private & Local",
      privacyGuaranteeText: "Your files never leave your phone or browser. Zero cloud uploads, zero subscriptions, 100% free.",
      clearHistoryBtn: "Clear Recent History",
      shareAppBtn: "Share ONEORA",
      rateAppBtn: "Rate App",
      feedbackBtn: "Send Feedback",
      helpBtn: "Help & Support",
      privacyPolicyBtn: "Privacy Policy",
      termsBtn: "Terms & Conditions",
      aboutBtn: "About ONEORA",
      backHome: "Back",
      offlineNotice: "Offline Mode — Running locally. All core PDF, Image, Office & Utility tools continue working.",
      noSearchResults: 'No matching tool found. Try "compress pdf", "passport photo", "gst", "qr", or "merge".',
      popularSearchesLabel: "Popular:",
      recentSearchesLabel: "Recent:",
      scanNowBtn: "Scan Now",
      scanModeDocument: "Document",
      scanModeIdCard: "ID Card",
      scanModeBook: "Book",
      scanModePhoto: "Photo",
      scanFilterOriginal: "Original",
      scanFilterMagic: "Magic Colour",
      scanFilterGray: "Grayscale",
      scanFilterBw: "B&W",
      scanOptionsTitle: "Scanner Options",
      scanFlash: "Flash",
      scanGallery: "Gallery",
      scanDone: "Done",
      scanQualityLabel: "Scan Quality",
      scanPageSizeLabel: "PDF Page Size",
      scanAutoCropLabel: "Auto-Crop Document Only",
      catFilterAll: "All",
      catFilterPopular: "Popular",
      catFilterPinned: "Pinned",
      catFilterOffline: "Offline",
      catFilterOnline: "Needs internet",
      badgeOffline: "Offline",
      badgeOnline: "Needs internet",
      viewGrid: "Grid view",
      viewList: "List view",
      catSmartTools: "Smart Tools",
      catGamesFun: "Games & Fun",
      measureTabPhoto: "Photo Ruler",
      measureTabHeight: "Height & Dist",
      measureTabRuler: "Ruler & Level",
      measureTabVolume: "Volume",
      measureTabUnits: "Unit Converter",
      measureNotArcoreTitle: "Camera & Sensor Based · Not ARCore",
      measureNotArcoreDesc: "Measurements use reference-object calibration and phone tilt/accelerometer sensors rather than ARCore depth tracking. Calibrate carefully for best accuracy.",
      sensorTabCompass: "Compass",
      sensorTabMetal: "Metal Detector",
      sensorTabSound: "Sound Meter",
      sensorTabLight: "Light Meter",
      sensorTabFlashlight: "Flashlight",
      sensorTabMagnifier: "Magnifier",
      sensorTabMirror: "Mirror",
      sensorSaveShotBtn: "Save Screenshot",
      sensorSavedTitle: "Screenshot saved",
      sensorCompassTitle: "Magnetic Compass",
      compassLockBtn: "Lock Bearing",
      compassUnlockBtn: "Unlock Bearing",
      compassTip: "Tip: Keep the device flat and away from magnets or metal tables. Move in a figure-8 motion to calibrate.",
      sensorMetalTitle: "Metal Detector",
      metalStatusNormal: "Normal Earth Field (~25–65 µT)",
      metalStatusNear: "Elevated Magnetic Field",
      metalStatusDetected: "Metal / Strong Field Detected",
      sensorSoundTitle: "Sound Meter",
      soundApproxTitle: "Approximate dB Estimate",
      soundApproxDesc: "Smartphone microphones vary by model. Use the calibration offset below to match a known reference. Not a certified SPL meter.",
      soundStartBtn: "Start Mic",
      soundStopBtn: "Stop Mic",
      sensorLightTitle: "Light Meter",
      lightUseCamBtn: "Camera Estimate",
      sensorFlashTitle: "Flashlight",
      flashOn: "TORCH ON",
      flashOff: "TAP TO TURN ON",
      flashScreenBtn: "Screen Light Mode",
      magFreezeBtn: "Freeze Frame",
      magUnfreezeBtn: "Unfreeze",
      camTabGps: "GPS Map Camera",
      camTabColor: "Color Detector",
      camTabMotion: "Motion Cam",
      gpsCaptureBtn: "Capture GPS Photo",
      gpsWaitingTitle: "Waiting for GPS",
      gpsPermWhyTitle: "Location needed for GPS Stamp",
      gpsEnableBtn: "Enable GPS",
      gpsDeniedTitle: "Location Permission Denied",
      gpsOpenSettingsBtn: "Settings Guide",
      gpsNoteLabel: "Project Name / Custom Note",
      colorLiveCamBtn: "Live Camera",
      colorPickImgBtn: "Pick Image",
      colorSaveBtn: "Save Color",
      colorExtractBtn: "Extract Palette",
      motionArmBtn: "Arm Motion Cam",
      motionStopBtn: "Disarm Motion Cam",
      motionBatteryTitle: "Battery & Screen Awake Notice",
      gamesOfflineBadge: "100% Offline Games · High Scores Saved Locally",
      healthTabBmi: "BMI",
      healthTabBmr: "BMR & Calories",
      healthTabWater: "Water Tracker",
      healthNotMedicalTitle: "Not medical advice",
      healthNotMedicalDesc: "BMI, BMR/Calorie estimates, and hydration tracking are for general wellness and informational use only. Consult a qualified doctor for medical decisions.",
      desktopTopSearchHint: "Search 85+ tools, files & actions...",
      installAppLabel: "Install App",
      cmdSearchPlaceholder: "Search 85+ tools, categories, or commands...",
      cmdShortcutsTitle: "Keyboard Shortcuts Cheat-Sheet",
      dropOverlayTitle: "Drop files anywhere to open offline",
      dropOverlaySub: "PDF, Images (JPG/PNG/WebP), Word, Excel, CSV, or ZIP — routed automatically to the right tool.",
      printPageAction: "Print Current Page / Document",
      desktopToggleTheme: "Toggle Light / Dark Mode",
      removeAdsBtn: "Remove Ads (Placeholder)",
      manageCmpBtn: "Ad Consent (CMP)",
      removeAdsTitle: "Remove Ads with ONEORA PLUS",
      removeAdsShort: "Remove Ads",
      cmpBannerTitle: "Your privacy comes first in ONEORA",
      cmpAccept: "Accept Ads",
      cmpNonPersonalized: "Non-Personalized Only",
      cmpDecline: "Decline",
      adLabel: "Ad"
    },
    bn: {
      brandTagline: "একটি অ্যাপ। প্রতিদিনের সমাধান।",
      navHome: "হোম",
      navAllTools: "সব টুলস",
      navMyFiles: "আমার ফাইল",
      navRecent: "সাম্প্রতিক",
      navProfile: "প্রোফাইল",
      welcomeMorning: "শুভ সকাল",
      welcomeAfternoon: "শুভ দুপুর",
      welcomeEvening: "শুভ সন্ধ্যা",
      welcomeSubtitle: "আপনার সব ডকুমেন্ট, ছবি ও প্রতিদিনের টুলস — ১০০% ফ্রি এবং সম্পূর্ণ প্রাইভেট।",
      searchPlaceholder: "টুলস খুঁজুন বা AI-কে জিজ্ঞেস করুন",
      quickActionsTitle: "দ্রুত কাজ",
      qaScan: "স্ক্যান",
      qaCompress: "কম্প্রেস",
      qaMerge: "মার্জ",
      qaQr: "QR স্ক্যানার",
      popularTools: "জনপ্রিয় টুলস",
      recentTools: "সম্প্রতি ব্যবহৃত",
      favouriteTools: "পছন্দের টুলস",
      browseCategories: "বিভাগসমূহ দেখুন",
      catPdfStudio: "পিডিএফ স্টুডিও",
      catPdfSub: "কম্প্রেস, মার্জ, স্ক্যান, এডিট, ভেরিফাই ও আরও অনেক",
      catImageStudio: "ইমেজ স্টুডিও",
      catImageSub: "সঠিক KB সাইজ, পাসপোর্ট ফটো, ক্রপ, OCR",
      catOfficeStudio: "অফিস স্টুডিও",
      catOfficeSub: "এক্সেল মার্জ/ক্লিন, CSV ভিউয়ার, ZIP স্টুডিও",
      catDailyUtils: "দৈনন্দিন টুলস",
      catDailySub: "ক্যালকুলেটর, কনভার্টার, নোটস, খরচ, QR",
      catIndiaEss: "ইন্ডিয়া এসেনশিয়ালস",
      catIndiaSub: "সরকারি পোর্টাল, চেকলিস্ট, GST, ক্যালেন্ডার",
      catDocCenter: "পার্সোনাল ডকুমেন্ট সেন্টার",
      catDocSub: "ফোল্ডার, PIN ও AES-GCM এনক্রিপ্টেড লোকাল ভল্ট",
      recentDocsTitle: "সম্প্রতি তৈরি ডকুমেন্ট",
      recentDocsEmpty: "এখনো কোনো ডকুমেন্ট সেভ করা হয়নি। আপনি যেকোনো PDF বা ছবি সেভ করলে এখানে দেখা যাবে।",
      dailyRecsTitle: "প্রতিদিনের প্রয়োজনীয় পরামর্শ",
      rec1Title: "সরকারি ফর্ম বা PAN আবেদন করছেন?",
      rec1Sub: "ছবিকে ঠিক ২০KB–৫০KB করুন অথবা ৩৫×৪৫মিমি পাসপোর্ট ফটো শিট বানান।",
      rec2Title: "ই-আধার বা সার্টিফিকেট যাচাই করুন",
      rec2Sub: "অফলাইনেই PDF ডিজিটাল সিগনেচার ও ফাইলের সত্যতা যাচাই করুন।",
      rec3Title: "GST, EMI এবং বিদ্যুৎ বিল হিসাব করুন",
      rec3Sub: "দৈনন্দিন টুলস থেকে মুহূর্তেই GST, লোনের EMI ও বিদ্যুৎ বিল হিসাব করুন।",
      allToolsTitle: "সকল টুলস তালিকা",
      allToolsSub: "সব টুলস ১০০% ফ্রি, দ্রুতগতির এবং আপনার ডিভাইসেই নিরাপদে কাজ করে।",
      tabAll: "সব",
      tabPdf: "পিডিএফ",
      tabImage: "ইমেজ",
      tabOffice: "অফিস",
      tabDaily: "দৈনন্দিন",
      tabIndia: "ইন্ডিয়া",
      myFilesTitle: "পার্সোনাল ডকুমেন্ট সেন্টার",
      myFilesSub: "নিজের ডকুমেন্ট ফোল্ডারে সাজান, প্রিভিউ করুন এবং PIN ও এনক্রিপশন দিয়ে নিরাপদ রাখুন।",
      recentTabTitle: "সাম্প্রতিক কার্যক্রম",
      recentTabSub: "সম্প্রতি ব্যবহৃত টুলস এবং তৈরি ফাইলগুলোতে এক ট্যাপেই ফিরে যান।",
      profileTitle: "প্রোফাইল ও সেটিংস",
      profileSub: "ভাষা, থিম, ভল্ট সিকিউরিটি এবং লোকাল স্টোরেজ নিজের মতো সেট করুন।",
      langModalTitle: "আপনার ভাষা বেছে নিন",
      langModalSub: "ONEORA ব্যবহারের জন্য পছন্দের ভাষা নির্বাচন করুন। সেটিংস থেকে যেকোনো সময় বদলানো যাবে।",
      langContinue: "ONEORA শুরু করুন",
      appearanceTitle: "থিম ও ডিজাইন",
      themeLight: "লাইট",
      themeDark: "ডার্ক",
      themeSystem: "সিস্টেম",
      languageTitle: "ভাষা নির্বাচন",
      privacyGuaranteeTitle: "১০০% প্রাইভেট ও অফলাইন",
      privacyGuaranteeText: "আপনার কোনো ফাইল সার্ভারে আপলোড হয় না। কোনো সাবস্ক্রিপশন নেই, সম্পূর্ণ ফ্রি।",
      clearHistoryBtn: "সাম্প্রতিক ইতিহাস মুছুন",
      shareAppBtn: "ONEORA শেয়ার করুন",
      rateAppBtn: "রেটিং দিন",
      feedbackBtn: "মতামত পাঠান",
      helpBtn: "সাহায্য ও সাপোর্ট",
      privacyPolicyBtn: "প্রাইভেসি পলিসি",
      termsBtn: "শর্তাবলী",
      aboutBtn: "ONEORA সম্পর্কে",
      backHome: "ফিরে যান",
      offlineNotice: "অফলাইন মোড চালু আছে — সব PDF, ইমেজ, অফিস ও দৈনন্দিন টুলস স্বাভাবিকভাবেই কাজ করবে।",
      noSearchResults: 'কোনো টুল পাওয়া যায়নি। "compress pdf", "passport", "gst", বা "qr" লিখে খুঁজুন।',
      popularSearchesLabel: "জনপ্রিয়:",
      recentSearchesLabel: "সাম্প্রতিক:",
      scanNowBtn: "এখনই স্ক্যান",
      scanModeDocument: "ডকুমেন্ট",
      scanModeIdCard: "আইডি কার্ড",
      scanModeBook: "বই",
      scanModePhoto: "ফটো",
      scanFilterOriginal: "অরিজিনাল",
      scanFilterMagic: "ম্যাজিক কালার",
      scanFilterGray: "গ্রেস্কেল",
      scanFilterBw: "সাদা-কালো",
      scanOptionsTitle: "স্ক্যানার অপশন",
      scanFlash: "ফ্ল্যাশ",
      scanGallery: "গ্যালারি",
      scanDone: "সম্পন্ন",
      scanQualityLabel: "স্ক্যান কোয়ালিটি",
      scanPageSizeLabel: "PDF পেজ সাইজ",
      scanAutoCropLabel: "শুধু ডকুমেন্ট অটো-ক্রপ",
      catFilterAll: "সব",
      catFilterPopular: "জনপ্রিয়",
      catFilterPinned: "পিন করা",
      catFilterOffline: "অফলাইন",
      catFilterOnline: "ইন্টারনেট প্রয়োজন",
      badgeOffline: "অফলাইন",
      badgeOnline: "ইন্টারনেট প্রয়োজন",
      viewGrid: "গ্রিড ভিউ",
      viewList: "লিস্ট ভিউ",
      catSmartTools: "স্মার্ট টুলস",
      catGamesFun: "গেমস ও মজা",
      measureTabPhoto: "ফটো রুলার",
      measureTabHeight: "উচ্চতা ও দূরত্ব",
      measureTabRuler: "রুলার ও লেভেল",
      measureTabVolume: "আয়তন হিসাব",
      measureTabUnits: "একক রূপান্তর",
      measureNotArcoreTitle: "ক্যামেরা ও সেন্সর ভিত্তিক · ARCore নয়",
      measureNotArcoreDesc: "পরিমাপ রেফারেন্স অবজেক্ট ক্যালিব্রেশন এবং ফোনের টিল্ট/অ্যাক্সেলেরোমিটার সেন্সর ব্যবহার করে, ARCore নয়। সেরা ফলের জন্য সঠিকভাবে ক্যালিব্রেট করুন।",
      sensorTabCompass: "কম্পাস",
      sensorTabMetal: "মেটাল ডিটেক্টর",
      sensorTabSound: "সাউন্ড মিটার",
      sensorTabLight: "লাইট মিটার",
      sensorTabFlashlight: "ফ্ল্যাশলাইট",
      sensorTabMagnifier: "ম্যাগনিফায়ার",
      sensorTabMirror: "আয়না",
      sensorSaveShotBtn: "স্ক্রিনশট সেভ",
      sensorSavedTitle: "স্ক্রিনশট সেভ হয়েছে",
      sensorCompassTitle: "ম্যাগনেটিক কম্পাস",
      compassLockBtn: "দিক লক করুন",
      compassUnlockBtn: "আনলক করুন",
      compassTip: "টিপস: ফোন সমতলে রাখুন এবং চুম্বক বা ধাতু থেকে দূরে রাখুন। ক্যালিব্রেট করতে 8-আকারে ঘোরান।",
      sensorMetalTitle: "মেটাল ডিটেক্টর",
      metalStatusNormal: "স্বাভাবিক পৃথিবীর ক্ষেত্র (~২৫–৬৫ µT)",
      metalStatusNear: "উচ্চ চৌম্বক ক্ষেত্র",
      metalStatusDetected: "ধাতু / শক্তিশালী ক্ষেত্র পাওয়া গেছে",
      sensorSoundTitle: "সাউন্ড মিটার",
      soundApproxTitle: "আনুমানিক dB পরিমাপ",
      soundApproxDesc: "ফোনের মাইক্রোফোন ভেদে মান ভিন্ন হতে পারে। নিচের ক্যালিব্রেশন অফসেট ব্যবহার করুন। এটি সার্টিফায়েড SPL মিটার নয়।",
      soundStartBtn: "মাইক চালু করুন",
      soundStopBtn: "মাইক বন্ধ করুন",
      sensorLightTitle: "লাইট মিটার",
      lightUseCamBtn: "ক্যামেরা অনুমান",
      sensorFlashTitle: "ফ্ল্যাশলাইট",
      flashOn: "টর্চ চালু",
      flashOff: "চালু করতে ট্যাপ করুন",
      flashScreenBtn: "স্ক্রিন লাইট মোড",
      magFreezeBtn: "ফ্রেম ফ্রিজ",
      magUnfreezeBtn: "আনফ্রিজ",
      camTabGps: "GPS ম্যাপ ক্যামেরা",
      camTabColor: "কালার ডিটেক্টর",
      camTabMotion: "মোশন ক্যাম",
      gpsCaptureBtn: "GPS ছবি তুলুন",
      gpsWaitingTitle: "GPS-এর জন্য অপেক্ষা করা হচ্ছে",
      gpsPermWhyTitle: "GPS স্ট্যাম্পের জন্য লোকেশন প্রয়োজন",
      gpsEnableBtn: "GPS চালু করুন",
      gpsDeniedTitle: "লোকেশন অনুমতি বাতিল করা হয়েছে",
      gpsOpenSettingsBtn: "সেটিংস গাইড",
      gpsNoteLabel: "প্রজেক্টের নাম / নোট",
      colorLiveCamBtn: "লাইভ ক্যামেরা",
      colorPickImgBtn: "ছবি বেছে নিন",
      colorSaveBtn: "রঙ সেভ করুন",
      colorExtractBtn: "প্যালেট বের করুন",
      motionArmBtn: "মোশন ক্যাম চালু করুন",
      motionStopBtn: "মোশন ক্যাম বন্ধ করুন",
      motionBatteryTitle: "ব্যাটারি ও স্ক্রিন চালু রাখার সতর্কতা",
      gamesOfflineBadge: "১০০% অফলাইন গেমস · হাই স্কোর ডিভাইসে সেভ হয়",
      healthTabBmi: "BMI",
      healthTabBmr: "BMR ও ক্যালোরি",
      healthTabWater: "জল ট্র্যাকার",
      healthNotMedicalTitle: "চিকিৎসা পরামর্শ নয়",
      healthNotMedicalDesc: "BMI, BMR/ক্যালোরি এবং জল পানের হিসাব শুধুমাত্র সাধারণ তথ্য ও সুস্থতার জন্য। যেকোনো চিকিৎসা সিদ্ধান্তের আগে ডাক্তারের পরামর্শ নিন।",
      desktopTopSearchHint: "৮৫+ টুল, ফাইল ও অ্যাকশন খুঁজুন...",
      installAppLabel: "অ্যাপ ইনস্টল",
      cmdSearchPlaceholder: "৮৫+ টুল, ক্যাটাগরি বা কমান্ড খুঁজুন...",
      cmdShortcutsTitle: "কীবোর্ড শর্টকাট তালিকা",
      dropOverlayTitle: "অফলাইনে খুলতে ফাইল এখানে ড্রপ করুন",
      dropOverlaySub: "PDF, ছবি, Word, Excel, CSV বা ZIP — স্বয়ংক্রিয়ভাবে সঠিক টুলে খুলবে।",
      printPageAction: "বর্তমান পেজ / ডকুমেন্ট প্রিন্ট করুন",
      desktopToggleTheme: "লাইট / ডার্ক মোড বদলান",
      removeAdsBtn: "বিজ্ঞাপন সরান (ভবিষ্যৎ)",
      manageCmpBtn: "বিজ্ঞাপন সম্মতি (CMP)",
      removeAdsTitle: "ONEORA PLUS দিয়ে বিজ্ঞাপন সরান",
      removeAdsShort: "বিজ্ঞাপন সরান",
      cmpBannerTitle: "ONEORA-তে আপনার গোপনীয়তা সবার আগে",
      cmpAccept: "বিজ্ঞাপন গ্রহণ করুন",
      cmpNonPersonalized: "শুধু সাধারণ বিজ্ঞাপন",
      cmpDecline: "প্রত্যাখ্যান করুন",
      adLabel: "বিজ্ঞাপন"
    },
    hi: {
      brandTagline: "एक ऐप। हर दिन का समाधान।",
      navHome: "होम",
      navAllTools: "सभी टूल्स",
      navMyFiles: "मेरी फाइलें",
      navRecent: "हाल का",
      navProfile: "प्रोफ़ाइल",
      welcomeMorning: "सुप्रभात",
      welcomeAfternoon: "शुभ दोपहर",
      welcomeEvening: "शुभ संध्या",
      welcomeSubtitle: "आपके सभी डॉक्यूमेंट, इमेज और दैनिक टूल्स — 100% मुफ़्त और पूरी तरह सुरक्षित।",
      searchPlaceholder: "टूल्स खोजें या AI से पूछें",
      quickActionsTitle: "त्वरित कार्य",
      qaScan: "स्कैन",
      qaCompress: "कम्प्रेस",
      qaMerge: "मर्ज",
      qaQr: "QR स्कैनर",
      popularTools: "लोकप्रिय टूल्स",
      recentTools: "हाल ही में प्रयुक्त",
      favouriteTools: "पसंदीदा टूल्स",
      browseCategories: "श्रेणियां देखें",
      catPdfStudio: "पीडीएफ स्टूडियो",
      catPdfSub: "कम्प्रेस, मर्ज, स्कैन, एडिट, वेरिफाई व अन्य",
      catImageStudio: "इमेज स्टूडियो",
      catImageSub: "सटीक KB साइज़, पासपोर्ट फोटो, क्रॉप, OCR",
      catOfficeStudio: "ऑफिस स्टूडियो",
      catOfficeSub: "एक्सेल मर्ज/क्लीन, CSV व्यूअर, ZIP स्टूडियो",
      catDailyUtils: "दैनिक उपयोगिताएँ",
      catDailySub: "कैलकुलेटर, कन्वर्टर, नोट्स, खर्च, QR",
      catIndiaEss: "इंडिया एसेंशियल्स",
      catIndiaSub: "सरकारी पोर्टल, चेकलिस्ट, GST, कैलेंडर",
      catDocCenter: "पर्सनल डॉक्यूमेंट सेंटर",
      catDocSub: "फ़ोल्डर, PIN और AES-GCM एन्क्रिप्टेड वॉल्ट",
      recentDocsTitle: "हाल ही में प्रोसेस किए गए डॉक्यूमेंट",
      recentDocsEmpty: "अभी कोई डॉक्यूमेंट सेव नहीं हुआ है। आपके द्वारा सेव की गई PDF या फोटो यहाँ दिखाई देंगी।",
      dailyRecsTitle: "उपयोगी दैनिक सुझाव",
      rec1Title: "सरकारी फॉर्म या PAN भर रहे हैं?",
      rec1Sub: "फोटो को ठीक 20KB–50KB करें या 35×45mm पासपोर्ट फोटो शीट बनाएँ।",
      rec2Title: "ई-आधार या प्रमाणपत्र जाँचें",
      rec2Sub: "ऑफ़लाइन PDF डिजिटल सिग्नेचर और फाइल की प्रामाणिकता सत्यापित करें।",
      rec3Title: "GST, EMI और बिजली बिल निकालें",
      rec3Sub: "दैनिक उपयोगिताओं में तुरंत GST, लोन EMI और बिजली बिल की गणना करें।",
      allToolsTitle: "सभी टूल्स निर्देशिका",
      allToolsSub: "हर टूल 100% मुफ़्त है और आपकी फाइलों को अपलोड किए बिना सीधे डिवाइस पर काम करता है।",
      tabAll: "सभी",
      tabPdf: "पीडीएफ",
      tabImage: "इमेज",
      tabOffice: "ऑफिस",
      tabDaily: "दैनिक",
      tabIndia: "इंडिया",
      myFilesTitle: "पर्सनल डॉक्यूमेंट सेंटर",
      myFilesSub: "अपने डॉक्यूमेंट को फ़ोल्डर में व्यवस्थित करें, प्रीव्यू देखें और PIN से सुरक्षित रखें।",
      recentTabTitle: "हाल की गतिविधि",
      recentTabSub: "अपने हाल के टूल्स और सेव की गई फाइलों को एक टैप में दोबारा खोलें।",
      profileTitle: "प्रोफ़ाइल और सेटिंग्स",
      profileSub: "भाषा, थीम, वॉल्ट सुरक्षा और लोकल स्टोरेज प्राथमिकताएँ प्रबंधित करें।",
      langModalTitle: "अपनी भाषा चुनें",
      langModalSub: "ONEORA के लिए अपनी पसंदीदा भाषा चुनें। आप सेटिंग्स से कभी भी बदल सकते हैं।",
      langContinue: "ONEORA शुरू करें",
      appearanceTitle: "थीम और स्वरूप",
      themeLight: "लाइट",
      themeDark: "डार्क",
      themeSystem: "सिस्टम",
      languageTitle: "भाषा",
      privacyGuaranteeTitle: "100% प्राइवेट और ऑफ़लाइन",
      privacyGuaranteeText: "आपकी फाइलें कभी किसी सर्वर पर अपलोड नहीं होतीं। कोई सब्सक्रिप्शन नहीं, पूरी तरह मुफ़्त।",
      clearHistoryBtn: "हाल का इतिहास साफ़ करें",
      shareAppBtn: "ONEORA शेयर करें",
      rateAppBtn: "ऐप को रेट करें",
      feedbackBtn: "सुझाव भेजें",
      helpBtn: "सहायता और समर्थन",
      privacyPolicyBtn: "गोपनीयता नीति",
      termsBtn: "नियम और शर्तें",
      aboutBtn: "ONEORA के बारे में",
      backHome: "वापस",
      offlineNotice: "ऑफ़लाइन मोड सक्रिय है — सभी PDF, इमेज, ऑफिस और दैनिक टूल्स सामान्य रूप से काम कर रहे हैं।",
      noSearchResults: 'कोई टूल नहीं मिला। "compress pdf", "passport", "gst", या "qr" खोजें।',
      popularSearchesLabel: "लोकप्रिय:",
      recentSearchesLabel: "हाल की:",
      scanNowBtn: "अभी स्कैन करें",
      scanModeDocument: "डॉक्यूमेंट",
      scanModeIdCard: "आईडी कार्ड",
      scanModeBook: "किताब",
      scanModePhoto: "फ़ोटो",
      scanFilterOriginal: "ओरिजिनल",
      scanFilterMagic: "मैजिक कलर",
      scanFilterGray: "ग्रेस्केल",
      scanFilterBw: "ब्लैक एंड व्हाइट",
      scanOptionsTitle: "स्कैनर विकल्प",
      scanFlash: "फ़्लैश",
      scanGallery: "गैलरी",
      scanDone: "पूर्ण",
      scanQualityLabel: "स्कैन क्वालिटी",
      scanPageSizeLabel: "PDF पेज साइज़",
      scanAutoCropLabel: "केवल डॉक्यूमेंट ऑटो-क्रॉप",
      catFilterAll: "सभी",
      catFilterPopular: "लोकप्रिय",
      catFilterPinned: "पिन किए गए",
      catFilterOffline: "ऑफ़लाइन",
      catFilterOnline: "इंटरनेट आवश्यक",
      badgeOffline: "ऑफ़लाइन",
      badgeOnline: "इंटरनेट आवश्यक",
      viewGrid: "ग्रिड व्यू",
      viewList: "लिस्ट व्यू",
      catSmartTools: "स्मार्ट टूल्स",
      catGamesFun: "गेम्स और मज़ा",
      measureTabPhoto: "फ़ोटो रूलर",
      measureTabHeight: "ऊँचाई और दूरी",
      measureTabRuler: "रूलर और लेवल",
      measureTabVolume: "आयतन कैलकुलेटर",
      measureTabUnits: "यूनिट कन्वर्टर",
      measureNotArcoreTitle: "कैमरा व सेंसर आधारित · ARCore नहीं",
      measureNotArcoreDesc: "माप रेफरेंस ऑब्जेक्ट कैलिब्रेशन और फ़ोन के टिल्ट/एक्सेलेरोमीटर सेंसर का उपयोग करते हैं, ARCore का नहीं। सटीक परिणाम के लिए सही से कैलिब्रेट करें।",
      sensorTabCompass: "कम्पास",
      sensorTabMetal: "मेटल डिटेक्टर",
      sensorTabSound: "साउंड मीटर",
      sensorTabLight: "लाइट मीटर",
      sensorTabFlashlight: "फ़्लैशलाइट",
      sensorTabMagnifier: "मैग्निफ़ायर",
      sensorTabMirror: "मिरर",
      sensorSaveShotBtn: "स्क्रीनशॉट सेव",
      sensorSavedTitle: "स्क्रीनशॉट सेव हुआ",
      sensorCompassTitle: "मैग्नेटिक कम्पास",
      compassLockBtn: "दिशा लॉक करें",
      compassUnlockBtn: "अनलॉक करें",
      compassTip: "टिप: फ़ोन को समतल रखें और चुंबक या धातु से दूर रखें। कैलिब्रेट करने के लिए 8 के आकार में घुमाएँ।",
      sensorMetalTitle: "मेटल डिटेक्टर",
      metalStatusNormal: "सामान्य चुंबकीय क्षेत्र (~25–65 µT)",
      metalStatusNear: "उच्च चुंबकीय क्षेत्र",
      metalStatusDetected: "धातु / मजबूत क्षेत्र मिला",
      sensorSoundTitle: "साउंड मीटर",
      soundApproxTitle: "अनुमानित dB माप",
      soundApproxDesc: "स्मार्टफ़ोन माइक्रोफ़ोन मॉडल के अनुसार भिन्न होते हैं। कैलिब्रेशन ऑफ़सेट का उपयोग करें। यह प्रमाणित SPL मीटर नहीं है।",
      soundStartBtn: "माइक शुरू करें",
      soundStopBtn: "माइक बंद करें",
      sensorLightTitle: "लाइट मीटर",
      lightUseCamBtn: "कैमरा अनुमान",
      sensorFlashTitle: "फ़्लैशलाइट",
      flashOn: "टॉर्च चालू",
      flashOff: "चालू करने के लिए टैप करें",
      flashScreenBtn: "स्क्रीन लाइट मोड",
      magFreezeBtn: "फ़्रेम फ़्रीज़",
      magUnfreezeBtn: "अनफ़्रीज़",
      camTabGps: "GPS मैप कैमरा",
      camTabColor: "कलर डिटेक्टर",
      camTabMotion: "मोशन कैम",
      gpsCaptureBtn: "GPS फ़ोटो लें",
      gpsWaitingTitle: "GPS की प्रतीक्षा है",
      gpsPermWhyTitle: "GPS स्टैम्प के लिए लोकेशन आवश्यक है",
      gpsEnableBtn: "GPS चालू करें",
      gpsDeniedTitle: "लोकेशन अनुमति अस्वीकृत",
      gpsOpenSettingsBtn: "सेटिंग्स गाइड",
      gpsNoteLabel: "प्रोजेक्ट नाम / कस्टम नोट",
      colorLiveCamBtn: "लाइव कैमरा",
      colorPickImgBtn: "इमेज चुनें",
      colorSaveBtn: "रंग सेव करें",
      colorExtractBtn: "पैलेट निकालें",
      motionArmBtn: "मोशन कैम सक्रिय करें",
      motionStopBtn: "मोशन कैम बंद करें",
      motionBatteryTitle: "बैटरी व स्क्रीन ऑन सूचना",
      gamesOfflineBadge: "100% ऑफ़लाइन गेम्स · हाई स्कोर लोकल सेव होते हैं",
      healthTabBmi: "BMI",
      healthTabBmr: "BMR व कैलोरी",
      healthTabWater: "वॉटर ट्रैकर",
      healthNotMedicalTitle: "चिकित्सा सलाह नहीं है",
      healthNotMedicalDesc: "BMI, BMR/कैलोरी और पानी ट्रैकिंग केवल सामान्य जानकारी के लिए हैं। किसी भी चिकित्सीय निर्णय के लिए डॉक्टर से परामर्श लें।",
      desktopTopSearchHint: "85+ टूल, फ़ाइलें और एक्शन खोजें...",
      installAppLabel: "ऐप इंस्टॉल करें",
      cmdSearchPlaceholder: "85+ टूल, श्रेणी या कमांड खोजें...",
      cmdShortcutsTitle: "कीबोर्ड शॉर्टकट सूची",
      dropOverlayTitle: "ऑफ़लाइन खोलने के लिए फ़ाइलें यहाँ छोड़ें",
      dropOverlaySub: "PDF, इमेज, Word, Excel, CSV या ZIP — अपने आप सही टूल में खुलेंगी।",
      printPageAction: "वर्तमान पेज / दस्तावेज़ प्रिंट करें",
      desktopToggleTheme: "लाइट / डार्क मोड बदलें",
      removeAdsBtn: "विज्ञापन हटाएँ (भविष्य)",
      manageCmpBtn: "विज्ञापन सहमति (CMP)",
      removeAdsTitle: "ONEORA PLUS से विज्ञापन हटाएँ",
      removeAdsShort: "विज्ञापन हटाएँ",
      cmpBannerTitle: "ONEORA में आपकी निजता सबसे पहले है",
      cmpAccept: "विज्ञापन स्वीकार करें",
      cmpNonPersonalized: "केवल सामान्य विज्ञापन",
      cmpDecline: "अस्वीकार करें",
      adLabel: "विज्ञापन"
    }
  };
  function getLang() {
    try {
      const saved = localStorage.getItem(LANG_KEY);
      if (saved && DICT[saved]) return saved;
    } catch (e) {
    }
    return "en";
  }
  function hasExplicitLang() {
    try {
      return Boolean(localStorage.getItem(LANG_KEY));
    } catch (e) {
      return true;
    }
  }
  function getLocale(lang = getLang()) {
    if (lang === "bn") return "bn-IN";
    if (lang === "hi") return "hi-IN";
    return "en-IN";
  }
  function t(key, fallback = "") {
    const lang = getLang();
    if (key === "searchPlaceholder") {
      const aiOn = Boolean(global.OneoraConfig && typeof global.OneoraConfig.isAiEnabled === "function"
        ? global.OneoraConfig.isAiEnabled()
        : (global.FEATURES && global.FEATURES.ai === true));
      if (!aiOn) {
        if (lang === "bn") return "টুলস, পিডিএফ ও ক্যালকুলেটর খুঁজুন…";
        if (lang === "hi") return "टूल्स, पीडीएफ और कैलकुलेटर खोजें…";
        return "Search tools, PDFs, calculators…";
      }
    }
    return DICT[lang] && DICT[lang][key] || DICT.en[key] || fallback || key;
  }
  function applyTranslations(lang = getLang()) {
    document.documentElement.lang = lang;
    if (lang === "bn") {
      document.body.style.fontFamily = '"Noto Sans Bengali", "Plus Jakarta Sans", system-ui, sans-serif';
    } else if (lang === "hi") {
      document.body.style.fontFamily = '"Noto Sans Devanagari", "Plus Jakarta Sans", system-ui, sans-serif';
    } else {
      document.body.style.fontFamily = '"Plus Jakarta Sans", "Noto Sans Bengali", "Noto Sans Devanagari", system-ui, sans-serif';
    }
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const k = el.getAttribute("data-i18n");
      if (k) el.textContent = t(k, el.textContent);
    });
    document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
      const k = el.getAttribute("data-i18n-placeholder");
      if (k) el.setAttribute("placeholder", t(k, el.getAttribute("placeholder") || ""));
    });
    const greetEl = document.getElementById("homeGreetingText");
    if (greetEl) {
      const hr = (/* @__PURE__ */ new Date()).getHours();
      const greetKey = hr < 12 ? "welcomeMorning" : hr < 17 ? "welcomeAfternoon" : "welcomeEvening";
      let userName = "";
      try {
        const prof = JSON.parse(localStorage.getItem("oneora_profile_v2") || localStorage.getItem("pdfBondhuProfile_v2") || "{}");
        userName = (prof.name || "").trim();
      } catch (e) {
      }
      greetEl.textContent = userName ? `${t(greetKey)}, ${userName}` : t(greetKey);
    }
    document.querySelectorAll("[data-set-lang]").forEach((btn) => {
      const isAct = btn.getAttribute("data-set-lang") === lang;
      btn.setAttribute("aria-pressed", isAct ? "true" : "false");
      btn.classList.toggle("bg-[#293B80]", isAct);
      btn.classList.toggle("text-white", isAct);
      btn.classList.toggle("border-[#293B80]", isAct);
      btn.classList.toggle("bg-white", !isAct);
      btn.classList.toggle("dark:bg-[#1C2438]", !isAct);
      btn.classList.toggle("text-slate-700", !isAct);
      btn.classList.toggle("dark:text-slate-200", !isAct);
    });
    const detail = { lang, locale: getLocale(lang) };
    document.dispatchEvent(new CustomEvent("oneora:langchange", { detail }));
    document.dispatchEvent(new CustomEvent("pdfbondhu:langchange", { detail }));
  }
  function setLang(lang) {
    if (!DICT[lang]) return;
    try {
      localStorage.setItem(LANG_KEY, lang);
    } catch (e) {
    }
    applyTranslations(lang);
  }
  function formatNumber(val, opts = {}) {
    try {
      return new Intl.NumberFormat(getLocale(), opts).format(val);
    } catch (e) {
      return String(val);
    }
  }
  function formatDate(dateObj, opts = { day: "2-digit", month: "short", year: "numeric" }) {
    try {
      return new Intl.DateTimeFormat(getLocale(), opts).format(dateObj instanceof Date ? dateObj : new Date(dateObj));
    } catch (e) {
      return String(dateObj);
    }
  }
  function initLanguageSystem() {
    applyTranslations(getLang());
    document.querySelectorAll("[data-set-lang]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const chosen = btn.getAttribute("data-set-lang");
        setLang(chosen);
      });
    });
    const modal = document.getElementById("firstLaunchLangModal");
    const confirmBtn = document.getElementById("firstLaunchLangContinueBtn");
    if (modal && !hasExplicitLang()) {
      modal.classList.remove("hidden");
      modal.classList.add("flex");
      let selectedOnModal = "en";
      modal.querySelectorAll("[data-modal-lang]").forEach((btn) => {
        btn.addEventListener("click", () => {
          selectedOnModal = btn.getAttribute("data-modal-lang") || "en";
          setLang(selectedOnModal);
          modal.querySelectorAll("[data-modal-lang]").forEach((b) => {
            const active = b.getAttribute("data-modal-lang") === selectedOnModal;
            b.classList.toggle("border-[#293B80]", active);
            b.classList.toggle("bg-[#293B80]/10", active);
            b.classList.toggle("dark:bg-[#7666D8]/20", active);
          });
        });
      });
      if (confirmBtn) {
        confirmBtn.addEventListener("click", () => {
          setLang(selectedOnModal);
          modal.classList.add("hidden");
          modal.classList.remove("flex");
        });
      }
    }
  }
  const OneoraI18n = {
    t,
    getLang,
    setLang,
    getLocale,
    formatNumber,
    formatDate,
    applyTranslations,
    initLanguageSystem
  };
  global.OneoraI18n = OneoraI18n;
  // Backward-compatible alias
  global.PDFBondhuI18n = OneoraI18n;
  document.addEventListener("DOMContentLoaded", initLanguageSystem);
})(window);
