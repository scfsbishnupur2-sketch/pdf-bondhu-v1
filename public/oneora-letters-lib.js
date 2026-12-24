/* ONEORA — Letters & Applications Library (Stage 3)
 * Lazy-loaded offline template library (108 templates, EN / BN / HI).
 * Zero external CDNs, zero LLM calls, zero inline alerts.
 */
(function (global) {
  "use strict";

  var DATA_URL = "./data/letters-templates.json";
  var DATA_CACHE = null;
  var DATA_PROMISE = null;
  var DRAFT_STORE_KEY = "oneora_letters_profile_v1";

  var state = {
    lang: "en",
    cat: "all",
    query: "",
    activeTemplateId: null,
    formValues: {},
    editMode: false,
    customText: "",
    customDirty: false,
    loading: false,
    loadError: "",
    listening: false,
    recognition: null,
    root: null,
    backHandler: null,
    busyAction: ""
  };

  var UI = {
    en: {
      pageTitle: "Letters & Applications",
      pageSub: "{n} offline drafts · English, Bengali & Hindi",
      searchPlaceholder: "Search ration card, leave, KYC, FIR...",
      clearSearch: "Clear",
      allCats: "All",
      emptyTitle: "No matching templates",
      emptyHint: "Try another keyword or choose a different category.",
      resetFilters: "Show all",
      loadingTitle: "Loading offline template library...",
      loadErrTitle: "Could not load templates",
      loadErrHint: "Check local storage or retry once online to cache the library.",
      retryBtn: "Retry",
      backToLib: "Templates",
      backToDesk: "Bharat Desk",
      formTitle: "Fill Details",
      previewTitle: "Live Preview",
      editToggle: "Edit Draft",
      doneEdit: "Preview",
      resetDraft: "Reset from form",
      voiceBtn: "Voice",
      voiceStop: "Stop",
      voiceListening: "Listening...",
      voiceUnsupported: "Voice typing is not supported on this browser.",
      voiceStarted: "Speak now — text will be added to your draft.",
      aiBtn: "Polish with AI",
      aiUpcomingTag: "Upcoming",
      aiUpcomingTitle: "Polish with AI · Upcoming",
      aiUpcomingMsg: "AI polishing is coming in a future update. Your draft stays completely offline for now.",
      lblName: "Full Name",
      phName: "Your full name",
      lblAddress: "Full Address",
      phAddress: "Village / Street, Post, District, PIN",
      lblDate: "Date",
      lblPhone: "Phone Number",
      phPhone: "10-digit mobile number",
      lblOffice: "Office / Authority",
      phOffice: "Recipient office or officer",
      actCopy: "Copy",
      actPdf: "PDF",
      actDocx: "DOCX",
      actShare: "Share",
      actSave: "My Files",
      copiedOk: "Draft copied to clipboard.",
      copiedFail: "Could not copy automatically. Select the text manually.",
      pdfOk: "A4 PDF saved cleanly.",
      docxOk: "DOCX file saved cleanly.",
      shareOk: "Draft shared.",
      shareCopied: "Share unavailable — draft copied to clipboard.",
      saveOk: "Saved to My Files.",
      saveFail: "My Files is unavailable right now.",
      exportBusy: "Preparing file...",
      exportFail: "Could not export file.",
      countLabel: "{n} templates",
      countOne: "1 template",
      offlineBadge: "Offline",
      footerDraftNote: "Draft only · Verify details before submitting.",
      draftSuffix: "Draft"
    },
    bn: {
      pageTitle: "চিঠি ও আবেদনপত্র",
      pageSub: "{n}টি অফলাইন খসড়া · ইংরেজি, বাংলা ও হিন্দি",
      searchPlaceholder: "রেশন কার্ড, ছুটি, KYC, FIR খুঁজুন...",
      clearSearch: "মুছুন",
      allCats: "সব",
      emptyTitle: "কোনো মিল থাকা টেমপ্লেট নেই",
      emptyHint: "অন্য শব্দ লিখে খুঁজুন বা অন্য বিভাগ বেছে নিন।",
      resetFilters: "সব দেখুন",
      loadingTitle: "অফলাইন টেমপ্লেট লাইব্রেরি লোড হচ্ছে...",
      loadErrTitle: "টেমপ্লেট লোড করা যায়নি",
      loadErrHint: "আবার চেষ্টা করুন অথবা একবার অনলাইনে এসে ক্যাশ করুন।",
      retryBtn: "আবার চেষ্টা করুন",
      backToLib: "টেমপ্লেট",
      backToDesk: "ভারত ডেস্ক",
      formTitle: "তথ্য পূরণ করুন",
      previewTitle: "লাইভ প্রিভিউ",
      editToggle: "খসড়া সম্পাদনা",
      doneEdit: "প্রিভিউ",
      resetDraft: "ফর্ম থেকে রিসেট",
      voiceBtn: "ভয়েস",
      voiceStop: "থামান",
      voiceListening: "শোনা হচ্ছে...",
      voiceUnsupported: "এই ব্রাউজারে ভয়েস টাইপিং সাপোর্ট করে না।",
      voiceStarted: "এখন বলুন — লেখা খসড়ায় যোগ হবে।",
      aiBtn: "AI দিয়ে উন্নত করুন",
      aiUpcomingTag: "শীঘ্রই",
      aiUpcomingTitle: "AI সহায়তা · শীঘ্রই আসছে",
      aiUpcomingMsg: "AI দিয়ে ভাষা সুন্দর করার সুবিধা পরবর্তী আপডেটে আসছে। এখন সব খসড়া সম্পূর্ণ অফলাইনে থাকে।",
      lblName: "পূর্ণ নাম",
      phName: "আপনার পূর্ণ নাম",
      lblAddress: "পূর্ণ ঠিকানা",
      phAddress: "গ্রাম / রাস্তা, ডাকঘর, জেলা, পিন",
      lblDate: "তারিখ",
      lblPhone: "ফোন নম্বর",
      phPhone: "১০ সংখ্যার মোবাইল নম্বর",
      lblOffice: "অফিস / কর্তৃপক্ষ",
      phOffice: "প্রাপক অফিস বা আধিকারিক",
      actCopy: "কপি",
      actPdf: "PDF",
      actDocx: "DOCX",
      actShare: "শেয়ার",
      actSave: "মাই ফাইলস",
      copiedOk: "খসড়া কপি হয়েছে।",
      copiedFail: "স্বয়ংক্রিয়ভাবে কপি করা যায়নি।",
      pdfOk: "A4 PDF সংরক্ষিত হয়েছে।",
      docxOk: "DOCX ফাইল সংরক্ষিত হয়েছে।",
      shareOk: "খসড়া শেয়ার হয়েছে।",
      shareCopied: "শেয়ার উপলব্ধ নেই — খসড়া কপি হয়েছে।",
      saveOk: "মাই ফাইলসে সংরক্ষিত হয়েছে।",
      saveFail: "মাই ফাইলস এখন উপলব্ধ নয়।",
      exportBusy: "ফাইল তৈরি হচ্ছে...",
      exportFail: "ফাইল তৈরি করা যায়নি।",
      countLabel: "{n}টি টেমপ্লেট",
      countOne: "১টি টেমপ্লেট",
      offlineBadge: "অফলাইন",
      footerDraftNote: "শুধুমাত্র খসড়া · জমা দেওয়ার আগে যাচাই করুন।",
      draftSuffix: "খসড়া"
    },
    hi: {
      pageTitle: "पत्र एवं आवेदन",
      pageSub: "{n} ऑफ़लाइन प्रारूप · अंग्रेज़ी, बांग्ला व हिन्दी",
      searchPlaceholder: "राशन कार्ड, छुट्टी, KYC, FIR खोजें...",
      clearSearch: "साफ़ करें",
      allCats: "सभी",
      emptyTitle: "कोई मेल खाने वाला प्रारूप नहीं",
      emptyHint: "कोई अन्य शब्द लिखें या दूसरी श्रेणी चुनें।",
      resetFilters: "सभी देखें",
      loadingTitle: "ऑफ़लाइन टेम्पलेट लाइब्रेरी लोड हो रही है...",
      loadErrTitle: "टेम्पलेट लोड नहीं हो सके",
      loadErrHint: "पुनः प्रयास करें या कैश करने के लिए एक बार ऑनलाइन आएं।",
      retryBtn: "पुनः प्रयास करें",
      backToLib: "टेम्पलेट",
      backToDesk: "भारत डेस्क",
      formTitle: "विवरण भरें",
      previewTitle: "लाइव प्रीव्यू",
      editToggle: "प्रारूप संपादित करें",
      doneEdit: "प्रीव्यू",
      resetDraft: "फ़ॉर्म से रीसेट",
      voiceBtn: "वॉइस",
      voiceStop: "रोकें",
      voiceListening: "सुन रहा है...",
      voiceUnsupported: "इस ब्राउज़र में वॉइस टाइपिंग उपलब्ध नहीं है।",
      voiceStarted: "अब बोलें — टेक्स्ट प्रारूप में जुड़ जाएगा।",
      aiBtn: "AI से सुधारें",
      aiUpcomingTag: "शीघ्र",
      aiUpcomingTitle: "AI सहायता · शीघ्र आ रहा है",
      aiUpcomingMsg: "AI सुधार सुविधा आगामी अपडेट में आएगी। अभी आपका प्रारूप पूरी तरह ऑफ़लाइन रहता है।",
      lblName: "पूरा नाम",
      phName: "आपका पूरा नाम",
      lblAddress: "पूरा पता",
      phAddress: "गाँव / मार्ग, डाकघर, जिला, पिन",
      lblDate: "दिनांक",
      lblPhone: "फ़ोन नंबर",
      phPhone: "10 अंकों का मोबाइल नंबर",
      lblOffice: "कार्यालय / अधिकारी",
      phOffice: "प्राप्तकर्ता कार्यालय या अधिकारी",
      actCopy: "कॉपी",
      actPdf: "PDF",
      actDocx: "DOCX",
      actShare: "शेयर",
      actSave: "माय फ़ाइल्स",
      copiedOk: "प्रारूप कॉपी हो गया।",
      copiedFail: "स्वचालित रूप से कॉपी नहीं हो सका।",
      pdfOk: "A4 PDF सहेजा गया।",
      docxOk: "DOCX फ़ाइल सहेजी गई।",
      shareOk: "प्रारूप शेयर हुआ।",
      shareCopied: "शेयर उपलब्ध नहीं — प्रारूप कॉपी हो गया।",
      saveOk: "माय फ़ाइल्स में सहेजा गया।",
      saveFail: "माय फ़ाइल्स अभी उपलब्ध नहीं है।",
      exportBusy: "फ़ाइल तैयार हो रही है...",
      exportFail: "फ़ाइल निर्यात नहीं हो सकी।",
      countLabel: "{n} प्रारूप",
      countOne: "1 प्रारूप",
      offlineBadge: "ऑफ़लाइन",
      footerDraftNote: "केवल प्रारूप · जमा करने से पहले विवरण जांचें।",
      draftSuffix: "प्रारूप"
    }
  };

  var CAT_ICONS = {
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    award: '<circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/>',
    card: '<rect width="20" height="14" x="2" y="5" rx="2"/><line x1="2" x2="22" y1="10" y2="10"/>',
    book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
    briefcase: '<rect width="20" height="14" x="2" y="7" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>',
    bank: '<polygon points="12 2 2 7 22 7 12 2"/><line x1="6" x2="6" y1="11" y2="17"/><line x1="12" x2="12" y1="11" y2="17"/><line x1="18" x2="18" y1="11" y2="17"/><line x1="2" x2="22" y1="21" y2="21"/>',
    building: '<rect width="16" height="20" x="4" y="2" rx="2"/><path d="M9 22v-4h6v4"/><path d="M8 6h.01M16 6h.01M8 10h.01M16 10h.01M8 14h.01M16 14h.01"/>',
    scale: '<path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1ZM2 16l3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="M7 21h10M12 3v18M3 7h18"/>',
    heart: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
    leaf: '<path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/>'
  };

  var CAT_TONES = {
    schemes: "tone-lavender",
    certs: "tone-amber",
    ids: "tone-blue",
    education: "tone-teal",
    job: "tone-indigo",
    banking: "tone-mint",
    civic: "tone-peach",
    legal: "tone-rose",
    health: "tone-pink",
    farmers: "tone-green"
  };

  function detectLang() {
    try {
      if (global.OneoraI18n && typeof global.OneoraI18n.getLang === "function") {
        var l = String(global.OneoraI18n.getLang() || "").toLowerCase();
        if (l === "bn" || l === "hi" || l === "en") return l;
      }
      var stored = global.localStorage.getItem("oneora_lang");
      if (stored === "bn" || stored === "hi" || stored === "en") return stored;
    } catch (e) {}
    var nav = String((global.navigator && global.navigator.language) || "en").toLowerCase();
    if (nav.indexOf("bn") === 0) return "bn";
    if (nav.indexOf("hi") === 0) return "hi";
    return "en";
  }

  function t(key) {
    var pack = UI[state.lang] || UI.en;
    return pack[key] != null ? pack[key] : (UI.en[key] || key);
  }

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function haptic(ms) {
    try {
      if (global.haptics && typeof global.haptics.light === "function") global.haptics.light();
      else if (global.navigator && typeof global.navigator.vibrate === "function") global.navigator.vibrate(ms || 8);
    } catch (e) {}
  }

  function toast(title, msg, type) {
    try {
      if (global.utils && typeof global.utils.showToast === "function") {
        global.utils.showToast(title, msg, type || "info");
        return;
      }
    } catch (e) {}
  }

  function todayDisplay() {
    var d = new Date();
    var dd = String(d.getDate()).padStart(2, "0");
    var mm = String(d.getMonth() + 1).padStart(2, "0");
    return dd + "/" + mm + "/" + d.getFullYear();
  }

  function todayFileStamp() {
    var d = new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }

  function loadProfile() {
    try {
      var raw = global.localStorage.getItem(DRAFT_STORE_KEY);
      if (!raw) return {};
      var parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch (e) {
      return {};
    }
  }

  function saveProfile(partial) {
    try {
      var next = Object.assign(loadProfile(), partial || {});
      global.localStorage.setItem(DRAFT_STORE_KEY, JSON.stringify(next));
    } catch (e) {}
  }

  function loadData(force) {
    if (DATA_CACHE && !force) return Promise.resolve(DATA_CACHE);
    if (DATA_PROMISE && !force) return DATA_PROMISE;
    state.loading = true;
    state.loadError = "";
    DATA_PROMISE = fetch(DATA_URL, { cache: "default" })
      .then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.json();
      })
      .then(function (json) {
        if (!json || !Array.isArray(json.templates)) throw new Error("Invalid template JSON");
        DATA_CACHE = json;
        state.loading = false;
        state.loadError = "";
        return json;
      })
      .catch(function (err) {
        DATA_PROMISE = null;
        state.loading = false;
        state.loadError = err && err.message ? err.message : "Load failed";
        throw err;
      });
    return DATA_PROMISE;
  }

  function getCategory(catId) {
    if (!DATA_CACHE || !Array.isArray(DATA_CACHE.categories)) return null;
    for (var i = 0; i < DATA_CACHE.categories.length; i++) {
      if (DATA_CACHE.categories[i].id === catId) return DATA_CACHE.categories[i];
    }
    return null;
  }

  function getTemplate(tplId) {
    if (!DATA_CACHE || !Array.isArray(DATA_CACHE.templates)) return null;
    for (var i = 0; i < DATA_CACHE.templates.length; i++) {
      if (DATA_CACHE.templates[i].id === tplId) return DATA_CACHE.templates[i];
    }
    return null;
  }

  function getIconSvg(iconName, size) {
    var s = size || 18;
    var path = CAT_ICONS[iconName] || CAT_ICONS.book;
    return '<svg xmlns="http://www.w3.org/2000/svg" width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + path + "</svg>";
  }

  function resolveBody(tpl) {
    if (!tpl) return "";
    var raw = (tpl.body && (tpl.body[state.lang] || tpl.body.en)) || "";
    var vals = state.formValues || {};
    var fieldMap = {};
    if (Array.isArray(tpl.fields)) {
      tpl.fields.forEach(function (f) { fieldMap[f.key] = f; });
    }
    var baseLabels = {
      name: t("lblName"),
      address: t("lblAddress"),
      date: t("lblDate"),
      phone: t("lblPhone"),
      office: t("lblOffice")
    };
    return raw.replace(/\{\{([a-zA-Z0-9_]+)\}\}/g, function (_, key) {
      var v = vals[key];
      if (v != null && String(v).trim() !== "") return String(v).trim();
      var f = fieldMap[key];
      var fallback = (f && (f[state.lang] || f.en)) || baseLabels[key] || key;
      return "[" + fallback + "]";
    });
  }

  function getActiveDraftText(tpl) {
    if (state.customDirty) return state.customText;
    return resolveBody(tpl);
  }

  function filterTemplates() {
    if (!DATA_CACHE || !Array.isArray(DATA_CACHE.templates)) return [];
    var q = String(state.query || "").trim().toLowerCase();
    var out = [];
    for (var i = 0; i < DATA_CACHE.templates.length; i++) {
      var tpl = DATA_CACHE.templates[i];
      if (state.cat !== "all" && tpl.cat !== state.cat) continue;
      if (q) {
        var catObj = getCategory(tpl.cat);
        var hay = [
          tpl.title && tpl.title.en, tpl.title && tpl.title.bn, tpl.title && tpl.title.hi,
          tpl.desc && tpl.desc.en, tpl.desc && tpl.desc.bn, tpl.desc && tpl.desc.hi,
          tpl.keywords || "",
          catObj ? (catObj.en + " " + catObj.bn + " " + catObj.hi) : ""
        ].join(" ").toLowerCase();
        if (hay.indexOf(q) === -1) continue;
      }
      out.push(tpl);
    }
    return out;
  }

  function stopVoice() {
    if (state.recognition) {
      try { state.recognition.onresult = null; state.recognition.onerror = null; state.recognition.onend = null; state.recognition.stop(); } catch (e) {}
      state.recognition = null;
    }
    state.listening = false;
  }

  function syncNavLayer() {
    if (!global.OneoraNav) return;
    if (state.activeTemplateId) {
      if (typeof global.OneoraNav.pushLayer === "function") {
        global.OneoraNav.pushLayer("oneora-letters-editor", function () {
          closeEditor(true);
        });
      }
    } else if (typeof global.OneoraNav.popLayer === "function") {
      try { global.OneoraNav.popLayer("oneora-letters-editor", { silent: true }); } catch (e) {}
    }
  }

  function openTemplate(tplId) {
    var tpl = getTemplate(tplId);
    if (!tpl) return;
    stopVoice();
    var prof = loadProfile();
    state.activeTemplateId = tpl.id;
    state.editMode = false;
    state.customDirty = false;
    state.customText = "";
    state.formValues = {
      name: prof.name || "",
      address: prof.address || "",
      date: todayDisplay(),
      phone: prof.phone || "",
      office: (tpl.defaultOffice && (tpl.defaultOffice[state.lang] || tpl.defaultOffice.en)) || ""
    };
    if (Array.isArray(tpl.fields)) {
      tpl.fields.forEach(function (f) {
        state.formValues[f.key] = "";
      });
    }
    syncNavLayer();
    renderView();
    scrollContainerTop();
  }

  function closeEditor(fromNav) {
    stopVoice();
    state.activeTemplateId = null;
    state.editMode = false;
    state.customDirty = false;
    state.customText = "";
    if (!fromNav) syncNavLayer();
    renderView();
    scrollContainerTop();
  }

  function scrollContainerTop() {
    var scroller = document.getElementById("oneoraVoiceHelperTool");
    if (scroller) scroller.scrollTop = 0;
    try { global.scrollTo(0, 0); } catch (e) {}
  }

  function safeFilename(tpl, ext) {
    var raw = (tpl && tpl.id) ? tpl.id : "letter";
    return "ONEORA_" + String(raw).replace(/[^a-zA-Z0-9_-]+/g, "_") + "_" + todayFileStamp() + "." + ext;
  }

  function triggerDownload(blob, filename) {
    if (global.utils && typeof global.utils.downloadBlob === "function") {
      global.utils.downloadBlob(blob, filename);
      return;
    }
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
  }

  function xmlEsc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&apos;");
  }

  async function buildPdfBlob(tpl, bodyText) {
    if (global.OneoraLoader && typeof global.OneoraLoader.load === "function") {
      await global.OneoraLoader.load("pdflib");
    }
    if (!global.PDFLib) throw new Error("Offline PDF engine unavailable");

    var pageW = 1240;
    var pageH = 1754;
    var marginX = 96;
    var marginY = 104;
    var bottomPad = 110;
    var maxLineW = pageW - marginX * 2;
    var lineH = 42;
    var fontSpec = '500 25px "Noto Sans Bengali", "Noto Sans Devanagari", "Plus Jakarta Sans", "Nirmala UI", system-ui, sans-serif';
    var footerFont = '500 17px "Plus Jakarta Sans", "Noto Sans Bengali", "Noto Sans Devanagari", system-ui, sans-serif';

    var measureCanvas = document.createElement("canvas");
    var mctx = measureCanvas.getContext("2d");
    mctx.font = fontSpec;

    var rawLines = String(bodyText || "").replace(/\r\n/g, "\n").split("\n");
    var wrapped = [];
    for (var i = 0; i < rawLines.length; i++) {
      var line = rawLines[i];
      if (!line.trim()) {
        wrapped.push("");
        continue;
      }
      var words = line.split(/\s+/);
      var cur = "";
      for (var w = 0; w < words.length; w++) {
        var next = cur ? cur + " " + words[w] : words[w];
        if (mctx.measureText(next).width > maxLineW && cur) {
          wrapped.push(cur);
          cur = words[w];
        } else {
          cur = next;
        }
      }
      if (cur) wrapped.push(cur);
    }

    var linesPerPage = Math.max(10, Math.floor((pageH - marginY - bottomPad) / lineH));
    var totalPages = Math.max(1, Math.ceil(wrapped.length / linesPerPage));
    var pdfDoc = await global.PDFLib.PDFDocument.create();
    var disclaimerLine = t("footerDraftNote");

    for (var pg = 0; pg < totalPages; pg++) {
      var canvas = document.createElement("canvas");
      canvas.width = pageW;
      canvas.height = pageH;
      var ctx = canvas.getContext("2d");
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, pageW, pageH);

      // Subtle hairline top rule
      ctx.fillStyle = "#EAE4F2";
      ctx.fillRect(marginX, 64, maxLineW, 2);

      ctx.fillStyle = "#1E1B24";
      ctx.font = fontSpec;
      ctx.textBaseline = "top";
      var slice = wrapped.slice(pg * linesPerPage, (pg + 1) * linesPerPage);
      var y = marginY;
      for (var k = 0; k < slice.length; k++) {
        if (slice[k]) ctx.fillText(slice[k], marginX, y);
        y += lineH;
      }

      // Footer
      ctx.fillStyle = "#EAE4F2";
      ctx.fillRect(marginX, pageH - 80, maxLineW, 1.5);
      ctx.fillStyle = "#6E657E";
      ctx.font = footerFont;
      ctx.fillText(disclaimerLine, marginX, pageH - 60);
      var pgLabel = (pg + 1) + " / " + totalPages;
      var pgW = ctx.measureText(pgLabel).width;
      ctx.fillText(pgLabel, pageW - marginX - pgW, pageH - 60);

      var dataUrl = canvas.toDataURL("image/jpeg", 0.9);
      var bin = atob(dataUrl.split(",")[1]);
      var bytes = new Uint8Array(bin.length);
      for (var b = 0; b < bin.length; b++) bytes[b] = bin.charCodeAt(b);
      var img = await pdfDoc.embedJpg(bytes);
      var page = pdfDoc.addPage([595.28, 841.89]);
      page.drawImage(img, { x: 0, y: 0, width: 595.28, height: 841.89 });
    }

    var outBytes = await pdfDoc.save();
    return new Blob([outBytes], { type: "application/pdf" });
  }

  async function buildDocxBlob(tpl, bodyText) {
    if (global.OneoraLoader && typeof global.OneoraLoader.load === "function") {
      await global.OneoraLoader.load("jszip");
    }
    if (!global.JSZip) throw new Error("Offline DOCX engine unavailable");

    var zip = new global.JSZip();
    var lines = String(bodyText || "").replace(/\r\n/g, "\n").split("\n");
    var fontName = state.lang === "bn" ? "Noto Sans Bengali" : (state.lang === "hi" ? "Noto Sans Devanagari" : "Calibri");
    var paras = lines.map(function (ln) {
      if (!ln) {
        return '<w:p><w:pPr><w:spacing w:after="100"/></w:pPr></w:p>';
      }
      return (
        '<w:p><w:pPr><w:spacing w:after="80" w:line="276" w:lineRule="auto"/></w:pPr>' +
        '<w:r><w:rPr><w:rFonts w:ascii="' + xmlEsc(fontName) + '" w:hAnsi="' + xmlEsc(fontName) + '" w:cs="' + xmlEsc(fontName) + '"/>' +
        '<w:sz w:val="22"/><w:szCs w:val="22"/></w:rPr>' +
        '<w:t xml:space="preserve">' + xmlEsc(ln) + "</w:t></w:r></w:p>"
      );
    });
    paras.push(
      '<w:p><w:pPr><w:spacing w:before="240"/></w:pPr>' +
      '<w:r><w:rPr><w:i/><w:color w:val="666666"/><w:sz w:val="18"/><w:szCs w:val="18"/></w:rPr>' +
      '<w:t xml:space="preserve">' + xmlEsc(t("footerDraftNote")) + "</w:t></w:r></w:p>"
    );

    var docXml =
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">' +
      "<w:body>" + paras.join("") +
      '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134"/></w:sectPr>' +
      "</w:body></w:document>";

    var contentTypes =
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
      '<Default Extension="xml" ContentType="application/xml"/>' +
      '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>' +
      "</Types>";

    var rels =
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>' +
      "</Relationships>";

    zip.file("[Content_Types].xml", contentTypes);
    zip.file("_rels/.rels", rels);
    zip.file("word/document.xml", docXml);

    return zip.generateAsync({
      type: "blob",
      mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    });
  }

  async function copyText(text) {
    try {
      if (global.navigator && global.navigator.clipboard && global.navigator.clipboard.writeText) {
        await global.navigator.clipboard.writeText(text);
        return true;
      }
    } catch (e) {}
    try {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      var ok = document.execCommand("copy");
      ta.remove();
      return Boolean(ok);
    } catch (e) {
      return false;
    }
  }

  async function handleAction(action, tpl) {
    if (!tpl || state.busyAction) return;
    haptic(10);
    var bodyText = getActiveDraftText(tpl);
    if (!bodyText.trim()) return;

    if (action === "copy") {
      var ok = await copyText(bodyText);
      toast(t("actCopy"), ok ? t("copiedOk") : t("copiedFail"), ok ? "success" : "error");
      return;
    }

    if (action === "ai") {
      if (global.FEATURES && global.FEATURES.ai === true) {
        toast(t("aiBtn"), t("aiUpcomingMsg"), "info");
      } else {
        toast(t("aiUpcomingTitle"), t("aiUpcomingMsg"), "info");
      }
      return;
    }

    if (action === "voice") {
      toggleVoiceInput(tpl);
      return;
    }

    state.busyAction = action;
    updateActionBusyUi();
    try {
      if (action === "pdf") {
        var pdfBlob = await buildPdfBlob(tpl, bodyText);
        var pdfName = safeFilename(tpl, "pdf");
        triggerDownload(pdfBlob, pdfName);
        toast("PDF", t("pdfOk"), "success");
      } else if (action === "docx") {
        var docxBlob = await buildDocxBlob(tpl, bodyText);
        var docxName = safeFilename(tpl, "docx");
        triggerDownload(docxBlob, docxName);
        toast("DOCX", t("docxOk"), "success");
      } else if (action === "save") {
        var saveBlob = await buildPdfBlob(tpl, bodyText);
        var saveName = safeFilename(tpl, "pdf");
        if (global.OneoraMyFiles && typeof global.OneoraMyFiles.recordFile === "function") {
          await global.OneoraMyFiles.recordFile(saveBlob, saveName, {
            mimeType: "application/pdf",
            toolId: "oneoraVoiceHelperTool"
          });
          toast(t("actSave"), t("saveOk"), "success");
        } else {
          toast(t("actSave"), t("saveFail"), "error");
        }
      } else if (action === "share") {
        var shareTitle = (tpl.title && (tpl.title[state.lang] || tpl.title.en)) || t("pageTitle");
        var shared = false;
        if (global.navigator && typeof global.navigator.share === "function") {
          try {
            var sharePdf = await buildPdfBlob(tpl, bodyText);
            var shareFileObj = null;
            if (typeof File === "function") {
              shareFileObj = new File([sharePdf], safeFilename(tpl, "pdf"), { type: "application/pdf" });
            }
            if (shareFileObj && global.navigator.canShare && global.navigator.canShare({ files: [shareFileObj] })) {
              await global.navigator.share({ title: shareTitle, files: [shareFileObj] });
              shared = true;
            } else {
              await global.navigator.share({ title: shareTitle, text: bodyText });
              shared = true;
            }
          } catch (e) {
            if (e && e.name === "AbortError") {
              shared = true;
            }
          }
        }
        if (!shared) {
          var copied = await copyText(bodyText);
          toast(t("actShare"), copied ? t("shareCopied") : t("copiedFail"), copied ? "info" : "error");
        }
      }
    } catch (err) {
      toast(t("exportFail"), err && err.message ? err.message : t("exportFail"), "error");
    } finally {
      state.busyAction = "";
      updateActionBusyUi();
    }
  }

  function updateActionBusyUi() {
    if (!state.root) return;
    state.root.querySelectorAll("[data-ll-action]").forEach(function (btn) {
      var act = btn.getAttribute("data-ll-action");
      var busy = Boolean(state.busyAction);
      btn.disabled = busy;
      btn.classList.toggle("is-busy", busy && state.busyAction === act);
    });
  }

  function toggleVoiceInput(tpl) {
    if (state.listening) {
      stopVoice();
      renderView();
      return;
    }
    var SR = global.SpeechRecognition || global.webkitSpeechRecognition;
    if (!SR) {
      toast(t("voiceBtn"), t("voiceUnsupported"), "info");
      return;
    }
    try {
      var rec = new SR();
      rec.lang = state.lang === "bn" ? "bn-IN" : (state.lang === "hi" ? "hi-IN" : "en-IN");
      rec.continuous = false;
      rec.interimResults = false;
      rec.onresult = function (evt) {
        var spoken = "";
        if (evt && evt.results && evt.results.length) {
          for (var i = 0; i < evt.results.length; i++) {
            if (evt.results[i][0] && evt.results[i][0].transcript) {
              spoken += (spoken ? " " : "") + evt.results[i][0].transcript;
            }
          }
        }
        if (spoken.trim()) {
          if (!state.customDirty) {
            state.customText = resolveBody(tpl);
            state.customDirty = true;
          }
          state.customText = (state.customText.trim() ? state.customText.trimEnd() + "\n" : "") + spoken.trim();
          state.editMode = true;
        }
      };
      rec.onerror = function () {
        stopVoice();
        renderView();
      };
      rec.onend = function () {
        stopVoice();
        renderView();
      };
      state.recognition = rec;
      state.listening = true;
      rec.start();
      toast(t("voiceListening"), t("voiceStarted"), "info");
      renderView();
    } catch (e) {
      stopVoice();
      toast(t("voiceBtn"), t("voiceUnsupported"), "info");
    }
  }

  function renderLangSwitch() {
    var langs = [
      { id: "en", label: "English" },
      { id: "bn", label: "বাংলা" },
      { id: "hi", label: "हिन्दी" }
    ];
    return (
      '<div class="oneora-letters-lang-switch" role="tablist" aria-label="Language">' +
      langs.map(function (l) {
        var active = state.lang === l.id;
        return (
          '<button type="button" role="tab" aria-selected="' + (active ? "true" : "false") + '" data-ll-lang="' + l.id + '" class="oneora-letters-lang-btn' + (active ? " is-active" : "") + '">' +
          esc(l.label) +
          "</button>"
        );
      }).join("") +
      "</div>"
    );
  }

  function renderDisclaimer() {
    var text = (DATA_CACHE && DATA_CACHE.disclaimer && (DATA_CACHE.disclaimer[state.lang] || DATA_CACHE.disclaimer.en)) || t("footerDraftNote");
    return (
      '<div class="oneora-letters-disclaimer" role="note">' +
      '<svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/></svg>' +
      "<span>" + esc(text) + "</span>" +
      "</div>"
    );
  }

  function renderLibraryRowsHtml() {
    var filtered = filterTemplates();
    if (!filtered.length) {
      return (
        '<div class="oneora-letters-empty">' +
        '<p class="oneora-letters-empty-title">' + esc(t("emptyTitle")) + "</p>" +
        '<p class="oneora-letters-empty-hint">' + esc(t("emptyHint")) + "</p>" +
        '<button type="button" id="llResetFiltersBtn" class="oneora-letters-reset-btn">' + esc(t("resetFilters")) + "</button>" +
        "</div>"
      );
    }
    return filtered.map(function (tpl) {
      var cat = getCategory(tpl.cat);
      var tone = CAT_TONES[tpl.cat] || "tone-lavender";
      var title = (tpl.title && (tpl.title[state.lang] || tpl.title.en)) || "";
      var desc = (tpl.desc && (tpl.desc[state.lang] || tpl.desc.en)) || "";
      var iconName = cat ? cat.icon : "book";
      return (
        '<button type="button" data-ll-open="' + esc(tpl.id) + '" class="oneora-letters-row">' +
        '<span class="oneora-letters-row-icon ' + tone + '">' + getIconSvg(iconName, 18) + "</span>" +
        '<span class="oneora-letters-row-body">' +
        '<span class="oneora-letters-row-title">' + esc(title) + "</span>" +
        '<span class="oneora-letters-row-desc">' + esc(desc) + "</span>" +
        "</span>" +
        '<svg class="oneora-letters-row-chev" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>' +
        "</button>"
      );
    }).join("");
  }

  function renderLibraryHtml() {
    var totalCount = (DATA_CACHE && DATA_CACHE.templates) ? DATA_CACHE.templates.length : 0;
    var filtered = filterTemplates();
    var countText = filtered.length === 1 ? t("countOne") : t("countLabel").replace("{n}", String(filtered.length));
    var subText = t("pageSub").replace("{n}", String(totalCount));
    var cats = (DATA_CACHE && DATA_CACHE.categories) || [];

    var chipsHtml =
      '<button type="button" data-ll-cat="all" class="oneora-letters-chip' + (state.cat === "all" ? " is-active" : "") + '">' +
      esc(t("allCats")) +
      "</button>" +
      cats.map(function (c) {
        var active = state.cat === c.id;
        return (
          '<button type="button" data-ll-cat="' + esc(c.id) + '" class="oneora-letters-chip' + (active ? " is-active" : "") + '">' +
          esc(c[state.lang] || c.en) +
          "</button>"
        );
      }).join("");

    return (
      '<div class="oneora-letters-wrap" data-pastel-cat="india">' +
        '<div class="oneora-letters-head">' +
          '<div class="oneora-letters-head-text">' +
            '<h3 class="oneora-letters-title">' + esc(t("pageTitle")) + "</h3>" +
            '<p class="oneora-letters-sub">' + esc(subText) + "</p>" +
          "</div>" +
          renderLangSwitch() +
        "</div>" +
        '<div class="oneora-letters-search-wrap">' +
          '<svg class="oneora-letters-search-ico" xmlns="http://www.w3.org/2000/svg" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>' +
          '<input type="search" id="llSearchInput" class="oneora-letters-search-input" value="' + esc(state.query) + '" placeholder="' + esc(t("searchPlaceholder")) + '" autocomplete="off" />' +
          '<button type="button" id="llSearchClearBtn" class="oneora-letters-search-clear' + (state.query ? "" : " hidden") + '" aria-label="' + esc(t("clearSearch")) + '">✕</button>' +
        "</div>" +
        '<div class="oneora-letters-chips" role="tablist" aria-label="Categories">' + chipsHtml + "</div>" +
        renderDisclaimer() +
        '<div class="oneora-letters-meta-bar">' +
          '<span id="llCountText">' + esc(countText) + "</span>" +
        "</div>" +
        '<div id="llTemplateList" class="oneora-letters-list">' + renderLibraryRowsHtml() + "</div>" +
      "</div>"
    );
  }

  function renderEditorHtml(tpl) {
    var title = (tpl.title && (tpl.title[state.lang] || tpl.title.en)) || "";
    var desc = (tpl.desc && (tpl.desc[state.lang] || tpl.desc.en)) || "";
    var resolved = getActiveDraftText(tpl);
    var vals = state.formValues || {};
    var extraFields = Array.isArray(tpl.fields) ? tpl.fields : [];

    var extraHtml = extraFields.map(function (f) {
      var lbl = f[state.lang] || f.en || f.key;
      var ph = f.ph || lbl;
      return (
        '<label class="oneora-letters-field">' +
        "<span>" + esc(lbl) + "</span>" +
        '<input type="text" data-ll-field="' + esc(f.key) + '" value="' + esc(vals[f.key] || "") + '" placeholder="' + esc(ph) + '" />' +
        "</label>"
      );
    }).join("");

    return (
      '<div class="oneora-letters-wrap is-editor" data-pastel-cat="india">' +
        '<div class="oneora-letters-editor-top">' +
          '<button type="button" id="llBackBtn" class="oneora-subscreen-back">' +
            '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>' +
            "<span>" + esc(t("backToLib")) + "</span>" +
          "</button>" +
          renderLangSwitch() +
        "</div>" +
        '<div class="oneora-letters-editor-head">' +
          '<h3 class="oneora-letters-title">' + esc(title) + "</h3>" +
          '<p class="oneora-letters-sub">' + esc(desc) + "</p>" +
        "</div>" +
        renderDisclaimer() +
        '<div class="oneora-letters-card">' +
          '<div class="oneora-letters-card-title">' + esc(t("formTitle")) + "</div>" +
          '<div class="oneora-letters-form-grid">' +
            '<label class="oneora-letters-field"><span>' + esc(t("lblName")) + '</span><input type="text" data-ll-field="name" value="' + esc(vals.name || "") + '" placeholder="' + esc(t("phName")) + '" /></label>' +
            '<label class="oneora-letters-field"><span>' + esc(t("lblPhone")) + '</span><input type="tel" data-ll-field="phone" value="' + esc(vals.phone || "") + '" placeholder="' + esc(t("phPhone")) + '" /></label>' +
            '<label class="oneora-letters-field"><span>' + esc(t("lblDate")) + '</span><input type="text" data-ll-field="date" value="' + esc(vals.date || "") + '" placeholder="DD/MM/YYYY" /></label>' +
            '<label class="oneora-letters-field is-full"><span>' + esc(t("lblOffice")) + '</span><input type="text" data-ll-field="office" value="' + esc(vals.office || "") + '" placeholder="' + esc(t("phOffice")) + '" /></label>' +
            '<label class="oneora-letters-field is-full"><span>' + esc(t("lblAddress")) + '</span><input type="text" data-ll-field="address" value="' + esc(vals.address || "") + '" placeholder="' + esc(t("phAddress")) + '" /></label>' +
            extraHtml +
          "</div>" +
        "</div>" +
        '<div class="oneora-letters-card">' +
          '<div class="oneora-letters-preview-head">' +
            '<span class="oneora-letters-card-title">' + esc(t("previewTitle")) + "</span>" +
            '<div class="oneora-letters-tools-row">' +
              '<button type="button" data-ll-action="voice" class="oneora-letters-tool-btn' + (state.listening ? " is-listening" : "") + '">' +
                '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/></svg>' +
                "<span>" + esc(state.listening ? t("voiceStop") : t("voiceBtn")) + "</span>" +
              "</button>" +
              '<button type="button" data-ll-action="ai" class="oneora-letters-tool-btn is-ai">' +
                '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"/></svg>' +
                "<span>" + esc(t("aiBtn")) + "</span>" +
              "</button>" +
              '<button type="button" id="llEditToggleBtn" class="oneora-letters-tool-btn is-primary">' +
                esc(state.editMode ? t("doneEdit") : t("editToggle")) +
              "</button>" +
            "</div>" +
          "</div>" +
          (state.customDirty
            ? '<div class="oneora-letters-reset-row"><button type="button" id="llResetDraftBtn" class="oneora-letters-link-btn">' + esc(t("resetDraft")) + "</button></div>"
            : "") +
          (state.editMode
            ? '<textarea id="llDraftTextarea" class="oneora-letters-textarea" rows="14">' + esc(resolved) + "</textarea>"
            : '<div id="llLivePaper" class="oneora-letters-paper">' + esc(resolved) + "</div>") +
        "</div>" +
        '<div class="oneora-letters-action-bar">' +
          '<button type="button" data-ll-action="copy" class="oneora-letters-act-btn">' +
            '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>' +
            "<span>" + esc(t("actCopy")) + "</span>" +
          "</button>" +
          '<button type="button" data-ll-action="pdf" class="oneora-letters-act-btn is-accent">' +
            '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>' +
            "<span>" + esc(t("actPdf")) + "</span>" +
          "</button>" +
          '<button type="button" data-ll-action="docx" class="oneora-letters-act-btn">' +
            '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="13" y2="17"/></svg>' +
            "<span>" + esc(t("actDocx")) + "</span>" +
          "</button>" +
          '<button type="button" data-ll-action="share" class="oneora-letters-act-btn">' +
            '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>' +
            "<span>" + esc(t("actShare")) + "</span>" +
          "</button>" +
          '<button type="button" data-ll-action="save" class="oneora-letters-act-btn">' +
            '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/></svg>' +
            "<span>" + esc(t("actSave")) + "</span>" +
          "</button>" +
        "</div>" +
      "</div>"
    );
  }

  function bindCommonEvents(root) {
    root.querySelectorAll("[data-ll-lang]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var next = btn.getAttribute("data-ll-lang");
        if (!next || next === state.lang) return;
        haptic(8);
        var prevTpl = state.activeTemplateId ? getTemplate(state.activeTemplateId) : null;
        var prevDefault = prevTpl && prevTpl.defaultOffice ? (prevTpl.defaultOffice[state.lang] || prevTpl.defaultOffice.en) : "";
        state.lang = next;
        if (prevTpl && prevTpl.defaultOffice) {
          var curOffice = state.formValues.office || "";
          if (!curOffice || curOffice === prevDefault) {
            state.formValues.office = prevTpl.defaultOffice[next] || prevTpl.defaultOffice.en || "";
          }
        }
        renderView();
      });
    });
  }

  function bindLibraryEvents(root) {
    var searchInp = root.querySelector("#llSearchInput");
    var clearBtn = root.querySelector("#llSearchClearBtn");
    var listEl = root.querySelector("#llTemplateList");
    var countEl = root.querySelector("#llCountText");

    function updateRows() {
      var filtered = filterTemplates();
      if (countEl) {
        countEl.textContent = filtered.length === 1 ? t("countOne") : t("countLabel").replace("{n}", String(filtered.length));
      }
      if (clearBtn) clearBtn.classList.toggle("hidden", !state.query);
      if (listEl) {
        listEl.innerHTML = renderLibraryRowsHtml();
        bindRowClicks(listEl);
        var resetBtn = listEl.querySelector("#llResetFiltersBtn");
        if (resetBtn) {
          resetBtn.addEventListener("click", function () {
            state.query = "";
            state.cat = "all";
            renderView();
          });
        }
      }
    }

    function bindRowClicks(scope) {
      scope.querySelectorAll("[data-ll-open]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          haptic(8);
          openTemplate(btn.getAttribute("data-ll-open"));
        });
      });
    }

    if (searchInp) {
      searchInp.addEventListener("input", function () {
        state.query = searchInp.value || "";
        updateRows();
      });
    }
    if (clearBtn) {
      clearBtn.addEventListener("click", function () {
        state.query = "";
        if (searchInp) { searchInp.value = ""; searchInp.focus(); }
        updateRows();
      });
    }
    root.querySelectorAll("[data-ll-cat]").forEach(function (chip) {
      chip.addEventListener("click", function () {
        haptic(8);
        state.cat = chip.getAttribute("data-ll-cat") || "all";
        root.querySelectorAll("[data-ll-cat]").forEach(function (c) {
          c.classList.toggle("is-active", c.getAttribute("data-ll-cat") === state.cat);
        });
        updateRows();
      });
    });
    if (listEl) bindRowClicks(listEl);
    var resetBtn = root.querySelector("#llResetFiltersBtn");
    if (resetBtn) {
      resetBtn.addEventListener("click", function () {
        state.query = "";
        state.cat = "all";
        renderView();
      });
    }
  }

  function bindEditorEvents(root, tpl) {
    var backBtn = root.querySelector("#llBackBtn");
    if (backBtn) {
      backBtn.addEventListener("click", function () {
        haptic(8);
        closeEditor(false);
      });
    }

    root.querySelectorAll("[data-ll-field]").forEach(function (inp) {
      inp.addEventListener("input", function () {
        var key = inp.getAttribute("data-ll-field");
        state.formValues[key] = inp.value;
        if (key === "name" || key === "address" || key === "phone") {
          var profUpdate = {};
          profUpdate[key] = inp.value;
          saveProfile(profUpdate);
        }
        if (!state.customDirty) {
          var paper = root.querySelector("#llLivePaper");
          var ta = root.querySelector("#llDraftTextarea");
          var resolved = resolveBody(tpl);
          if (paper) paper.textContent = resolved;
          if (ta) ta.value = resolved;
        }
      });
    });

    var editToggle = root.querySelector("#llEditToggleBtn");
    if (editToggle) {
      editToggle.addEventListener("click", function () {
        haptic(8);
        if (!state.editMode && !state.customDirty) {
          state.customText = resolveBody(tpl);
        }
        state.editMode = !state.editMode;
        renderView();
      });
    }

    var ta = root.querySelector("#llDraftTextarea");
    if (ta) {
      ta.addEventListener("input", function () {
        state.customText = ta.value;
        state.customDirty = true;
      });
    }

    var resetDraft = root.querySelector("#llResetDraftBtn");
    if (resetDraft) {
      resetDraft.addEventListener("click", function () {
        haptic(8);
        state.customDirty = false;
        state.customText = "";
        renderView();
      });
    }

    root.querySelectorAll("[data-ll-action]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        handleAction(btn.getAttribute("data-ll-action"), tpl);
      });
    });
  }

  function renderView() {
    var root = state.root;
    if (!root) return;

    if (state.loading) {
      root.innerHTML =
        '<div class="oneora-letters-wrap" data-pastel-cat="india">' +
          '<div class="oneora-letters-loading">' +
            '<div class="oneora-letters-spinner" aria-hidden="true"></div>' +
            "<p>" + esc(t("loadingTitle")) + "</p>" +
          "</div>" +
        "</div>";
      return;
    }

    if (state.loadError || !DATA_CACHE) {
      root.innerHTML =
        '<div class="oneora-letters-wrap" data-pastel-cat="india">' +
          '<div class="oneora-letters-empty">' +
            '<p class="oneora-letters-empty-title">' + esc(t("loadErrTitle")) + "</p>" +
            '<p class="oneora-letters-empty-hint">' + esc(t("loadErrHint")) + "</p>" +
            '<button type="button" id="llRetryBtn" class="oneora-letters-reset-btn">' + esc(t("retryBtn")) + "</button>" +
          "</div>" +
        "</div>";
      var retryBtn = root.querySelector("#llRetryBtn");
      if (retryBtn) {
        retryBtn.addEventListener("click", function () {
          mount(root);
        });
      }
      return;
    }

    if (state.activeTemplateId) {
      var tpl = getTemplate(state.activeTemplateId);
      if (tpl) {
        root.innerHTML = renderEditorHtml(tpl);
        bindCommonEvents(root);
        bindEditorEvents(root, tpl);
        updateActionBusyUi();
        return;
      }
      state.activeTemplateId = null;
    }

    root.innerHTML = renderLibraryHtml();
    bindCommonEvents(root);
    bindLibraryEvents(root);
  }

  function mount(container, opts) {
    if (!container) return;
    state.root = container;
    if (!opts || !opts.keepLang) {
      state.lang = detectLang();
    }
    if (opts && opts.resetView) {
      state.activeTemplateId = null;
      state.editMode = false;
      state.customDirty = false;
      state.customText = "";
    }
    if (DATA_CACHE) {
      state.loading = false;
      state.loadError = "";
      renderView();
      return;
    }
    state.loading = true;
    state.loadError = "";
    renderView();
    loadData(false)
      .then(function () {
        if (state.root === container) renderView();
      })
      .catch(function () {
        if (state.root === container) renderView();
      });
  }

  function unmount() {
    stopVoice();
    syncNavLayer();
  }

  global.OneoraLettersLib = {
    mount: mount,
    unmount: unmount,
    openTemplate: openTemplate,
    closeEditor: closeEditor,
    buildPdfBlob: buildPdfBlob,
    buildDocxBlob: buildDocxBlob,
    isLoaded: function () { return Boolean(DATA_CACHE); },
    getCount: function () { return DATA_CACHE && DATA_CACHE.templates ? DATA_CACHE.templates.length : 0; },
    stopVoice: stopVoice
  };
})(window);
