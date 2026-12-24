/* ONEORA — GPS Map Camera Pro Engine (Stage 4)
 * Offline Open Location Code (Plus Code), per-project stamp template presets,
 * 18 field toggles, Post-Capture quick sheet, Collections & A4 PDF Report export.
 * All UI text localized in EN, BN, and HI. Zero unconfigured map tile keys.
 */
(function (global) {
  "use strict";

  var STORE_KEY = "oneora_gps_pro_v1";
  var DB_NAME = "oneora_gps_collections_v1";
  var DB_STORE = "photos";
  var DEFAULT_PROJECT = "Default Project";
  var WEATHER_CACHE = { key: "", ts: 0, data: null };
  var TILE_CACHE = new Map();
  var memCollections = [];

  /* -------------------- Localized UI Copy (EN / BN / HI) -------------------- */
  var I18N = {
    en: {
      customizeBtn: "Customize Stamp",
      collectionsBtn: "Collections",
      customizeTitle: "Customize Stamp",
      livePreview: "Live Preview",
      projectLabel: "Project / Trip",
      newProjectPlaceholder: "New project name...",
      addProjectBtn: "Switch / Add",
      templateLabel: "Template",
      tplClassic: "Classic Card",
      tplCompact: "Compact Strip",
      tplReport: "Full Report",
      tplMinimal: "Minimal",
      themeLabel: "Colour Theme",
      themeDark: "Dark Glass",
      themeLight: "Warm Light",
      themeIndigo: "Indigo",
      themeSlate: "Slate",
      positionLabel: "Position",
      posBottom: "Bottom",
      posTop: "Top",
      posBottomLeft: "Bottom Left",
      posBottomRight: "Bottom Right",
      sizeLabel: "Text Size",
      sizeSmall: "Small",
      sizeMedium: "Medium",
      sizeLarge: "Large",
      coordFmtLabel: "Coordinates",
      coordDec: "Decimal",
      coordDms: "DMS",
      coordBoth: "Both",
      fieldsLabel: "Stamp Fields",
      fVillage: "Village / Locality",
      fShortAddr: "Short Address",
      fFullAddr: "Full Address",
      fCoords: "Lat / Lon",
      fPlusCode: "Plus Code (Offline)",
      fDateTime: "Date & Time",
      fTz: "Time Zone",
      fNumber: "Photo Number (#)",
      fLogo: "ONEORA Logo",
      fNote: "Note / Hashtag",
      fPerson: "Person / Inspector",
      fProject: "Project Name",
      fAltitude: "Altitude",
      fAccuracy: "Accuracy",
      fCompass: "Compass Heading",
      fMagField: "Magnetic Field",
      fPressure: "Air Pressure",
      fWeather: "Weather (Online)",
      customLogoBtn: "Custom Logo (Plus)",
      customLogoHint: "ONEORA tag stays on by default. Custom logo upload is part of ONEORA Plus.",
      savePresetBtn: "Save for Project",
      presetSaved: "Stamp preset saved for project.",
      postTitle: "Photo Details",
      postSub: "Add optional details stamped onto the full-resolution photo.",
      postNoteLabel: "Note / Hashtag",
      postNotePh: "e.g. Culvert check #ward4",
      postPersonLabel: "Person / Inspector",
      postPersonPh: "Your name or inspector ID",
      postProjectLabel: "Project / Trip",
      postSameNote: "Keep same note for next photos",
      postApplyBtn: "Apply & Save",
      postSkipBtn: "Keep Current",
      colTitle: "GPS Collections",
      colEmpty: "No saved GPS photos yet. Capture a photo to start a project collection.",
      colPhotos: "{n} photos",
      colPhotoOne: "1 photo",
      colShareAll: "Share All",
      colExportPdf: "PDF Report",
      colDelete: "Delete",
      colPdfReady: "PDF report exported.",
      colPdfFail: "Could not export PDF report.",
      colDeleted: "Photo removed from collection.",
      colShareDone: "Shared collection.",
      colShareUnavailable: "Multi-file share unavailable — export PDF report instead.",
      locCardOffline: "Location Card",
      locCardNoFix: "GPS Pending",
      plusCodeLabel: "Plus Code",
      photoNumLabel: "Photo",
      inspectorLabel: "Inspector",
      projectShort: "Project",
      tzShort: "TZ",
      magShort: "Mag",
      pressShort: "Press",
      weatherShort: "Weather",
      close: "Close",
      done: "Done",
      reportHeading: "ONEORA GPS Field Report"
    },
    bn: {
      customizeBtn: "স্ট্যাম্প সাজান",
      collectionsBtn: "কালেকশন",
      customizeTitle: "স্ট্যাম্প কাস্টমাইজ করুন",
      livePreview: "লাইভ প্রিভিউ",
      projectLabel: "প্রজেক্ট / ভ্রমণ",
      newProjectPlaceholder: "নতুন প্রজেক্টের নাম...",
      addProjectBtn: "বদলান / যোগ",
      templateLabel: "টেমপ্লেট",
      tplClassic: "ক্লাসিক কার্ড",
      tplCompact: "কমপ্যাক্ট স্ট্রিপ",
      tplReport: "ফুল রিপোর্ট",
      tplMinimal: "মিনিমাল",
      themeLabel: "রঙের থিম",
      themeDark: "ডার্ক গ্লাস",
      themeLight: "লাইট কার্ড",
      themeIndigo: "ইন্ডিগো",
      themeSlate: "স্লেট",
      positionLabel: "অবস্থান",
      posBottom: "নিচে",
      posTop: "উপরে",
      posBottomLeft: "নিচে বামে",
      posBottomRight: "নিচে ডানে",
      sizeLabel: "লেখার সাইজ",
      sizeSmall: "ছোট",
      sizeMedium: "মাঝারি",
      sizeLarge: "বড়",
      coordFmtLabel: "কোঅর্ডিনেট",
      coordDec: "দশমিক",
      coordDms: "DMS",
      coordBoth: "দুটিই",
      fieldsLabel: "স্ট্যাম্পের তথ্য",
      fVillage: "গ্রাম / এলাকা",
      fShortAddr: "সংক্ষিপ্ত ঠিকানা",
      fFullAddr: "পূর্ণ ঠিকানা",
      fCoords: "অক্ষাংশ / দ্রাঘিমাংশ",
      fPlusCode: "প্লাস কোড (অফলাইন)",
      fDateTime: "তারিখ ও সময়",
      fTz: "টাইম জোন",
      fNumber: "ছবি নম্বর (#)",
      fLogo: "ONEORA লোগো",
      fNote: "নোট / হ্যাশট্যাগ",
      fPerson: "ব্যক্তি / পরিদর্শক",
      fProject: "প্রজেক্টের নাম",
      fAltitude: "উচ্চতা",
      fAccuracy: "নির্ভুলতা",
      fCompass: "কম্পাস দিক",
      fMagField: "চৌম্বক ক্ষেত্র",
      fPressure: "বায়ুচাপ",
      fWeather: "আবহাওয়া (অনলাইন)",
      customLogoBtn: "নিজস্ব লোগো (Plus)",
      customLogoHint: "ডিফল্টভাবে ONEORA ট্যাগ থাকে। নিজস্ব লোগো আপলোড ONEORA Plus-এর অংশ।",
      savePresetBtn: "প্রজেক্টে সেভ করুন",
      presetSaved: "প্রজেক্টের স্ট্যাম্প সেটিংস সেভ হয়েছে।",
      postTitle: "ছবির বিবরণ",
      postSub: "হাই-রেজোলিউশন ছবির স্ট্যাম্পে ঐচ্ছিক তথ্য যোগ করুন।",
      postNoteLabel: "নোট / হ্যাশট্যাগ",
      postNotePh: "যেমন: ব্রিজ পরিদর্শন #ওয়ার্ড৪",
      postPersonLabel: "ব্যক্তি / পরিদর্শক",
      postPersonPh: "আপনার নাম বা আইডি",
      postProjectLabel: "প্রজেক্ট / ভ্রমণ",
      postSameNote: "পরের ছবিতেও একই নোট রাখুন",
      postApplyBtn: "প্রয়োগ ও সেভ",
      postSkipBtn: "এখন থাক",
      colTitle: "GPS কালেকশন",
      colEmpty: "এখনও কোনো GPS ছবি সেভ হয়নি। ছবি তুললেই প্রজেক্ট কালেকশন তৈরি হবে।",
      colPhotos: "{n}টি ছবি",
      colPhotoOne: "১টি ছবি",
      colShareAll: "সব শেয়ার",
      colExportPdf: "PDF রিপোর্ট",
      colDelete: "মুছুন",
      colPdfReady: "PDF রিপোর্ট তৈরি হয়েছে।",
      colPdfFail: "PDF রিপোর্ট তৈরি করা যায়নি।",
      colDeleted: "ছবি কালেকশন থেকে সরানো হয়েছে।",
      colShareDone: "কালেকশন শেয়ার হয়েছে।",
      colShareUnavailable: "একসাথে শেয়ার সাপোর্ট নেই — PDF রিপোর্ট ব্যবহার করুন।",
      locCardOffline: "লোকেশন কার্ড",
      locCardNoFix: "GPS অপেক্ষায়",
      plusCodeLabel: "প্লাস কোড",
      photoNumLabel: "ছবি",
      inspectorLabel: "পরিদর্শক",
      projectShort: "প্রজেক্ট",
      tzShort: "TZ",
      magShort: "ম্যাগ",
      pressShort: "চাপ",
      weatherShort: "আবহাওয়া",
      close: "বন্ধ",
      done: "সম্পন্ন",
      reportHeading: "ONEORA GPS ফিল্ড রিপোর্ট"
    },
    hi: {
      customizeBtn: "स्टैम्प सजाएँ",
      collectionsBtn: "कलेक्शन",
      customizeTitle: "स्टैम्प कस्टमाइज़ करें",
      livePreview: "लाइव प्रीव्यू",
      projectLabel: "प्रोजेक्ट / यात्रा",
      newProjectPlaceholder: "नया प्रोजेक्ट नाम...",
      addProjectBtn: "बदलें / जोड़ें",
      templateLabel: "टेम्पलेट",
      tplClassic: "क्लासिक कार्ड",
      tplCompact: "कॉम्पैक्ट स्ट्रिप",
      tplReport: "फ़ुल रिपोर्ट",
      tplMinimal: "मिनिमल",
      themeLabel: "रंग थीम",
      themeDark: "डार्क ग्लास",
      themeLight: "लाइट कार्ड",
      themeIndigo: "इंडिगो",
      themeSlate: "स्लेट",
      positionLabel: "स्थिति",
      posBottom: "नीचे",
      posTop: "ऊपर",
      posBottomLeft: "नीचे बाएँ",
      posBottomRight: "नीचे दाएँ",
      sizeLabel: "टेक्स्ट साइज़",
      sizeSmall: "छोटा",
      sizeMedium: "मध्यम",
      sizeLarge: "बड़ा",
      coordFmtLabel: "निर्देशांक",
      coordDec: "दशमलव",
      coordDms: "DMS",
      coordBoth: "दोनों",
      fieldsLabel: "स्टैम्प फ़ील्ड",
      fVillage: "गाँव / क्षेत्र",
      fShortAddr: "संक्षिप्त पता",
      fFullAddr: "पूरा पता",
      fCoords: "अक्षांश / देशांतर",
      fPlusCode: "प्लस कोड (ऑफ़लाइन)",
      fDateTime: "दिनांक व समय",
      fTz: "टाइम ज़ोन",
      fNumber: "फ़ोटो नंबर (#)",
      fLogo: "ONEORA लोगो",
      fNote: "नोट / हैशटैग",
      fPerson: "व्यक्ति / निरीक्षक",
      fProject: "प्रोजेक्ट नाम",
      fAltitude: "ऊँचाई",
      fAccuracy: "सटीकता",
      fCompass: "कंपास दिशा",
      fMagField: "चुंबकीय क्षेत्र",
      fPressure: "वायु दाब",
      fWeather: "मौसम (ऑनलाइन)",
      customLogoBtn: "कस्टम लोगो (Plus)",
      customLogoHint: "डिफ़ॉल्ट रूप से ONEORA टैग चालू रहता है। कस्टम लोगो ONEORA Plus में है।",
      savePresetBtn: "प्रोजेक्ट में सहेजें",
      presetSaved: "प्रोजेक्ट की स्टैम्प सेटिंग सहेजी गई।",
      postTitle: "फ़ोटो विवरण",
      postSub: "हाई-रेज़ोल्यूशन फ़ोटो स्टैम्प पर वैकल्पिक जानकारी जोड़ें।",
      postNoteLabel: "नोट / हैशटैग",
      postNotePh: "जैसे: पुल निरीक्षण #वार्ड4",
      postPersonLabel: "व्यक्ति / निरीक्षक",
      postPersonPh: "आपका नाम या आईडी",
      postProjectLabel: "प्रोजेक्ट / यात्रा",
      postSameNote: "अगली फ़ोटो के लिए यही नोट रखें",
      postApplyBtn: "लागू व सहेजें",
      postSkipBtn: "अभी रखें",
      colTitle: "GPS कलेक्शन",
      colEmpty: "अभी कोई GPS फ़ोटो सहेजी नहीं गई है। फ़ोटो खींचकर कलेक्शन शुरू करें।",
      colPhotos: "{n} फ़ोटो",
      colPhotoOne: "1 फ़ोटो",
      colShareAll: "सभी शेयर",
      colExportPdf: "PDF रिपोर्ट",
      colDelete: "हटाएँ",
      colPdfReady: "PDF रिपोर्ट तैयार हो गई।",
      colPdfFail: "PDF रिपोर्ट निर्यात नहीं हो सकी।",
      colDeleted: "फ़ोटो कलेक्शन से हटाई गई।",
      colShareDone: "कलेक्शन शेयर हुआ।",
      colShareUnavailable: "मल्टी-फ़ाइल शेयर उपलब्ध नहीं — PDF रिपोर्ट निर्यात करें।",
      locCardOffline: "लोकेशन कार्ड",
      locCardNoFix: "GPS प्रतीक्षा में",
      plusCodeLabel: "प्लस कोड",
      photoNumLabel: "फ़ोटो",
      inspectorLabel: "निरीक्षक",
      projectShort: "प्रोजेक्ट",
      tzShort: "TZ",
      magShort: "मैग",
      pressShort: "दाब",
      weatherShort: "मौसम",
      close: "बंद करें",
      done: "पूर्ण",
      reportHeading: "ONEORA GPS फ़ील्ड रिपोर्ट"
    }
  };

  function getLang() {
    try {
      if (global.OneoraI18n && typeof global.OneoraI18n.getLang === "function") {
        var l = String(global.OneoraI18n.getLang() || "en").toLowerCase();
        if (l === "bn" || l === "hi") return l;
      }
    } catch (e) {}
    return "en";
  }

  function t(key) {
    var lang = getLang();
    var p = I18N[lang] || I18N.en;
    return p[key] != null ? p[key] : (I18N.en[key] || key);
  }

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function toast(title, msg, type) {
    try {
      if (global.utils && typeof global.utils.showToast === "function") {
        global.utils.showToast(title, msg, type || "info");
      }
    } catch (e) {}
  }

  function haptic(ms) {
    try {
      if (global.haptics && typeof global.haptics.light === "function") global.haptics.light();
      else if (global.navigator && typeof global.navigator.vibrate === "function") global.navigator.vibrate(ms || 8);
    } catch (e) {}
  }

  /* -------------------- Offline Open Location Code (Plus Code) -------------------- */
  var OLC_ALPHABET = "23456789CFGHJMPQRVWX";
  var OLC_PAIR_RES = [20.0, 1.0, 0.05, 0.0025, 0.000125];

  function encodePlusCode(lat, lon, codeLen) {
    var nLat = Number(lat);
    var nLon = Number(lon);
    if (!isFinite(nLat) || !isFinite(nLon)) return "";
    var len = codeLen || 10;
    if (len < 2) len = 2;
    if (len > 15) len = 15;
    nLat = Math.max(-90, Math.min(90, nLat));
    if (nLat === 90) nLat = 90 - OLC_PAIR_RES[Math.min(4, Math.floor(len / 2) - 1)] * 0.5;
    while (nLon < -180) nLon += 360;
    while (nLon >= 180) nLon -= 360;

    var adjLat = nLat + 90;
    var adjLon = nLon + 180;
    var code = "";
    var digit = 0;

    // Pair section (first 10 digits)
    var latPlace = 20;
    var lonPlace = 20;
    for (var i = 0; i < 5 && code.length < len; i++) {
      digit = Math.floor(adjLat / latPlace);
      if (digit >= 20) digit = 19;
      adjLat -= digit * latPlace;
      code += OLC_ALPHABET.charAt(digit);

      digit = Math.floor(adjLon / lonPlace);
      if (digit >= 20) digit = 19;
      adjLon -= digit * lonPlace;
      code += OLC_ALPHABET.charAt(digit);

      latPlace /= 20;
      lonPlace /= 20;
      if (code.length === 8) code += "+";
    }
    return code;
  }

  /* -------------------- Byte Size & Resolution Formatter -------------------- */
  function dataUrlByteSize(dataUrl) {
    if (!dataUrl || typeof dataUrl !== "string") return 0;
    var idx = dataUrl.indexOf(",");
    if (idx < 0) return 0;
    var b64 = dataUrl.slice(idx + 1);
    var pad = b64.endsWith("==") ? 2 : (b64.endsWith("=") ? 1 : 0);
    return Math.max(0, Math.floor((b64.length * 3) / 4) - pad);
  }

  function formatBytes(bytes) {
    var b = Number(bytes) || 0;
    if (b >= 1024 * 1024) return (b / (1024 * 1024)).toFixed(1) + " MB";
    if (b >= 1024) return Math.round(b / 1024) + " KB";
    return b + " B";
  }

  function formatResolutionAndSize(w, h, bytes) {
    var dim = Math.round(w || 0) + " × " + Math.round(h || 0);
    return bytes > 0 ? (dim + ", " + formatBytes(bytes)) : dim;
  }

  /* -------------------- High-Res Canvas Helper (OffscreenCanvas + Fallback) -------------------- */
  function createWorkCanvas(w, h) {
    if (typeof OffscreenCanvas === "function") {
      try {
        var oc = new OffscreenCanvas(w, h);
        var octx = oc.getContext("2d");
        if (octx) return { canvas: oc, ctx: octx, isOffscreen: true };
      } catch (e) {}
    }
    var c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return { canvas: c, ctx: c.getContext("2d"), isOffscreen: false };
  }

  function canvasToJpegDataUrl(work, quality) {
    var q = quality != null ? quality : 0.92;
    if (!work.isOffscreen) {
      return Promise.resolve(work.canvas.toDataURL("image/jpeg", q));
    }
    return work.canvas.convertToBlob({ type: "image/jpeg", quality: q }).then(function (blob) {
      return new Promise(function (resolve, reject) {
        var r = new FileReader();
        r.onload = function () { resolve(String(r.result || "")); };
        r.onerror = function () { reject(new Error("Blob read failed")); };
        r.readAsDataURL(blob);
      });
    });
  }

  /* -------------------- Configured Map Tile Provider (NO API-KEY-REQUIRED TILES!) -------------------- */
  function getConfiguredTileTemplate() {
    try {
      if (global.MAP_TILE_URL && String(global.MAP_TILE_URL).trim()) {
        return String(global.MAP_TILE_URL).trim();
      }
      if (global.OneoraConfig && typeof global.OneoraConfig.getMapTileUrl === "function") {
        var u = global.OneoraConfig.getMapTileUrl();
        if (u && String(u).trim()) return String(u).trim();
      }
    } catch (e) {}
    return "";
  }

  function getTileUrl(tile) {
    if (!tile || !navigator.onLine) return "";
    var tpl = getConfiguredTileTemplate();
    if (!tpl) return "";
    return tpl
      .replace("{z}", String(tile.z))
      .replace("{x}", String(tile.x))
      .replace("{y}", String(tile.y));
  }

  function getCachedTile(url) {
    return TILE_CACHE.get(url) || null;
  }

  function cacheTile(url, img) {
    if (!url || !img) return;
    if (TILE_CACHE.size >= 20) {
      var firstKey = TILE_CACHE.keys().next().value;
      if (firstKey) TILE_CACHE.delete(firstKey);
    }
    TILE_CACHE.set(url, img);
  }

  /* -------------------- Per-Project Persistent Settings -------------------- */
  function defaultPreset() {
    return {
      template: "classic", // classic | compact | report | minimal
      theme: "dark",       // dark | light | indigo | slate
      position: "bottom",  // bottom | top | bottom-left | bottom-right
      stampSize: "medium", // small | medium | large
      coordFormat: "dec",  // dec | dms | both
      showVillage: true,
      showShortAddr: true,
      showFullAddr: false,
      showCoords: true,
      showPlusCode: true,
      showDateTime: true,
      showTz: true,
      showNumbering: true,
      showLogo: true,
      showNote: true,
      showPerson: true,
      showProject: true,
      showAltitude: true,
      showAccuracy: true,
      showCompass: true,
      showMagField: true,
      showPressure: true,
      showWeather: false,
      person: "",
      note: "",
      keepSameNote: true,
      nextNumber: 1,
      customLogoDataUrl: ""
    };
  }

  function loadStore() {
    try {
      var raw = global.localStorage.getItem(STORE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          if (!parsed.activeProject) parsed.activeProject = DEFAULT_PROJECT;
          if (!parsed.projects || typeof parsed.projects !== "object") parsed.projects = {};
          if (!parsed.projects[parsed.activeProject]) {
            parsed.projects[parsed.activeProject] = defaultPreset();
          }
          return parsed;
        }
      }
    } catch (e) {}
    var fresh = { activeProject: DEFAULT_PROJECT, projects: {} };
    fresh.projects[DEFAULT_PROJECT] = defaultPreset();
    return fresh;
  }

  function saveStore(store) {
    try { global.localStorage.setItem(STORE_KEY, JSON.stringify(store)); } catch (e) {}
  }

  function getActiveProjectName() {
    return loadStore().activeProject || DEFAULT_PROJECT;
  }

  function getProjectNames() {
    var s = loadStore();
    return Object.keys(s.projects || { "Default Project": 1 });
  }

  function getPreset(projectName) {
    var s = loadStore();
    var p = projectName || s.activeProject || DEFAULT_PROJECT;
    return Object.assign(defaultPreset(), s.projects[p] || {});
  }

  function updatePreset(partial, projectName) {
    var s = loadStore();
    var p = projectName || s.activeProject || DEFAULT_PROJECT;
    s.projects[p] = Object.assign(defaultPreset(), s.projects[p] || {}, partial || {});
    saveStore(s);
    return s.projects[p];
  }

  function setActiveProject(name) {
    var clean = String(name || "").trim().slice(0, 60) || DEFAULT_PROJECT;
    var s = loadStore();
    if (!s.projects[clean]) s.projects[clean] = Object.assign(defaultPreset(), s.projects[s.activeProject] || {}, { nextNumber: 1 });
    s.activeProject = clean;
    saveStore(s);
    return clean;
  }

  function consumeNextPhotoNumber(projectName) {
    var s = loadStore();
    var p = projectName || s.activeProject || DEFAULT_PROJECT;
    var cur = Object.assign(defaultPreset(), s.projects[p] || {});
    var num = Math.max(1, Number(cur.nextNumber) || 1);
    cur.nextNumber = num + 1;
    s.projects[p] = cur;
    saveStore(s);
    return num;
  }

  function formatPhotoNumber(n) {
    var v = Math.max(1, Number(n) || 1);
    return "#" + String(v).padStart(3, "0");
  }

  /* -------------------- Time Zone, Sensors & Optional Online Weather -------------------- */
  function getTimeZoneShort() {
    try {
      var offMin = -new Date().getTimezoneOffset();
      var sign = offMin >= 0 ? "+" : "-";
      var abs = Math.abs(offMin);
      var hh = String(Math.floor(abs / 60)).padStart(2, "0");
      var mm = String(abs % 60).padStart(2, "0");
      return "GMT" + sign + hh + ":" + mm;
    } catch (e) {
      return "";
    }
  }

  function readHardwareSensors() {
    var out = { magUt: null, pressureHpa: null };
    try {
      var b = global.AndroidBridge;
      if (b && typeof b.getMagneticField === "function") {
        var m = Number(b.getMagneticField());
        if (isFinite(m) && m > 0) out.magUt = Math.round(m);
      }
      if (b && typeof b.getAirPressure === "function") {
        var p = Number(b.getAirPressure());
        if (isFinite(p) && p > 0) out.pressureHpa = p.toFixed(1);
      }
    } catch (e) {}
    return out;
  }

  function getCachedWeatherString(lat, lon) {
    if (!navigator.onLine || lat == null || lon == null) return "";
    var key = Number(lat).toFixed(2) + "," + Number(lon).toFixed(2);
    if (WEATHER_CACHE.key === key && Date.now() - WEATHER_CACHE.ts < 10 * 60 * 1000 && WEATHER_CACHE.data) {
      return WEATHER_CACHE.data;
    }
    return "";
  }

  function fetchOnlineWeather(lat, lon) {
    if (!navigator.onLine || lat == null || lon == null) return Promise.resolve("");
    var key = Number(lat).toFixed(2) + "," + Number(lon).toFixed(2);
    if (WEATHER_CACHE.key === key && Date.now() - WEATHER_CACHE.ts < 10 * 60 * 1000 && WEATHER_CACHE.data) {
      return Promise.resolve(WEATHER_CACHE.data);
    }
    var url = "/api/weather?lat=" + encodeURIComponent(lat) + "&lon=" + encodeURIComponent(lon);
    return fetch(url)
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        if (!j || j.tempC == null) return "";
        var parts = [Math.round(Number(j.tempC)) + "°C"];
        if (j.humidity != null) parts.push(Math.round(Number(j.humidity)) + "%");
        if (j.windKmh != null) parts.push(Math.round(Number(j.windKmh)) + " km/h");
        var txt = parts.join(" · ");
        WEATHER_CACHE = { key: key, ts: Date.now(), data: txt };
        return txt;
      })
      .catch(function () { return ""; });
  }

  /* -------------------- Theme Palettes -------------------- */
  var THEMES = {
    dark:   { bg: "rgba(12, 16, 28, 0.86)", border: "rgba(255,255,255,0.20)", text: "#FFFFFF", accent: "#67E8F9", sub: "rgba(255,255,255,0.82)", note: "#FBBF24", cardBg: "#111827", pinBg: "#E11D48" },
    light:  { bg: "rgba(255, 252, 246, 0.92)", border: "rgba(43,34,54,0.16)", text: "#1F1929", accent: "#5B3FD0", sub: "#524663", note: "#B45309", cardBg: "#F3ECFF", pinBg: "#E11D48" },
    indigo: { bg: "rgba(38, 28, 92, 0.90)", border: "rgba(196,181,253,0.34)", text: "#FFFFFF", accent: "#C4B5FD", sub: "rgba(233,224,255,0.86)", note: "#FDE68A", cardBg: "#1E1650", pinBg: "#F43F5E" },
    slate:  { bg: "rgba(30, 41, 59, 0.90)", border: "rgba(148,163,184,0.32)", text: "#F8FAFC", accent: "#38BDF8", sub: "rgba(226,232,240,0.84)", note: "#FCD34D", cardBg: "#0F172A", pinBg: "#F43F5E" }
  };

  function getThemePalette(themeId) {
    return THEMES[themeId] || THEMES.dark;
  }

  /* -------------------- Premium Vector Location Card (Replaces API KEY REQUIRED) -------------------- */
  function buildLocationCardHtml(info, themeId, sizePx) {
    var th = getThemePalette(themeId);
    var sz = sizePx || 78;
    var label = info.villageName || info.districtState || t("locCardOffline");
    var coords = info.hasFix ? (Number(info.lat).toFixed(4) + ", " + Number(info.lon).toFixed(4)) : t("locCardNoFix");
    return (
      '<div class="oneora-gps-loc-card" style="width:' + sz + 'px;height:' + sz + 'px;background:' + th.cardBg + ';border-color:' + th.border + ';color:' + th.text + ';">' +
        '<svg class="oneora-gps-loc-grid" viewBox="0 0 80 80" aria-hidden="true">' +
          '<path d="M0 20H80M0 40H80M0 60H80M20 0V80M40 0V80M60 0V80" stroke="currentColor" stroke-opacity="0.12" stroke-width="1"/>' +
          '<path d="M-4 58 Q24 38 42 52 T88 30" fill="none" stroke="' + th.accent + '" stroke-opacity="0.35" stroke-width="1.5"/>' +
        '</svg>' +
        '<span class="oneora-gps-loc-pin" style="background:' + th.pinBg + ';"></span>' +
        '<span class="oneora-gps-loc-name">' + esc(label) + '</span>' +
        '<span class="oneora-gps-loc-coord">' + esc(coords) + '</span>' +
      '</div>'
    );
  }

  function drawLocationCardCanvas(ctx, mx, my, size, info, themeId, scale, fontFam) {
    var th = getThemePalette(themeId);
    var r = Math.round(14 * scale);
    ctx.save();
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(mx, my, size, size, r);
    else ctx.rect(mx, my, size, size);
    ctx.clip();

    // Rich card gradient background
    var grad = ctx.createLinearGradient(mx, my, mx + size, my + size);
    if (themeId === "light") {
      grad.addColorStop(0, "#F5F0FF");
      grad.addColorStop(1, "#E5DCF8");
    } else if (themeId === "indigo") {
      grad.addColorStop(0, "#241963");
      grad.addColorStop(1, "#141036");
    } else {
      grad.addColorStop(0, "#172138");
      grad.addColorStop(1, "#0D1322");
    }
    ctx.fillStyle = grad;
    ctx.fillRect(mx, my, size, size);

    // Subtle crisp map grid lines
    ctx.strokeStyle = themeId === "light" ? "rgba(91,63,208,0.12)" : "rgba(255,255,255,0.09)";
    ctx.lineWidth = Math.max(1, 0.9 * scale);
    for (var g = 1; g <= 3; g++) {
      var gx = mx + (size * g) / 4;
      var gy = my + (size * g) / 4;
      ctx.beginPath(); ctx.moveTo(gx, my); ctx.lineTo(gx, my + size); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(mx, gy); ctx.lineTo(mx + size, gy); ctx.stroke();
    }

    // Subtle stylized road curve
    ctx.strokeStyle = themeId === "light" ? "rgba(91,63,208,0.28)" : "rgba(103,232,249,0.32)";
    ctx.lineWidth = Math.max(1.2, 1.8 * scale);
    ctx.beginPath();
    ctx.moveTo(mx, my + size * 0.62);
    ctx.quadraticCurveTo(mx + size * 0.35, my + size * 0.38, mx + size * 0.62, my + size * 0.56);
    ctx.quadraticCurveTo(mx + size * 0.82, my + size * 0.68, mx + size, my + size * 0.34);
    ctx.stroke();

    // Location pin halo + dot
    var px = mx + size * 0.5;
    var py = my + size * 0.36;
    ctx.fillStyle = themeId === "light" ? "rgba(225,29,72,0.18)" : "rgba(244,63,94,0.25)";
    ctx.beginPath();
    ctx.arc(px, py, Math.round(14 * scale), 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = th.pinBg;
    ctx.beginPath();
    ctx.arc(px, py, Math.round(7 * scale), 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#FFFFFF";
    ctx.lineWidth = Math.max(1.8, 2.2 * scale);
    ctx.stroke();

    // Village name + compact coords at bottom of card
    var vLabel = String(info.villageName || info.districtState || t("locCardOffline")).slice(0, 14);
    var cLabel = info.hasFix ? (Number(info.lat).toFixed(3) + ", " + Number(info.lon).toFixed(3)) : t("locCardNoFix");
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = themeId === "light" ? "#1F1929" : "#FFFFFF";
    ctx.font = "800 " + Math.max(10, Math.round(12 * scale)) + "px " + fontFam;
    ctx.fillText(vLabel, px, my + size * 0.69, size - Math.round(10 * scale));
    ctx.fillStyle = themeId === "light" ? "#524663" : "rgba(255,255,255,0.78)";
    ctx.font = "600 " + Math.max(8, Math.round(9.5 * scale)) + "px " + fontFam;
    ctx.fillText(cLabel, px, my + size * 0.85, size - Math.round(8 * scale));

    // Crisp outer border
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.strokeStyle = themeId === "light" ? "rgba(91,63,208,0.22)" : "rgba(255,255,255,0.22)";
    ctx.lineWidth = Math.max(1, 1.2 * scale);
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(mx, my, size, size, r);
    else ctx.rect(mx, my, size, size);
    ctx.stroke();
    ctx.restore();
  }

  /* -------------------- IndexedDB Collections Persistence -------------------- */
  function openColDb() {
    return new Promise(function (resolve, reject) {
      if (!global.indexedDB) { reject(new Error("No IndexedDB")); return; }
      var req = global.indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = function () {
        var db = req.result;
        if (!db.objectStoreNames.contains(DB_STORE)) {
          var st = db.createObjectStore(DB_STORE, { keyPath: "id" });
          st.createIndex("project", "project", { unique: false });
        }
      };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error || new Error("IDB error")); };
    });
  }

  function saveCaptureToCollection(rec) {
    if (!rec || !rec.id) return Promise.resolve();
    var entry = {
      id: rec.id,
      project: rec.project || getActiveProjectName(),
      photoNumber: rec.photoNumber || 1,
      filename: rec.filename || ("ONEORA_GPS_" + Date.now() + ".jpg"),
      dataUrl: rec.dataUrl || "",
      width: rec.width || 0,
      height: rec.height || 0,
      outputBytes: rec.outputBytes || dataUrlByteSize(rec.dataUrl),
      timeStr: rec.timeStr || "",
      coordsStr: rec.coordsStr || "",
      plusCode: rec.plusCode || "",
      address: rec.address || "",
      note: (rec.meta && rec.meta.note) || "",
      person: (rec.meta && rec.meta.person) || "",
      lat: rec.meta ? rec.meta.lat : null,
      lon: rec.meta ? rec.meta.lon : null,
      createdAt: (rec.meta && rec.meta.capturedAt) || Date.now()
    };
    memCollections = [entry].concat(memCollections.filter(function (x) { return x.id !== entry.id; })).slice(0, 80);
    return openColDb().then(function (db) {
      return new Promise(function (resolve) {
        var tx = db.transaction(DB_STORE, "readwrite");
        tx.objectStore(DB_STORE).put(entry);
        tx.oncomplete = function () { db.close(); resolve(); };
        tx.onerror = function () { db.close(); resolve(); };
      });
    }).catch(function () {});
  }

  function listCollections() {
    return openColDb().then(function (db) {
      return new Promise(function (resolve) {
        var tx = db.transaction(DB_STORE, "readonly");
        var req = tx.objectStore(DB_STORE).getAll();
        req.onsuccess = function () {
          db.close();
          var rows = Array.isArray(req.result) ? req.result : [];
          rows.sort(function (a, b) { return (b.createdAt || 0) - (a.createdAt || 0); });
          resolve(rows.length ? rows : memCollections);
        };
        req.onerror = function () { db.close(); resolve(memCollections); };
      });
    }).catch(function () { return memCollections; });
  }

  function deleteCollectionPhoto(id) {
    memCollections = memCollections.filter(function (x) { return x.id !== id; });
    return openColDb().then(function (db) {
      return new Promise(function (resolve) {
        var tx = db.transaction(DB_STORE, "readwrite");
        tx.objectStore(DB_STORE).delete(id);
        tx.oncomplete = function () { db.close(); resolve(); };
        tx.onerror = function () { db.close(); resolve(); };
      });
    }).catch(function () {});
  }

  /* -------------------- Export PDF Report (1 Page Per Photo + Location Card) -------------------- */
  function dataUrlToBlob(dataUrl) {
    var parts = String(dataUrl || "").split(",");
    var mimeMatch = parts[0].match(/:(.*?);/);
    var mime = mimeMatch ? mimeMatch[1] : "image/jpeg";
    var bin = atob(parts[1] || "");
    var arr = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return new Blob([arr], { type: mime });
  }

  function loadImgEl(src) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = function () { reject(new Error("Image load failed")); };
      img.src = src;
    });
  }

  async function exportProjectPdfReport(projectName, photos) {
    if (!photos || !photos.length) return;
    if (global.OneoraLoader && typeof global.OneoraLoader.load === "function") {
      await global.OneoraLoader.load("pdflib");
    }
    if (!global.PDFLib) throw new Error("Offline PDF engine unavailable");

    var pageW = 1240;
    var pageH = 1754;
    var fontFam = "'Noto Sans Bengali', 'Noto Sans Devanagari', 'Plus Jakarta Sans', system-ui, sans-serif";
    var pdfDoc = await global.PDFLib.PDFDocument.create();

    for (var i = 0; i < photos.length; i++) {
      var p = photos[i];
      var work = createWorkCanvas(pageW, pageH);
      var ctx = work.ctx;
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, pageW, pageH);

      // Header bar
      ctx.fillStyle = "#1E1650";
      ctx.fillRect(0, 0, pageW, 128);
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "800 30px " + fontFam;
      ctx.fillText(t("reportHeading"), 72, 62);
      ctx.fillStyle = "#C4B5FD";
      ctx.font = "700 21px " + fontFam;
      ctx.fillText(projectName + "  ·  " + formatPhotoNumber(p.photoNumber || (i + 1)) + "  ·  " + (i + 1) + "/" + photos.length, 72, 102);

      // Photo frame
      var boxX = 72, boxY = 172, boxW = pageW - 144, boxH = 980;
      ctx.fillStyle = "#F4F2F8";
      ctx.fillRect(boxX, boxY, boxW, boxH);
      try {
        var img = await loadImgEl(p.dataUrl);
        var ratio = Math.min(boxW / img.width, boxH / img.height);
        var dw = Math.round(img.width * ratio);
        var dh = Math.round(img.height * ratio);
        ctx.drawImage(img, boxX + Math.round((boxW - dw) / 2), boxY + Math.round((boxH - dh) / 2), dw, dh);
      } catch (e) {}

      // Metadata panel + Location Card
      var cardY = 1200;
      ctx.fillStyle = "#F9F7FC";
      ctx.strokeStyle = "#E4DCF2";
      ctx.lineWidth = 2;
      ctx.fillRect(72, cardY, pageW - 144, 410);
      ctx.strokeRect(72, cardY, pageW - 144, 410);

      drawLocationCardCanvas(ctx, 106, cardY + 55, 290, {
        hasFix: p.lat != null && p.lon != null,
        lat: p.lat,
        lon: p.lon,
        villageName: p.address || "",
        districtState: ""
      }, "dark", 2.0, fontFam);

      var tx = 440;
      ctx.fillStyle = "#1F1929";
      ctx.font = "800 28px " + fontFam;
      ctx.fillText(p.address || t("locCardOffline"), tx, cardY + 90, 700);
      ctx.font = "700 22px " + fontFam;
      ctx.fillStyle = "#4A3E59";
      var lines = [
        t("fCoords") + ": " + (p.coordsStr || "—"),
        p.plusCode ? (t("plusCodeLabel") + ": " + p.plusCode) : "",
        t("fDateTime") + ": " + (p.timeStr || "—"),
        p.person ? (t("inspectorLabel") + ": " + p.person) : "",
        p.note ? (t("fNote") + ": " + p.note) : "",
        formatResolutionAndSize(p.width, p.height, p.outputBytes)
      ].filter(Boolean);
      var ly = cardY + 148;
      for (var k = 0; k < lines.length; k++) {
        ctx.fillText(lines[k], tx, ly, 700);
        ly += 42;
      }

      // Footer
      ctx.fillStyle = "#7D6E8F";
      ctx.font = "600 18px " + fontFam;
      ctx.fillText("ONEORA GPS Map Camera", 72, pageH - 58);

      var dataUrl = await canvasToJpegDataUrl(work, 0.88);
      if (!work.isOffscreen) { work.canvas.width = 0; work.canvas.height = 0; }
      var bin = atob(dataUrl.split(",")[1]);
      var bytes = new Uint8Array(bin.length);
      for (var b = 0; b < bin.length; b++) bytes[b] = bin.charCodeAt(b);
      var embedded = await pdfDoc.embedJpg(bytes);
      var page = pdfDoc.addPage([595.28, 841.89]);
      page.drawImage(embedded, { x: 0, y: 0, width: 595.28, height: 841.89 });
    }

    var out = await pdfDoc.save();
    var blob = new Blob([out], { type: "application/pdf" });
    var safeProj = String(projectName || "Project").replace(/[^a-zA-Z0-9_-]+/g, "_").slice(0, 28);
    var fname = "ONEORA_GPS_Report_" + safeProj + "_" + new Date().toISOString().slice(0, 10) + ".pdf";
    if (global.utils && typeof global.utils.downloadBlob === "function") {
      global.utils.downloadBlob(blob, fname);
    } else {
      var u = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = u; a.download = fname; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(u); }, 1500);
    }
    toast(t("colExportPdf"), t("colPdfReady"), "success");
  }

  /* -------------------- Modal / Sheet Helper -------------------- */
  function removeSheet(id) {
    var el = document.getElementById(id);
    if (el) el.remove();
  }

  /* -------------------- Post-Capture Quick Sheet -------------------- */
  function openPostCaptureSheet(cap, onApply) {
    removeSheet("oneoraGpsPostCaptureSheet");
    var proj = cap.project || getActiveProjectName();
    var preset = getPreset(proj);
    var names = getProjectNames();
    var sheet = document.createElement("div");
    sheet.id = "oneoraGpsPostCaptureSheet";
    sheet.className = "fixed inset-0 z-[148] pastel-sheet-backdrop flex items-end sm:items-center justify-center p-0 sm:p-4";
    sheet.setAttribute("role", "dialog");
    sheet.setAttribute("aria-modal", "true");
    sheet.innerHTML =
      '<div class="absolute inset-0 bg-black/60 backdrop-blur-xs" data-gps-pc-close="1"></div>' +
      '<div class="pastel-sheet relative z-10 w-full max-w-md bg-[var(--oneora-surface)] text-[#2B2236] dark:text-[#F5EEFF] rounded-t-[28px] sm:rounded-[28px] border border-[var(--oneora-border)] p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl space-y-3.5">' +
        '<div class="w-10 h-1 rounded-full bg-[#D9D0EA] dark:bg-[#3A2E5C] mx-auto -mt-1"></div>' +
        '<div class="flex items-start justify-between gap-2">' +
          '<div>' +
            '<h3 class="text-base font-extrabold">' + esc(t("postTitle")) + ' · ' + esc(formatPhotoNumber(cap.photoNumber || 1)) + '</h3>' +
            '<p class="text-xs text-[#5C506B] dark:text-[#C5B9DA] mt-0.5">' + esc(t("postSub")) + '</p>' +
          '</div>' +
          '<button type="button" data-gps-pc-close="1" class="w-9 h-9 rounded-full bg-[var(--oneora-bg)] font-extrabold">✕</button>' +
        '</div>' +
        '<div class="space-y-2.5">' +
          '<label class="block text-xs font-extrabold text-[#5C506B] dark:text-[#C5B9DA]">' + esc(t("postNoteLabel")) +
            '<input id="gpsPcNote" type="text" maxlength="90" value="' + esc(preset.keepSameNote ? (preset.note || "") : "") + '" placeholder="' + esc(t("postNotePh")) + '" class="mt-1 w-full min-h-[42px] px-3 rounded-xl border border-[var(--oneora-border)] bg-[var(--oneora-bg)] text-xs font-semibold text-[#2B2236] dark:text-[#F5EEFF]"/>' +
          '</label>' +
          '<label class="block text-xs font-extrabold text-[#5C506B] dark:text-[#C5B9DA]">' + esc(t("postPersonLabel")) +
            '<input id="gpsPcPerson" type="text" maxlength="60" value="' + esc(preset.person || "") + '" placeholder="' + esc(t("postPersonPh")) + '" class="mt-1 w-full min-h-[42px] px-3 rounded-xl border border-[var(--oneora-border)] bg-[var(--oneora-bg)] text-xs font-semibold text-[#2B2236] dark:text-[#F5EEFF]"/>' +
          '</label>' +
          '<label class="block text-xs font-extrabold text-[#5C506B] dark:text-[#C5B9DA]">' + esc(t("postProjectLabel")) +
            '<input id="gpsPcProject" type="text" list="gpsPcProjList" maxlength="60" value="' + esc(proj) + '" class="mt-1 w-full min-h-[42px] px-3 rounded-xl border border-[var(--oneora-border)] bg-[var(--oneora-bg)] text-xs font-semibold text-[#2B2236] dark:text-[#F5EEFF]"/>' +
            '<datalist id="gpsPcProjList">' + names.map(function (n) { return '<option value="' + esc(n) + '">'; }).join("") + '</datalist>' +
          '</label>' +
          '<label class="flex items-center gap-2 text-xs font-bold text-[#4A3E59] dark:text-[#DDD3EE] pt-1 cursor-pointer">' +
            '<input id="gpsPcSameNote" type="checkbox" ' + (preset.keepSameNote ? "checked" : "") + ' class="w-4 h-4 accent-[#5B3FD0]"/>' +
            '<span>' + esc(t("postSameNote")) + '</span>' +
          '</label>' +
        '</div>' +
        '<div class="flex gap-2 pt-1">' +
          '<button type="button" data-gps-pc-close="1" class="flex-1 min-h-[44px] rounded-full border border-[var(--oneora-border)] text-xs font-extrabold">' + esc(t("postSkipBtn")) + '</button>' +
          '<button type="button" id="gpsPcApplyBtn" class="flex-1 min-h-[44px] rounded-full bg-[#5B3FD0] text-white text-xs font-extrabold shadow-sm">' + esc(t("postApplyBtn")) + '</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(sheet);

    function close() { removeSheet("oneoraGpsPostCaptureSheet"); }
    sheet.querySelectorAll("[data-gps-pc-close]").forEach(function (el) { el.addEventListener("click", close); });

    var applyBtn = sheet.querySelector("#gpsPcApplyBtn");
    if (applyBtn) applyBtn.addEventListener("click", function () {
      haptic(10);
      var noteVal = String((sheet.querySelector("#gpsPcNote") || {}).value || "").trim();
      var personVal = String((sheet.querySelector("#gpsPcPerson") || {}).value || "").trim();
      var projVal = String((sheet.querySelector("#gpsPcProject") || {}).value || "").trim() || DEFAULT_PROJECT;
      var sameNote = Boolean((sheet.querySelector("#gpsPcSameNote") || {}).checked);
      setActiveProject(projVal);
      updatePreset({
        person: personVal,
        note: sameNote ? noteVal : "",
        keepSameNote: sameNote
      }, projVal);
      close();
      if (typeof onApply === "function") {
        onApply({ note: noteVal, person: personVal, project: projVal });
      }
    });
  }

  /* -------------------- Customize Stamp Sheet (4 Templates, 18 Toggles, Live Preview) -------------------- */
  function openCustomizeSheet(onChanged) {
    removeSheet("oneoraGpsProCustomizeSheet");
    var proj = getActiveProjectName();
    var preset = getPreset(proj);
    var sheet = document.createElement("div");
    sheet.id = "oneoraGpsProCustomizeSheet";
    sheet.className = "fixed inset-0 z-[147] pastel-sheet-backdrop flex items-end sm:items-center justify-center p-0 sm:p-4";
    sheet.setAttribute("role", "dialog");
    sheet.setAttribute("aria-modal", "true");

    var TOGGLES = [
      ["showVillage", "fVillage"], ["showShortAddr", "fShortAddr"], ["showFullAddr", "fFullAddr"],
      ["showCoords", "fCoords"], ["showPlusCode", "fPlusCode"], ["showDateTime", "fDateTime"],
      ["showTz", "fTz"], ["showNumbering", "fNumber"], ["showLogo", "fLogo"],
      ["showNote", "fNote"], ["showPerson", "fPerson"], ["showProject", "fProject"],
      ["showAltitude", "fAltitude"], ["showAccuracy", "fAccuracy"], ["showCompass", "fCompass"],
      ["showMagField", "fMagField"], ["showPressure", "fPressure"], ["showWeather", "fWeather"]
    ];

    function renderInner() {
      var names = getProjectNames();
      var th = getThemePalette(preset.theme);
      var previewLines = [];
      if (preset.showProject) previewLines.push(proj + (preset.showNumbering ? " " + formatPhotoNumber(preset.nextNumber) : ""));
      if (preset.showVillage) previewLines.push("Howrah · West Bengal");
      if (preset.showCoords) previewLines.push(preset.coordFormat === "dms" ? "22°35'45\"N  88°15'49\"E" : "22.5958°N, 88.2636°E");
      if (preset.showPlusCode) previewLines.push(encodePlusCode(22.5958, 88.2636, 10));
      if (preset.showPerson && preset.person) previewLines.push(t("inspectorLabel") + ": " + preset.person);
      if (preset.showNote && preset.note) previewLines.push(preset.note);
      if (preset.showDateTime) previewLines.push("22/12/2026 09:42" + (preset.showTz ? " " + getTimeZoneShort() : ""));

      sheet.innerHTML =
        '<div class="absolute inset-0 bg-black/60 backdrop-blur-xs" data-gpc-close="1"></div>' +
        '<div class="pastel-sheet relative z-10 w-full max-w-lg bg-[var(--oneora-surface)] text-[#2B2236] dark:text-[#F5EEFF] rounded-t-[28px] sm:rounded-[28px] border border-[var(--oneora-border)] p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl max-h-[88dvh] overflow-y-auto space-y-4">' +
          '<div class="w-10 h-1 rounded-full bg-[#D9D0EA] dark:bg-[#3A2E5C] mx-auto -mt-1"></div>' +
          '<div class="flex items-center justify-between gap-2">' +
            '<h3 class="text-base font-extrabold">' + esc(t("customizeTitle")) + '</h3>' +
            '<button type="button" data-gpc-close="1" class="w-9 h-9 rounded-full bg-[var(--oneora-bg)] font-extrabold">✕</button>' +
          '</div>' +

          // Live Mini Preview Card
          '<div class="rounded-2xl p-3 border" style="background:' + th.bg + ';border-color:' + th.border + ';color:' + th.text + ';">' +
            '<div class="flex items-center gap-2.5">' +
              buildLocationCardHtml({ hasFix: true, lat: 22.5958, lon: 88.2636, villageName: "Howrah" }, preset.theme, 66) +
              '<div class="min-w-0 flex-1 space-y-0.5 text-[11px] leading-snug">' +
                previewLines.map(function (ln, idx) {
                  return '<div class="' + (idx === 0 ? "font-extrabold" : "font-semibold") + ' truncate" style="color:' + (idx === 0 ? th.accent : th.text) + ';">' + esc(ln) + '</div>';
                }).join("") +
              '</div>' +
            '</div>' +
          '</div>' +

          // Project switcher
          '<div class="space-y-1.5">' +
            '<div class="text-xs font-extrabold text-[#5C506B] dark:text-[#C5B9DA]">' + esc(t("projectLabel")) + '</div>' +
            '<div class="flex gap-2">' +
              '<input id="gpcProjectInput" type="text" list="gpcProjList" value="' + esc(proj) + '" placeholder="' + esc(t("newProjectPlaceholder")) + '" class="flex-1 min-h-[40px] px-3 rounded-xl border border-[var(--oneora-border)] bg-[var(--oneora-bg)] text-xs font-semibold"/>' +
              '<datalist id="gpcProjList">' + names.map(function (n) { return '<option value="' + esc(n) + '">'; }).join("") + '</datalist>' +
              '<button type="button" id="gpcSwitchProjBtn" class="px-3 min-h-[40px] rounded-xl bg-[#5B3FD0] text-white text-xs font-extrabold">' + esc(t("addProjectBtn")) + '</button>' +
            '</div>' +
          '</div>' +

          // 4 Templates
          '<div class="space-y-1.5">' +
            '<div class="text-xs font-extrabold text-[#5C506B] dark:text-[#C5B9DA]">' + esc(t("templateLabel")) + '</div>' +
            '<div class="grid grid-cols-2 gap-2">' +
              [["classic", "tplClassic"], ["compact", "tplCompact"], ["report", "tplReport"], ["minimal", "tplMinimal"]].map(function (it) {
                return '<button type="button" data-gpc-tpl="' + it[0] + '" class="oneora-gps-tpl-chip ' + (preset.template === it[0] ? "is-active" : "") + '">' + esc(t(it[1])) + '</button>';
              }).join("") +
            '</div>' +
          '</div>' +

          // Theme & Coord Format
          '<div class="grid grid-cols-2 gap-3">' +
            '<div class="space-y-1.5">' +
              '<div class="text-xs font-extrabold text-[#5C506B] dark:text-[#C5B9DA]">' + esc(t("themeLabel")) + '</div>' +
              '<div class="grid grid-cols-2 gap-1.5">' +
                [["dark", "themeDark"], ["light", "themeLight"], ["indigo", "themeIndigo"], ["slate", "themeSlate"]].map(function (it) {
                  return '<button type="button" data-gpc-theme="' + it[0] + '" class="oneora-gps-tpl-chip !px-1.5 !text-[10.5px] ' + (preset.theme === it[0] ? "is-active" : "") + '">' + esc(t(it[1])) + '</button>';
                }).join("") +
              '</div>' +
            '</div>' +
            '<div class="space-y-1.5">' +
              '<div class="text-xs font-extrabold text-[#5C506B] dark:text-[#C5B9DA]">' + esc(t("coordFmtLabel")) + '</div>' +
              '<div class="grid grid-cols-3 gap-1">' +
                [["dec", "coordDec"], ["dms", "coordDms"], ["both", "coordBoth"]].map(function (it) {
                  return '<button type="button" data-gpc-cfmt="' + it[0] + '" class="oneora-gps-tpl-chip !px-1 !text-[10px] ' + (preset.coordFormat === it[0] ? "is-active" : "") + '">' + esc(t(it[1])) + '</button>';
                }).join("") +
              '</div>' +
            '</div>' +
          '</div>' +

          // Position & Size
          '<div class="grid grid-cols-2 gap-3">' +
            '<div class="space-y-1.5">' +
              '<div class="text-xs font-extrabold text-[#5C506B] dark:text-[#C5B9DA]">' + esc(t("positionLabel")) + '</div>' +
              '<div class="grid grid-cols-2 gap-1.5">' +
                [["bottom", "posBottom"], ["top", "posTop"], ["bottom-left", "posBottomLeft"], ["bottom-right", "posBottomRight"]].map(function (it) {
                  return '<button type="button" data-gpc-pos="' + it[0] + '" class="oneora-gps-tpl-chip !px-1.5 !text-[10px] ' + (preset.position === it[0] ? "is-active" : "") + '">' + esc(t(it[1])) + '</button>';
                }).join("") +
              '</div>' +
            '</div>' +
            '<div class="space-y-1.5">' +
              '<div class="text-xs font-extrabold text-[#5C506B] dark:text-[#C5B9DA]">' + esc(t("sizeLabel")) + '</div>' +
              '<div class="grid grid-cols-3 gap-1">' +
                [["small", "sizeSmall"], ["medium", "sizeMedium"], ["large", "sizeLarge"]].map(function (it) {
                  return '<button type="button" data-gpc-size="' + it[0] + '" class="oneora-gps-tpl-chip !px-1 !text-[10px] ' + (preset.stampSize === it[0] ? "is-active" : "") + '">' + esc(t(it[1])) + '</button>';
                }).join("") +
              '</div>' +
            '</div>' +
          '</div>' +

          // 18 Field Toggles
          '<div class="space-y-1.5">' +
            '<div class="text-xs font-extrabold text-[#5C506B] dark:text-[#C5B9DA]">' + esc(t("fieldsLabel")) + '</div>' +
            '<div class="grid grid-cols-2 gap-1.5">' +
              TOGGLES.map(function (pair) {
                var on = Boolean(preset[pair[0]]);
                return (
                  '<button type="button" data-gpc-tog="' + pair[0] + '" class="oneora-gps-toggle-row' + (on ? " is-on" : "") + '">' +
                    '<span class="truncate">' + esc(t(pair[1])) + '</span>' +
                    '<span class="oneora-gps-toggle-dot" aria-hidden="true"></span>' +
                  '</button>'
                );
              }).join("") +
            '</div>' +
          '</div>' +

          // Custom Logo Hook (Plus)
          '<div class="p-3 rounded-2xl bg-[var(--oneora-bg)] border border-[var(--oneora-border)] space-y-1.5">' +
            '<button type="button" id="gpcCustomLogoBtn" class="w-full min-h-[40px] rounded-xl border border-[var(--oneora-border)] text-xs font-extrabold">' + esc(t("customLogoBtn")) + '</button>' +
            '<p class="text-[10.5px] text-[#5C506B] dark:text-[#C5B9DA]">' + esc(t("customLogoHint")) + '</p>' +
          '</div>' +

          '<button type="button" id="gpcSaveBtn" class="w-full min-h-[46px] rounded-full bg-[#5B3FD0] text-white text-xs font-extrabold shadow-md">' + esc(t("savePresetBtn")) + '</button>' +
        '</div>';

      sheet.querySelectorAll("[data-gpc-close]").forEach(function (el) {
        el.addEventListener("click", function () { removeSheet("oneoraGpsProCustomizeSheet"); });
      });
      var swBtn = sheet.querySelector("#gpcSwitchProjBtn");
      if (swBtn) swBtn.addEventListener("click", function () {
        var inp = sheet.querySelector("#gpcProjectInput");
        var nextName = setActiveProject(inp ? inp.value : DEFAULT_PROJECT);
        proj = nextName;
        preset = getPreset(proj);
        renderInner();
      });
      sheet.querySelectorAll("[data-gpc-tpl]").forEach(function (b) {
        b.addEventListener("click", function () { preset.template = b.getAttribute("data-gpc-tpl"); renderInner(); });
      });
      sheet.querySelectorAll("[data-gpc-theme]").forEach(function (b) {
        b.addEventListener("click", function () { preset.theme = b.getAttribute("data-gpc-theme"); renderInner(); });
      });
      sheet.querySelectorAll("[data-gpc-cfmt]").forEach(function (b) {
        b.addEventListener("click", function () { preset.coordFormat = b.getAttribute("data-gpc-cfmt"); renderInner(); });
      });
      sheet.querySelectorAll("[data-gpc-pos]").forEach(function (b) {
        b.addEventListener("click", function () { preset.position = b.getAttribute("data-gpc-pos"); renderInner(); });
      });
      sheet.querySelectorAll("[data-gpc-size]").forEach(function (b) {
        b.addEventListener("click", function () { preset.stampSize = b.getAttribute("data-gpc-size"); renderInner(); });
      });
      sheet.querySelectorAll("[data-gpc-tog]").forEach(function (b) {
        b.addEventListener("click", function () {
          var k = b.getAttribute("data-gpc-tog");
          preset[k] = !preset[k];
          renderInner();
        });
      });
      var logoBtn = sheet.querySelector("#gpcCustomLogoBtn");
      if (logoBtn) logoBtn.addEventListener("click", function () {
        toast("ONEORA Plus", t("customLogoHint"), "info");
      });
      var saveBtn = sheet.querySelector("#gpcSaveBtn");
      if (saveBtn) saveBtn.addEventListener("click", function () {
        haptic(10);
        updatePreset(preset, proj);
        toast(t("customizeTitle"), t("presetSaved"), "success");
        removeSheet("oneoraGpsProCustomizeSheet");
        if (typeof onChanged === "function") onChanged(preset, proj);
      });
    }

    document.body.appendChild(sheet);
    renderInner();
  }

  /* -------------------- Collections Gallery & Multi-Photo Share + PDF Report -------------------- */
  function openCollectionsSheet() {
    removeSheet("oneoraGpsProCollectionsSheet");
    var sheet = document.createElement("div");
    sheet.id = "oneoraGpsProCollectionsSheet";
    sheet.className = "fixed inset-0 z-[147] pastel-sheet-backdrop flex items-end sm:items-center justify-center p-0 sm:p-4";
    sheet.setAttribute("role", "dialog");
    sheet.setAttribute("aria-modal", "true");
    document.body.appendChild(sheet);

    function renderList(rows) {
      var groups = {};
      rows.forEach(function (r) {
        var k = r.project || DEFAULT_PROJECT;
        if (!groups[k]) groups[k] = [];
        groups[k].push(r);
      });
      var projKeys = Object.keys(groups);
      var body = !projKeys.length
        ? '<div class="py-10 text-center text-xs font-semibold text-[#5C506B] dark:text-[#C5B9DA]">' + esc(t("colEmpty")) + '</div>'
        : projKeys.map(function (pk) {
            var items = groups[pk];
            var cntTxt = items.length === 1 ? t("colPhotoOne") : t("colPhotos").replace("{n}", String(items.length));
            return (
              '<div class="p-3.5 rounded-2xl bg-[var(--oneora-bg)] border border-[var(--oneora-border)] space-y-2.5">' +
                '<div class="flex flex-wrap items-center justify-between gap-2">' +
                  '<div class="min-w-0">' +
                    '<div class="text-sm font-extrabold truncate">' + esc(pk) + '</div>' +
                    '<div class="text-[11px] font-semibold text-[#5C506B] dark:text-[#C5B9DA]">' + esc(cntTxt) + '</div>' +
                  '</div>' +
                  '<div class="flex gap-1.5">' +
                    '<button type="button" data-gpcol-share="' + esc(pk) + '" class="px-3 min-h-[34px] rounded-full border border-[var(--oneora-border)] text-[11px] font-extrabold">' + esc(t("colShareAll")) + '</button>' +
                    '<button type="button" data-gpcol-pdf="' + esc(pk) + '" class="px-3 min-h-[34px] rounded-full bg-[#5B3FD0] text-white text-[11px] font-extrabold">' + esc(t("colExportPdf")) + '</button>' +
                  '</div>' +
                '</div>' +
                '<div class="grid grid-cols-3 gap-2">' +
                  items.map(function (it) {
                    return (
                      '<div class="rounded-xl overflow-hidden border border-[var(--oneora-border)] bg-black/5 relative">' +
                        '<img src="' + it.dataUrl + '" alt="' + esc(it.address || pk) + '" class="w-full h-24 object-cover"/>' +
                        '<span class="absolute top-1 left-1 px-1.5 py-0.5 rounded-md bg-black/70 text-white text-[9.5px] font-extrabold">' + esc(formatPhotoNumber(it.photoNumber)) + '</span>' +
                        '<button type="button" data-gpcol-del="' + esc(it.id) + '" aria-label="' + esc(t("colDelete")) + '" class="absolute top-1 right-1 w-6 h-6 rounded-full bg-black/70 text-white text-[10px] font-extrabold">✕</button>' +
                        '<div class="p-1 text-[9.5px] font-semibold truncate">' + esc(formatResolutionAndSize(it.width, it.height, it.outputBytes)) + '</div>' +
                      '</div>'
                    );
                  }).join("") +
                '</div>' +
              '</div>'
            );
          }).join("");

      sheet.innerHTML =
        '<div class="absolute inset-0 bg-black/60 backdrop-blur-xs" data-gpcol-close="1"></div>' +
        '<div class="pastel-sheet relative z-10 w-full max-w-lg bg-[var(--oneora-surface)] text-[#2B2236] dark:text-[#F5EEFF] rounded-t-[28px] sm:rounded-[28px] border border-[var(--oneora-border)] p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl max-h-[86dvh] overflow-y-auto space-y-3.5">' +
          '<div class="w-10 h-1 rounded-full bg-[#D9D0EA] dark:bg-[#3A2E5C] mx-auto -mt-1"></div>' +
          '<div class="flex items-center justify-between gap-2">' +
            '<h3 class="text-base font-extrabold">' + esc(t("colTitle")) + '</h3>' +
            '<button type="button" data-gpcol-close="1" class="w-9 h-9 rounded-full bg-[var(--oneora-bg)] font-extrabold">✕</button>' +
          '</div>' +
          body +
        '</div>';

      sheet.querySelectorAll("[data-gpcol-close]").forEach(function (el) {
        el.addEventListener("click", function () { removeSheet("oneoraGpsProCollectionsSheet"); });
      });
      sheet.querySelectorAll("[data-gpcol-del]").forEach(function (el) {
        el.addEventListener("click", function () {
          deleteCollectionPhoto(el.getAttribute("data-gpcol-del")).then(function () {
            toast(t("colTitle"), t("colDeleted"), "info");
            listCollections().then(renderList);
          });
        });
      });
      sheet.querySelectorAll("[data-gpcol-pdf]").forEach(function (el) {
        el.addEventListener("click", function () {
          var pk = el.getAttribute("data-gpcol-pdf");
          el.disabled = true;
          exportProjectPdfReport(pk, groups[pk] || []).catch(function () {
            toast(t("colExportPdf"), t("colPdfFail"), "error");
          }).finally(function () { el.disabled = false; });
        });
      });
      sheet.querySelectorAll("[data-gpcol-share]").forEach(function (el) {
        el.addEventListener("click", function () {
          var pk = el.getAttribute("data-gpcol-share");
          var items = groups[pk] || [];
          try {
            var files = items.map(function (it) {
              return new File([dataUrlToBlob(it.dataUrl)], it.filename || "photo.jpg", { type: "image/jpeg" });
            });
            if (global.navigator && global.navigator.share && global.navigator.canShare && global.navigator.canShare({ files: files })) {
              global.navigator.share({ title: pk, files: files }).then(function () {
                toast(t("colShareAll"), t("colShareDone"), "success");
              }).catch(function () {});
              return;
            }
          } catch (e) {}
          toast(t("colShareAll"), t("colShareUnavailable"), "info");
        });
      });
    }

    listCollections().then(renderList);
  }

  global.OneoraGpsPro = {
    t: t,
    encodePlusCode: encodePlusCode,
    dataUrlByteSize: dataUrlByteSize,
    formatBytes: formatBytes,
    formatResolutionAndSize: formatResolutionAndSize,
    createWorkCanvas: createWorkCanvas,
    canvasToJpegDataUrl: canvasToJpegDataUrl,
    getTileUrl: getTileUrl,
    getCachedTile: getCachedTile,
    cacheTile: cacheTile,
    getActiveProjectName: getActiveProjectName,
    getProjectNames: getProjectNames,
    getPreset: getPreset,
    updatePreset: updatePreset,
    setActiveProject: setActiveProject,
    consumeNextPhotoNumber: consumeNextPhotoNumber,
    formatPhotoNumber: formatPhotoNumber,
    getTimeZoneShort: getTimeZoneShort,
    readHardwareSensors: readHardwareSensors,
    getCachedWeatherString: getCachedWeatherString,
    fetchOnlineWeather: fetchOnlineWeather,
    getThemePalette: getThemePalette,
    buildLocationCardHtml: buildLocationCardHtml,
    drawLocationCardCanvas: drawLocationCardCanvas,
    saveCaptureToCollection: saveCaptureToCollection,
    listCollections: listCollections,
    deleteCollectionPhoto: deleteCollectionPhoto,
    exportProjectPdfReport: exportProjectPdfReport,
    openPostCaptureSheet: openPostCaptureSheet,
    openCustomizeSheet: openCustomizeSheet,
    openCollectionsSheet: openCollectionsSheet
  };
})(window);
