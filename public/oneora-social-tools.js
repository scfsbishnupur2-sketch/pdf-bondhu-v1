(function(global) {
  "use strict";

  var STORE_KEY = "oneora_social_tools_v1";
  var MODAL_HOST_ID = "oneoraSocialModalHost";
  var RATE_LIMIT_MAX = 8;
  var RATE_LIMIT_WINDOW_MS = 60000;

  // Uses centralized window.OneoraConfig.getAiProxyUrl() (defined in oneora-config.js)

  var SOCIAL_TABS = [
    { id: "wa_direct", label: "Direct WhatsApp", bn: "ডিরেক্ট হোয়াটসঅ্যাপ", needsNet: false },
    { id: "social_img", label: "Social Image", bn: "সোশ্যাল ইমেজ", needsNet: false },
    { id: "ai_social", label: "AI Caption & Bio", bn: "ক্যাপশন ও বায়ো", needsNet: true }
  ];

  var COUNTRY_CODES = [
    { code: "91", label: "+91 India" },
    { code: "880", label: "+880 Bangladesh" },
    { code: "971", label: "+971 UAE" },
    { code: "966", label: "+966 Saudi" },
    { code: "1", label: "+1 US / Canada" },
    { code: "44", label: "+44 UK" },
    { code: "65", label: "+65 Singapore" },
    { code: "61", label: "+61 Australia" }
  ];

  var WA_TEMPLATES = [
    { label: "নমস্কার (BN)", text: "নমস্কার! আশা করি ভালো আছেন।" },
    { label: "Location (BN)", text: "দয়া করে আপনার লোকেশনটি এখানে পাঠান।" },
    { label: "Order Update", text: "Hello! Your order is ready. Please let us know a good time for delivery." },
    { label: "Payment Info", text: "Hello, sharing the payment details as requested. Thank you!" },
    { label: "Callback", text: "Hi, I tried calling you earlier. Please call back when free." }
  ];

  var IMAGE_PRESETS = [
    { id: "wa_dp", label: "WhatsApp DP", w: 640, h: 640, crop: true, desc: "640×640 (1:1)" },
    { id: "wa_status", label: "WA Status / Reel", w: 1080, h: 1920, crop: true, desc: "1080×1920 (9:16)" },
    { id: "ig_sq", label: "Instagram Post", w: 1080, h: 1080, crop: true, desc: "1080×1080 (1:1)" },
    { id: "ig_port", label: "IG Portrait", w: 1080, h: 1350, crop: true, desc: "1080×1350 (4:5)" },
    { id: "yt_thumb", label: "YouTube Thumb", w: 1280, h: 720, crop: true, desc: "1280×720 (16:9)" },
    { id: "fb_cover", label: "Facebook Cover", w: 1640, h: 624, crop: true, desc: "1640×624" },
    { id: "custom", label: "Keep Ratio", w: 1280, h: 0, crop: false, desc: "Max 1280px" }
  ];

  var SOCIAL_TILES = [
    {
      id: "wa_direct",
      title: "Direct WhatsApp",
      desc: "Message any number on WhatsApp without saving it.",
      bg: "#CFF3E2", fg: "#115E42",
      icon: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>'
    },
    {
      id: "social_img",
      title: "Social Image Cropper",
      desc: "Resize and compress photos for DP, Status & Reels.",
      bg: "#FFE7C2", fg: "#804800",
      icon: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg>'
    },
    {
      id: "ai_social",
      title: "Captions & Bios",
      desc: "Offline starter captions, bios & hashtag packs.",
      bg: "#EFEAFF", fg: "#5B3FD0",
      icon: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9h16"/><path d="M4 15h16"/><path d="M10 3 8 21"/><path d="M16 3l-2 18"/></svg>'
    }
  ];

  var state = {
    activeTab: "hub",
    waCountry: "91",
    waPhone: "",
    waLabel: "",
    waMsg: "",
    // Social image compressor state
    imgFile: null,
    imgDataUrl: "",
    imgOrigW: 0,
    imgOrigH: 0,
    imgOrigBytes: 0,
    imgSourceCanvas: null,
    imgPreset: "wa_dp",
    imgFitMode: "contain", // Default: "contain" (Fit - No Crop) | "cover" (Smart Crop)
    imgContainBg: "blur",  // "blur" (Soft Blurred Photo) | "solid" (Solid Colour)
    imgSolidColor: "#FFF7EE",
    imgCropZoom: 1,
    imgCropCx: 0.5,
    imgCropCy: 0.30,
    imgFaces: [],
    imgFaceStatus: "idle", // "idle" | "scanning" | "found" | "fallback"
    imgHasGps: false,
    imgGpsMeta: null,
    imgStripLocation: true,
    imgFormat: "image/jpeg",
    imgQuality: 82,
    imgTargetKb: 0,
    imgOutBlob: null,
    imgOutUrl: "",
    imgOutW: 0,
    imgOutH: 0,
    imgBusy: false,
    // AI Caption/Bio/Hashtag state
    aiPlatform: "Instagram",
    aiType: "All-in-One Pack",
    aiTone: "Friendly",
    aiLang: "bn",
    aiTopic: "",
    aiBusy: false,
    aiOutput: "",
    aiError: "",
    aiOfflineUsed: false,
    aiTimestamps: []
  };

  /* -------------------- Utilities (Strict ES2017) -------------------- */

  function tr(key, fallback) {
    if (global.OneoraI18n && typeof global.OneoraI18n.t === "function") {
      var val = global.OneoraI18n.t(key);
      if (val && val !== key) return val;
    }
    return fallback != null ? fallback : key;
  }

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function uid(prefix) {
    return (prefix || "soc") + "_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 6);
  }

  function formatBytes(bytes) {
    var b = Number(bytes || 0);
    if (b < 1024) return b + " B";
    if (b < 1048576) return (b / 1024).toFixed(1) + " KB";
    return (b / 1048576).toFixed(2) + " MB";
  }

  function notifyToast(title, msg, type) {
    if (global.utils && typeof global.utils.showToast === "function") {
      global.utils.showToast(title, msg, type || "info");
    }
  }

  function haptic(ms) {
    if (typeof global.oneoraHaptic === "function") {
      global.oneoraHaptic(ms || 8);
    } else if (global.OneoraCapabilities && typeof global.OneoraCapabilities.vibrate === "function") {
      global.OneoraCapabilities.vibrate(ms || 8);
    }
  }

  function copyText(text, label) {
    if (global.OneoraCapabilities && typeof global.OneoraCapabilities.copyText === "function") {
      global.OneoraCapabilities.copyText(text);
    } else if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).catch(function() {});
    }
    notifyToast("Copied · কপি হয়েছে", (label || "Text") + " copied to clipboard.", "success");
  }

  function cleanDigits(str) {
    return String(str || "").replace(/\D+/g, "");
  }

  function buildFullWaNumber(countryCode, rawPhone) {
    var cc = cleanDigits(countryCode || "91");
    var ph = cleanDigits(rawPhone || "");
    if (!ph) return "";
    if (ph.charAt(0) === "0") ph = ph.replace(/^0+/, "");
    if (ph.length > 10 && ph.indexOf(cc) === 0) return ph;
    return cc + ph;
  }

  function isAiFeatureEnabled() {
    if (global.OneoraConfig && typeof global.OneoraConfig.isAiEnabled === "function") {
      return global.OneoraConfig.isAiEnabled();
    }
    return Boolean(global.FEATURES && global.FEATURES.ai === true);
  }

  function getAiProxyUrl() {
    if (!isAiFeatureEnabled()) return "";
    if (global.OneoraConfig && typeof global.OneoraConfig.getAiProxyUrl === "function") {
      return global.OneoraConfig.getAiProxyUrl();
    }
    try {
      var custom = localStorage.getItem("oneora_ai_proxy_url");
      if (custom && /^https?:\/\//i.test(custom)) return custom;
    } catch (e) {}
    return "";
  }

  function isAiConfigured() {
    if (!isAiFeatureEnabled()) return false;
    if (global.OneoraConfig && typeof global.OneoraConfig.isAiConfigured === "function") {
      return global.OneoraConfig.isAiConfigured();
    }
    return Boolean(getAiProxyUrl());
  }

  function checkClientRateLimit() {
    var now = Date.now();
    state.aiTimestamps = state.aiTimestamps.filter(function(ts) {
      return now - ts < RATE_LIMIT_WINDOW_MS;
    });
    if (state.aiTimestamps.length >= RATE_LIMIT_MAX) {
      var waitSec = Math.ceil((RATE_LIMIT_WINDOW_MS - (now - state.aiTimestamps[0])) / 1000);
      return { ok: false, waitSec: Math.max(1, waitSec) };
    }
    state.aiTimestamps.push(now);
    return { ok: true, waitSec: 0 };
  }

  /* -------------------- IndexedDB Storage -------------------- */

  function defaultStore() {
    return {
      version: 1,
      recentWa: [],
      savedCaptions: [],
      updatedAtMs: Date.now()
    };
  }

  function loadStore() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (!raw) return defaultStore();
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return defaultStore();
      return {
        version: 1,
        recentWa: Array.isArray(parsed.recentWa) ? parsed.recentWa : [],
        savedCaptions: Array.isArray(parsed.savedCaptions) ? parsed.savedCaptions : [],
        updatedAtMs: Number(parsed.updatedAtMs || Date.now())
      };
    } catch (e) {
      return defaultStore();
    }
  }

  function saveStore(store) {
    var payload = {
      version: 1,
      recentWa: Array.isArray(store.recentWa) ? store.recentWa.slice(0, 15) : [],
      savedCaptions: Array.isArray(store.savedCaptions) ? store.savedCaptions.slice(0, 25) : [],
      updatedAtMs: Date.now()
    };
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(payload));
    } catch (e) {}
    if (global.OneoraDB && typeof global.OneoraDB.syncKeyToIndexedDb === "function") {
      global.OneoraDB.syncKeyToIndexedDb(STORE_KEY).catch(function() {});
    }
    try {
      document.dispatchEvent(new CustomEvent("oneora:socialchange"));
    } catch (e) {}
    return payload;
  }

  function recordRecentWa(country, phone, label, msg) {
    var digits = cleanDigits(phone);
    if (digits.length < 7) return;
    var st = loadStore();
    var full = buildFullWaNumber(country, digits);
    st.recentWa = st.recentWa.filter(function(item) { return item.full !== full; });
    st.recentWa.unshift({
      id: uid("wa"),
      country: country,
      phone: digits,
      full: full,
      label: String(label || "").trim().slice(0, 40),
      lastMsg: String(msg || "").trim().slice(0, 100),
      atMs: Date.now()
    });
    saveStore(st);
  }

  /* -------------------- Modal Host (QR & Result/Share Sheets) -------------------- */

  function getModalHost() {
    var host = document.getElementById(MODAL_HOST_ID);
    if (!host) {
      host = document.createElement("div");
      host.id = MODAL_HOST_ID;
      document.body.appendChild(host);
    }
    return host;
  }

  function closeModal() {
    var host = document.getElementById(MODAL_HOST_ID);
    if (host) host.innerHTML = "";
  }

  function openModal(title, subtitle, bodyHtml) {
    var host = getModalHost();
    host.innerHTML =
      '<div class="fixed inset-0 z-[112] flex items-end sm:items-center justify-center" role="dialog" aria-modal="true">' +
        '<div id="socModalBackdrop" class="absolute inset-0 bg-[#2B2236]/55 dark:bg-black/75"></div>' +
        '<div class="relative z-10 w-full max-w-md bg-white dark:bg-[#221C2E] text-[#2B2236] dark:text-[#F5EEFF] rounded-t-[30px] sm:rounded-[30px] border border-[var(--oneora-border)] p-5 sm:p-6 shadow-2xl space-y-4 max-h-[88vh] overflow-y-auto animate-fade-in" style="padding-bottom: max(1.5rem, env(safe-area-inset-bottom));">' +
          '<div class="flex items-start justify-between gap-3">' +
            '<div class="min-w-0">' +
              (subtitle ? '<p class="text-[11px] font-extrabold uppercase tracking-wider text-[#804800] dark:text-[#FCD34D]">' + esc(subtitle) + "</p>" : "") +
              '<h3 class="text-lg font-extrabold leading-snug">' + esc(title) + "</h3>" +
            "</div>" +
            '<button type="button" id="socModalCloseBtn" aria-label="Close" class="w-11 h-11 rounded-full bg-[var(--oneora-bg)] font-extrabold inline-flex items-center justify-center shrink-0">✕</button>' +
          "</div>" +
          bodyHtml +
        "</div>" +
      "</div>";

    var bd = document.getElementById("socModalBackdrop");
    var cb = document.getElementById("socModalCloseBtn");
    if (bd) bd.addEventListener("click", closeModal);
    if (cb) cb.addEventListener("click", closeModal);
  }

  async function openWaQrModal(waUrl, displayPhone) {
    openModal(
      "WhatsApp Chat QR",
      "+" + displayPhone,
      '<div class="space-y-4 text-center">' +
        '<div id="socWaQrBox" class="w-56 h-56 mx-auto rounded-[22px] bg-white p-3 border border-black/10 flex items-center justify-center">' +
          '<span class="text-xs font-bold text-[#5C506B]">Generating QR...</span>' +
        "</div>" +
        '<p class="text-xs font-semibold text-[#5C506B] dark:text-[#C5B9DA] break-all">' + esc(waUrl) + "</p>" +
        '<button type="button" id="socQrCopyBtn" class="w-full py-3 rounded-full bg-[#5B3FD0] hover:bg-[#4A30B8] text-white text-xs font-extrabold min-h-[48px]">Copy WhatsApp Link</button>' +
      "</div>"
    );

    var copyBtn = document.getElementById("socQrCopyBtn");
    if (copyBtn) copyBtn.addEventListener("click", function() { copyText(waUrl, "WhatsApp link"); });

    try {
      if (global.OneoraLoader && typeof global.OneoraLoader.load === "function") {
        await global.OneoraLoader.load("qrcode");
      }
      var box = document.getElementById("socWaQrBox");
      if (box && global.QRCode) {
        box.innerHTML = "";
        new global.QRCode(box, {
          text: waUrl,
          width: 196,
          height: 196,
          colorDark: "#2B2236",
          colorLight: "#FFFFFF"
        });
      }
    } catch (e) {
      var b = document.getElementById("socWaQrBox");
      if (b) b.innerHTML = '<span class="text-xs font-bold text-[#8E1B3B]">Could not render QR offline.</span>';
    }
  }

  /* -------------------- 1. DIRECT WHATSAPP CHAT -------------------- */

  function renderWaDirectPanel(store) {
    var fullNum = buildFullWaNumber(state.waCountry, state.waPhone);
    var isValid = cleanDigits(state.waPhone).length >= 7;
    var waUrl = isValid
      ? "https://wa.me/" + encodeURIComponent(fullNum) + (state.waMsg.trim() ? "?text=" + encodeURIComponent(state.waMsg.trim()) : "")
      : "";

    var recentHtml = "";
    if (store.recentWa.length) {
      recentHtml =
        '<div class="pastel-stage3-card p-4 sm:p-5 space-y-2.5">' +
          '<div class="flex items-center justify-between">' +
            '<h4 class="text-sm font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">Recent Numbers · সাম্প্রতিক নম্বর</h4>' +
            '<button type="button" id="socWaClearRecentBtn" class="px-3 py-1.5 rounded-full bg-[#FFD6D6] dark:bg-[#3D212B] text-[#8E1B3B] dark:text-[#FDA4AF] text-xs font-extrabold min-h-[36px]">Clear</button>' +
          "</div>" +
          '<div class="space-y-2">' +
            store.recentWa.map(function(item) {
              return (
                '<div class="pastel-inset-tile p-3 flex items-center justify-between gap-2">' +
                  '<button type="button" data-wa-reuse="' + esc(item.id) + '" class="flex-1 min-w-0 text-left min-h-[44px]">' +
                    '<p class="text-xs sm:text-sm font-extrabold text-[#2B2236] dark:text-[#F5EEFF] tabular-nums truncate">+' + esc(item.full) + (item.label ? " · " + esc(item.label) : "") + "</p>" +
                    (item.lastMsg ? '<p class="text-[11px] font-medium text-[#5C506B] dark:text-[#C5B9DA] truncate">' + esc(item.lastMsg) + "</p>" : "") +
                  "</button>" +
                  '<a href="https://wa.me/' + encodeURIComponent(item.full) + '" target="_blank" rel="noopener noreferrer" class="px-3.5 py-2 rounded-full bg-[#CFF3E2] dark:bg-[#1B362E] text-[#115E42] dark:text-[#A7F3D0] text-xs font-extrabold min-h-[40px] inline-flex items-center">Chat</a>' +
                  '<button type="button" data-wa-del="' + esc(item.id) + '" aria-label="Remove" class="w-10 h-10 rounded-full bg-[#FFD6D6]/80 dark:bg-[#3D212B] text-[#8E1B3B] dark:text-[#FDA4AF] text-xs font-extrabold">✕</button>' +
                "</div>"
              );
            }).join("") +
          "</div>" +
        "</div>";
    }

    return (
      '<div class="space-y-4">' +
        '<div class="pastel-stage3-card p-5 space-y-4">' +
          '<div>' +
            '<p class="text-[11px] font-extrabold uppercase tracking-wider text-[#115E42] dark:text-[#6EE7B7]">Zero Contact Clutter · সেভ না করেই চ্যাট</p>' +
            '<h3 class="text-base sm:text-lg font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">Direct WhatsApp Chat</h3>' +
            '<p class="text-xs font-medium text-[#5C506B] dark:text-[#C5B9DA] mt-0.5">Message any phone number on WhatsApp without saving it to your phone contacts.</p>' +
          "</div>" +

          '<div class="grid grid-cols-1 sm:grid-cols-12 gap-2.5">' +
            '<div class="sm:col-span-4">' +
              '<label for="socWaCountry" class="block text-xs font-extrabold text-[#5C506B] dark:text-[#C5B9DA] mb-1">Country · দেশ</label>' +
              '<select id="socWaCountry" class="pastel-pill-input w-full text-xs font-extrabold">' +
                COUNTRY_CODES.map(function(c) {
                  return '<option value="' + c.code + '"' + (state.waCountry === c.code ? " selected" : "") + ">" + esc(c.label) + "</option>";
                }).join("") +
              "</select>" +
            "</div>" +
            '<div class="sm:col-span-5">' +
              '<label for="socWaPhone" class="block text-xs font-extrabold text-[#5C506B] dark:text-[#C5B9DA] mb-1">Mobile Number · মোবাইল নম্বর *</label>' +
              '<input type="tel" id="socWaPhone" value="' + esc(state.waPhone) + '" placeholder="e.g. 98765 43210" class="pastel-pill-input w-full text-sm font-extrabold tabular-nums" />' +
            "</div>" +
            '<div class="sm:col-span-3">' +
              '<label for="socWaLabel" class="block text-xs font-extrabold text-[#5C506B] dark:text-[#C5B9DA] mb-1">Label (Optional)</label>' +
              '<input type="text" id="socWaLabel" maxlength="40" value="' + esc(state.waLabel) + '" placeholder="e.g. Delivery" class="pastel-pill-input w-full text-xs font-semibold" />' +
            "</div>" +
          "</div>" +

          '<div class="space-y-2">' +
            '<label for="socWaMsg" class="block text-xs font-extrabold text-[#5C506B] dark:text-[#C5B9DA]">Prefilled Message · মেসেজ (Optional)</label>' +
            '<textarea id="socWaMsg" rows="3" maxlength="1000" placeholder="Type message or tap a quick template below..." class="pastel-pill-input w-full text-sm font-medium">' + esc(state.waMsg) + "</textarea>" +
            '<div class="flex flex-wrap gap-1.5">' +
              WA_TEMPLATES.map(function(t, idx) {
                return '<button type="button" data-wa-tpl="' + idx + '" class="px-3 py-1.5 rounded-full bg-[var(--oneora-bg)] text-xs font-bold min-h-[38px]">' + esc(t.label) + "</button>";
              }).join("") +
            "</div>" +
          "</div>" +

          '<div class="space-y-2.5 pt-1">' +
            (isValid
              ? '<a id="socWaOpenLink" href="' + esc(waUrl) + '" target="_blank" rel="noopener noreferrer" class="w-full flex items-center justify-center gap-2 py-3.5 px-5 rounded-full bg-[#15803D] hover:bg-[#166534] text-white text-sm font-extrabold min-h-[48px] shadow-sm transition">Open WhatsApp Chat · হোয়াটসঅ্যাপ খুলুন →</a>' +
                '<div class="grid grid-cols-2 gap-2.5">' +
                  '<button type="button" id="socWaCopyLinkBtn" class="py-3 px-4 rounded-full bg-[#FFE7C2] dark:bg-[#3D2E1D] text-[#5C3400] dark:text-[#FDE68A] text-xs font-extrabold min-h-[44px]">Copy wa.me Link</button>' +
                  '<button type="button" id="socWaQrBtn" class="py-3 px-4 rounded-full bg-[#E4D9FF] dark:bg-[#2D2347] text-[#3E26A0] dark:text-[#E4D9FF] text-xs font-extrabold min-h-[44px]">Generate Chat QR</button>' +
                "</div>"
              : '<button type="button" disabled class="w-full py-3.5 px-5 rounded-full bg-[#2B2236]/15 dark:bg-[#F5EEFF]/15 text-[#5C506B] dark:text-[#C5B9DA] text-xs sm:text-sm font-extrabold min-h-[48px] cursor-not-allowed">Enter at least 7 digits to open WhatsApp</button>') +
          "</div>" +
        "</div>" +
        recentHtml +
      "</div>"
    );
  }

  /* -------------------- 2. SOCIAL IMAGE COMPRESSOR & RESIZER -------------------- */

  var cropRebuildTimer = null;
  var faceDetectToken = 0;

  function clampNum(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function supportsCanvasFilter() {
    try {
      var c = document.createElement("canvas");
      var ctx = c.getContext("2d");
      return Boolean(ctx && typeof ctx.filter === "string");
    } catch (e) {
      return false;
    }
  }

  function parseJpegExifMeta(buf) {
    var out = { orientation: 1, hasGps: false, gps: null };
    try {
      if (!buf || buf.byteLength < 12) return out;
      var v = new DataView(buf);
      if (v.getUint16(0, false) !== 0xFFD8) return out;

      var off = 2;
      while (off + 4 < v.byteLength) {
        if (v.getUint8(off) !== 0xFF) break;
        var marker = v.getUint8(off + 1);
        if (marker === 0xDA || marker === 0xD9) break;
        if (marker === 0x00 || marker === 0x01 || (marker >= 0xD0 && marker <= 0xD7)) {
          off += 2;
          continue;
        }
        var segLen = v.getUint16(off + 2, false);
        if (segLen < 2 || off + 2 + segLen > v.byteLength) break;

        if (marker === 0xE1 && segLen >= 16) {
          var isExif = v.getUint32(off + 4, false) === 0x45786966 && v.getUint16(off + 8, false) === 0x0000;
          if (isExif) {
            var tiff = off + 10;
            var little = v.getUint16(tiff, false) === 0x4949;
            if (v.getUint16(tiff + 2, little) === 0x002A) {
              var ifd0Off = v.getUint32(tiff + 4, little);
              var ifd0Abs = tiff + ifd0Off;
              var gpsIfdAbs = 0;

              if (ifd0Abs + 2 <= v.byteLength) {
                var count = v.getUint16(ifd0Abs, little);
                for (var i = 0; i < count; i++) {
                  var ent = ifd0Abs + 2 + i * 12;
                  if (ent + 12 > v.byteLength) break;
                  var tag = v.getUint16(ent, little);
                  if (tag === 0x0112) {
                    var ori = v.getUint16(ent + 8, little);
                    if (ori >= 1 && ori <= 8) out.orientation = ori;
                  } else if (tag === 0x8825) {
                    gpsIfdAbs = tiff + v.getUint32(ent + 8, little);
                  }
                }
              }

              if (gpsIfdAbs > 0 && gpsIfdAbs + 2 <= v.byteLength) {
                var gCount = v.getUint16(gpsIfdAbs, little);
                var latRef = "N", lonRef = "E", altRef = 0;
                var latArr = null, lonArr = null, altVal = null;
                var readRat = function(byteOff) {
                  if (byteOff + 8 > v.byteLength) return 0;
                  var num = v.getUint32(byteOff, little);
                  var den = v.getUint32(byteOff + 4, little);
                  return den ? num / den : 0;
                };
                for (var j = 0; j < gCount; j++) {
                  var ge = gpsIfdAbs + 2 + j * 12;
                  if (ge + 12 > v.byteLength) break;
                  var gTag = v.getUint16(ge, little);
                  var gValCnt = v.getUint32(ge + 4, little);
                  var gValOff = tiff + v.getUint32(ge + 8, little);
                  if (gTag === 0x0001) latRef = String.fromCharCode(v.getUint8(ge + 8) || 78);
                  else if (gTag === 0x0003) lonRef = String.fromCharCode(v.getUint8(ge + 8) || 69);
                  else if (gTag === 0x0005) altRef = v.getUint8(ge + 8) || 0;
                  else if (gTag === 0x0002 && gValCnt >= 3) {
                    latArr = [readRat(gValOff), readRat(gValOff + 8), readRat(gValOff + 16)];
                  } else if (gTag === 0x0004 && gValCnt >= 3) {
                    lonArr = [readRat(gValOff), readRat(gValOff + 8), readRat(gValOff + 16)];
                  } else if (gTag === 0x0006 && gValCnt >= 1) {
                    altVal = readRat(gValOff);
                  }
                }
                if (latArr && lonArr) {
                  var dLat = latArr[0] + latArr[1] / 60 + latArr[2] / 3600;
                  var dLon = lonArr[0] + lonArr[1] / 60 + lonArr[2] / 3600;
                  if (latRef.toUpperCase() === "S") dLat = -dLat;
                  if (lonRef.toUpperCase() === "W") dLon = -dLon;
                  if (isFinite(dLat) && isFinite(dLon)) {
                    out.hasGps = true;
                    out.gps = {
                      lat: dLat,
                      lon: dLon,
                      alt: altVal != null && isFinite(altVal) ? (altRef === 1 ? -altVal : altVal) : null
                    };
                  }
                }
              }
            }
          }
          break;
        }
        off += 2 + segLen;
      }
    } catch (e) {}
    return out;
  }

  function applyExifOrientationToCanvas(sourceEl, orientation, maxEdge) {
    var rawW = sourceEl.naturalWidth || sourceEl.videoWidth || sourceEl.width || 1;
    var rawH = sourceEl.naturalHeight || sourceEl.videoHeight || sourceEl.height || 1;
    var cap = maxEdge || 3200;
    var scale = Math.min(1, cap / Math.max(rawW, rawH));
    var w = Math.max(1, Math.round(rawW * scale));
    var h = Math.max(1, Math.round(rawH * scale));
    var swapped = orientation >= 5 && orientation <= 8;

    var canvas = document.createElement("canvas");
    canvas.width = swapped ? h : w;
    canvas.height = swapped ? w : h;
    var ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";

    ctx.save();
    switch (orientation) {
      case 2: ctx.translate(w, 0); ctx.scale(-1, 1); break;
      case 3: ctx.translate(w, h); ctx.rotate(Math.PI); break;
      case 4: ctx.translate(0, h); ctx.scale(1, -1); break;
      case 5: ctx.rotate(0.5 * Math.PI); ctx.scale(1, -1); break;
      case 6: ctx.rotate(0.5 * Math.PI); ctx.translate(0, -h); break;
      case 7: ctx.rotate(0.5 * Math.PI); ctx.translate(w, -h); ctx.scale(-1, 1); break;
      case 8: ctx.rotate(-0.5 * Math.PI); ctx.translate(-w, 0); break;
      default: break;
    }
    ctx.drawImage(sourceEl, 0, 0, w, h);
    ctx.restore();
    return canvas;
  }

  async function decodeFileWithOrientation(file, orientation) {
    var maxDim = (global.OneoraCapabilities && global.OneoraCapabilities.isLowRam) ? 2048 : 3200;

    if (typeof createImageBitmap === "function") {
      try {
        var bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
        if (bmp && bmp.width > 0 && bmp.height > 0) {
          var s = Math.min(1, maxDim / Math.max(bmp.width, bmp.height));
          var cw = Math.max(1, Math.round(bmp.width * s));
          var ch = Math.max(1, Math.round(bmp.height * s));
          var c = document.createElement("canvas");
          c.width = cw;
          c.height = ch;
          var ctx = c.getContext("2d");
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = "high";
          ctx.drawImage(bmp, 0, 0, cw, ch);
          try { bmp.close(); } catch (eClose) {}
          return c;
        }
      } catch (eBmp) {}
    }

    var imgUrl = URL.createObjectURL(file);
    try {
      var img = await new Promise(function(resolve, reject) {
        var el = new Image();
        el.onload = function() { resolve(el); };
        el.onerror = function() { reject(new Error("Could not decode image")); };
        el.src = imgUrl;
      });
      return applyExifOrientationToCanvas(img, orientation || 1, maxDim);
    } finally {
      try { URL.revokeObjectURL(imgUrl); } catch (eRev) {}
    }
  }

  function dataUrlToBlob(dataUrl, mime) {
    var parts = String(dataUrl || "").split(",");
    var bin = atob(parts[1] || "");
    var arr = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return new Blob([arr], { type: mime || "image/jpeg" });
  }

  function injectGpsIntoJpegBlobIfNeeded(blob, mime, stripLocation, gpsMeta) {
    if (stripLocation || !gpsMeta || mime !== "image/jpeg" || !blob) {
      return Promise.resolve(blob);
    }
    if (!global.OneoraCamTools || typeof global.OneoraCamTools.injectGpsExifIntoJpeg !== "function") {
      return Promise.resolve(blob);
    }
    return new Promise(function(resolve) {
      var reader = new FileReader();
      reader.onload = function() {
        try {
          var stamped = global.OneoraCamTools.injectGpsExifIntoJpeg(String(reader.result || ""), {
            lat: gpsMeta.lat,
            lon: gpsMeta.lon,
            alt: gpsMeta.alt
          });
          resolve(dataUrlToBlob(stamped, "image/jpeg"));
        } catch (e) {
          resolve(blob);
        }
      };
      reader.onerror = function() { resolve(blob); };
      reader.readAsDataURL(blob);
    });
  }

  function getPresetById(id) {
    return IMAGE_PRESETS.find(function(p) { return p.id === id; }) || IMAGE_PRESETS[0];
  }

  function getPresetLabel(p) {
    var map = {
      wa_dp: "socImgPresetWaDp",
      wa_status: "socImgPresetWaStatus",
      ig_sq: "socImgPresetIgSq",
      ig_port: "socImgPresetIgPort",
      yt_thumb: "socImgPresetYtThumb",
      fb_cover: "socImgPresetFbCover",
      custom: "socImgPresetCustom"
    };
    return tr(map[p.id] || "", p.label);
  }

  function getEffectiveTargetDimensions() {
    var preset = getPresetById(state.imgPreset);
    var w = state.imgOrigW || 1080;
    var h = state.imgOrigH || 1080;
    if (!preset.crop || preset.h === 0) {
      var sc = Math.min(1, preset.w / Math.max(w, h));
      return {
        preset: preset,
        targetW: Math.max(1, Math.round(w * sc)),
        targetH: Math.max(1, Math.round(h * sc)),
        canCrop: false
      };
    }
    return {
      preset: preset,
      targetW: preset.w,
      targetH: preset.h,
      canCrop: true
    };
  }

  function computeNormalizedCropRect(srcW, srcH, targetW, targetH, zoomVal, cxVal, cyVal) {
    var srcAspect = (srcW || 1) / (srcH || 1);
    var dstAspect = (targetW || 1) / (targetH || 1);
    var baseW = 1;
    var baseH = 1;
    if (srcAspect > dstAspect) {
      baseH = 1;
      baseW = dstAspect / srcAspect;
    } else {
      baseW = 1;
      baseH = srcAspect / dstAspect;
    }
    var zoom = clampNum(Number(zoomVal || 1), 1, 3.0);
    var cw = clampNum(baseW / zoom, 0.08, 1);
    var ch = clampNum(baseH / zoom, 0.08, 1);
    var cx = clampNum(cxVal == null ? 0.5 : cxVal, cw / 2, 1 - cw / 2);
    var cy = clampNum(cyVal == null ? 0.30 : cyVal, ch / 2, 1 - ch / 2);
    return {
      cw: cw,
      ch: ch,
      cx: cx,
      cy: cy,
      left: cx - cw / 2,
      top: cy - ch / 2,
      right: cx + cw / 2,
      bottom: cy + ch / 2,
      zoom: zoom
    };
  }

  function computeSmartCropDefaults() {
    var dim = getEffectiveTargetDimensions();
    var rect = computeNormalizedCropRect(state.imgOrigW, state.imgOrigH, dim.targetW, dim.targetH, 1, 0.5, 0.30);
    state.imgCropZoom = 1;

    if (!state.imgFaces || !state.imgFaces.length) {
      // Fallback when no face detected: bias crop toward the upper third
      state.imgCropCx = rect.cx;
      state.imgCropCy = clampNum(0.30, rect.ch / 2, 1 - rect.ch / 2);
      return;
    }

    var minX = 1, minY = 1, maxX = 0, maxY = 0;
    for (var i = 0; i < state.imgFaces.length; i++) {
      var f = state.imgFaces[i];
      var headTop = Math.max(0, f.y - f.h * 0.45); // Generous forehead/hair clearance
      var chinBot = Math.min(1, f.y + f.h * 1.20);
      var sidePad = f.w * 0.18;
      if (f.x - sidePad < minX) minX = Math.max(0, f.x - sidePad);
      if (headTop < minY) minY = headTop;
      if (f.x + f.w + sidePad > maxX) maxX = Math.min(1, f.x + f.w + sidePad);
      if (chinBot > maxY) maxY = chinBot;
    }

    var faceCenterX = (minX + maxX) / 2;
    var faceCenterY = (minY + maxY) / 2;
    var cx = clampNum(faceCenterX, rect.cw / 2, 1 - rect.cw / 2);
    var cy = clampNum(faceCenterY, rect.ch / 2, 1 - rect.ch / 2);

    // Priority guarantee: top of head must not be clipped by top crop edge
    if (minY < cy - rect.ch / 2) {
      cy = clampNum(minY + rect.ch / 2, rect.ch / 2, 1 - rect.ch / 2);
    }
    state.imgCropCx = cx;
    state.imgCropCy = cy;
  }

  function evaluateFacesCutStatus() {
    var faces = state.imgFaces || [];
    var dim = getEffectiveTargetDimensions();
    if (!faces.length || !dim.canCrop || state.imgFitMode !== "cover") {
      return { anyCut: false, cutFlags: [], rect: null };
    }

    var rect = computeNormalizedCropRect(
      state.imgOrigW,
      state.imgOrigH,
      dim.targetW,
      dim.targetH,
      state.imgCropZoom,
      state.imgCropCx,
      state.imgCropCy
    );
    var isCircleGuide = dim.preset.id === "wa_dp";
    var anyCut = false;
    var cutFlags = [];

    for (var i = 0; i < faces.length; i++) {
      var f = faces[i];
      var fx0 = f.x;
      var fy0 = Math.max(0, f.y - f.h * 0.25); // include top of hair/headroom
      var fx1 = f.x + f.w;
      var fy1 = Math.min(1, f.y + f.h * 0.96);

      var cutRect = (
        fx0 < rect.left - 0.008 ||
        fx1 > rect.right + 0.008 ||
        fy0 < rect.top - 0.008 ||
        fy1 > rect.bottom + 0.008
      );

      var cutCircle = false;
      if (!cutRect && isCircleGuide) {
        // Test center & mid-head points against inscribed circle of 1:1 DP
        var uxCenter = ((fx0 + fx1) / 2 - rect.cx) / (rect.cw / 2);
        var uyTop = (fy0 - rect.cy) / (rect.ch / 2);
        var uyMid = ((fy0 + fy1) / 2 - rect.cy) / (rect.ch / 2);
        var uxLeft = (fx0 - rect.cx) / (rect.cw / 2);
        var uxRight = (fx1 - rect.cx) / (rect.cw / 2);
        if (
          Math.hypot(uxCenter, uyTop) > 1.03 ||
          Math.hypot(uxLeft, uyMid) > 1.03 ||
          Math.hypot(uxRight, uyMid) > 1.03
        ) {
          cutCircle = true;
        }
      }

      var isThisCut = cutRect || cutCircle;
      if (isThisCut) anyCut = true;
      cutFlags.push(isThisCut);
    }

    return { anyCut: anyCut, cutFlags: cutFlags, rect: rect };
  }

  function renderBlurredBackground(ctx, sourceEl, targetW, targetH) {
    var srcW = sourceEl.width || sourceEl.naturalWidth || targetW;
    var srcH = sourceEl.height || sourceEl.naturalHeight || targetH;
    var covScale = Math.max(targetW / srcW, targetH / srcH);
    var dw = srcW * covScale * 1.16;
    var dh = srcH * covScale * 1.16;
    var dx = (targetW - dw) / 2;
    var dy = (targetH - dh) / 2;

    // Two-stage soft downscale + canvas blur ensures smooth Gaussian bokeh everywhere (even if ctx.filter unavailable)
    var blurCanvas = document.createElement("canvas");
    var bw = clampNum(Math.round(targetW * 0.16), 48, 220);
    var bh = clampNum(Math.round(targetH * 0.16), 48, 220);
    blurCanvas.width = bw;
    blurCanvas.height = bh;
    var bCtx = blurCanvas.getContext("2d");
    bCtx.imageSmoothingEnabled = true;
    bCtx.imageSmoothingQuality = "high";
    var bCov = Math.max(bw / srcW, bh / srcH);
    var bdw = srcW * bCov;
    var bdh = srcH * bCov;
    bCtx.drawImage(sourceEl, (bw - bdw) / 2, (bh - bdh) / 2, bdw, bdh);

    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    if (supportsCanvasFilter()) {
      var px = Math.max(12, Math.round(Math.min(targetW, targetH) * 0.035));
      ctx.filter = "blur(" + px + "px)";
      ctx.drawImage(sourceEl, dx, dy, dw, dh);
      ctx.filter = "none";
    } else {
      ctx.drawImage(blurCanvas, -targetW * 0.08, -targetH * 0.08, targetW * 1.16, targetH * 1.16);
    }
    ctx.fillStyle = "rgba(15, 16, 28, 0.18)";
    ctx.fillRect(0, 0, targetW, targetH);
    ctx.restore();
    blurCanvas.width = 0;
    blurCanvas.height = 0;
  }

  function renderFramePixels(ctx, sourceEl, targetW, targetH, dimInfo) {
    var srcW = sourceEl.width || sourceEl.naturalWidth || 1;
    var srcH = sourceEl.height || sourceEl.naturalHeight || 1;

    if (!dimInfo.canCrop || state.imgFitMode === "contain") {
      if (state.imgContainBg === "solid" || !dimInfo.canCrop) {
        ctx.fillStyle = state.imgSolidColor || "#FFF7EE";
        ctx.fillRect(0, 0, targetW, targetH);
      } else {
        renderBlurredBackground(ctx, sourceEl, targetW, targetH);
      }
      var fitScale = Math.min(targetW / srcW, targetH / srcH);
      var dw = srcW * fitScale;
      var dh = srcH * fitScale;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(sourceEl, (targetW - dw) / 2, (targetH - dh) / 2, dw, dh);
      return null;
    }

    var rect = computeNormalizedCropRect(srcW, srcH, targetW, targetH, state.imgCropZoom, state.imgCropCx, state.imgCropCy);
    state.imgCropCx = rect.cx;
    state.imgCropCy = rect.cy;
    var sx = rect.left * srcW;
    var sy = rect.top * srcH;
    var sw = rect.cw * srcW;
    var sh = rect.ch * srcH;
    ctx.fillStyle = state.imgSolidColor || "#FFF7EE";
    ctx.fillRect(0, 0, targetW, targetH);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(sourceEl, sx, sy, sw, sh, 0, 0, targetW, targetH);
    return rect;
  }

  function updateFaceWarningDom(cutEval) {
    var warnEl = document.getElementById("socImgFaceWarnBanner");
    var centerBtn = document.getElementById("socImgCenterFaceBtn");
    if (warnEl) {
      warnEl.classList.toggle("hidden", !cutEval.anyCut);
    }
    if (centerBtn) {
      centerBtn.classList.toggle("hidden", !(state.imgFaces && state.imgFaces.length && state.imgFitMode === "cover"));
    }
  }

  function drawInteractivePreviewCanvas() {
    var canvas = document.getElementById("socImgCropCanvas");
    var src = state.imgSourceCanvas;
    if (!canvas || !src) return;

    var dim = getEffectiveTargetDimensions();
    var parentW = canvas.parentElement && canvas.parentElement.clientWidth
      ? Math.max(160, canvas.parentElement.clientWidth - 4)
      : 300;
    var maxBox = Math.min(300, parentW);
    var ratio = dim.targetW / Math.max(1, dim.targetH);
    var dispW = ratio >= 1 ? maxBox : Math.max(130, Math.round(maxBox * ratio));
    var dispH = ratio >= 1 ? Math.max(130, Math.round(maxBox / ratio)) : maxBox;
    var dpr = Math.min(2, global.devicePixelRatio || 1);

    if (canvas.width !== Math.round(dispW * dpr) || canvas.height !== Math.round(dispH * dpr)) {
      canvas.width = Math.round(dispW * dpr);
      canvas.height = Math.round(dispH * dpr);
    }
    canvas.style.width = dispW + "px";
    canvas.style.height = dispH + "px";

    var ctx = canvas.getContext("2d");
    ctx.save();
    ctx.scale(dpr, dpr);
    var cropRect = renderFramePixels(ctx, src, dispW, dispH, dim);

    // Subtle face bounding-box overlay inside Crop preview so users see protected or cut faces clearly
    var cutEval = evaluateFacesCutStatus();
    if (cropRect && state.imgFaces && state.imgFaces.length) {
      for (var i = 0; i < state.imgFaces.length; i++) {
        var f = state.imgFaces[i];
        var x0 = ((f.x - cropRect.left) / cropRect.cw) * dispW;
        var y0 = ((f.y - cropRect.top) / cropRect.ch) * dispH;
        var fw = (f.w / cropRect.cw) * dispW;
        var fh = (f.h / cropRect.ch) * dispH;
        var isCut = Boolean(cutEval.cutFlags[i]);
        ctx.save();
        ctx.strokeStyle = isCut ? "#F59E0B" : "#34D399";
        ctx.lineWidth = isCut ? 2.2 : 1.6;
        ctx.setLineDash(isCut ? [5, 3] : [4, 3]);
        ctx.strokeRect(x0, y0, fw, fh);
        ctx.restore();
      }
    }

    // 1:1 DP Circular Guide overlay (WhatsApp DP safe circle)
    if (dim.preset.id === "wa_dp") {
      var rad = Math.min(dispW, dispH) * 0.485;
      var midX = dispW / 2;
      var midY = dispH / 2;
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, dispW, dispH);
      ctx.arc(midX, midY, rad, 0, Math.PI * 2, true);
      ctx.fillStyle = "rgba(15, 12, 26, 0.34)";
      ctx.fill("evenodd");

      ctx.beginPath();
      ctx.arc(midX, midY, rad, 0, Math.PI * 2);
      ctx.strokeStyle = cutEval.anyCut ? "#FBBF24" : "rgba(255, 255, 255, 0.92)";
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
    updateFaceWarningDom(cutEval);
  }

  function scheduleOutputRebuild(root) {
    clearTimeout(cropRebuildTimer);
    cropRebuildTimer = setTimeout(function() {
      processSocialImage(root, true);
    }, 240);
  }

  function syncFaceBadgeDom() {
    var badgeEl = document.getElementById("socImgFaceBadge");
    if (!badgeEl) return;
    if (state.imgFaceStatus === "scanning") {
      badgeEl.textContent = tr("socImgFaceScanning", "Scanning faces offline…");
    } else if (state.imgFaces.length > 1) {
      badgeEl.textContent = state.imgFaces.length + " " + tr("socImgFacesDetectedSuffix", "faces detected");
    } else if (state.imgFaces.length === 1) {
      badgeEl.textContent = tr("socImgFaceDetected", "Face detected & protected inside frame");
    } else {
      badgeEl.textContent = tr("socImgFaceFallback", "No clear face detected — upper-third framing used");
    }
    if (state.imgFaces.length) {
      badgeEl.className = "text-[10.5px] font-extrabold px-2.5 py-1 rounded-full bg-[#CFF3E2] dark:bg-[#1B362E] text-[#115E42] dark:text-[#A7F3D0]";
    } else {
      badgeEl.className = "text-[10.5px] font-extrabold px-2.5 py-1 rounded-full bg-white/80 dark:bg-[#221C2E] text-[#5C506B] dark:text-[#C5B9DA]";
    }
  }

  function runOfflineFaceScan(root) {
    var myToken = ++faceDetectToken;
    var src = state.imgSourceCanvas;
    if (!src || !global.OneoraPassportSeg || typeof global.OneoraPassportSeg.detectFaces !== "function") {
      state.imgFaces = [];
      state.imgFaceStatus = "fallback";
      computeSmartCropDefaults();
      syncFaceBadgeDom();
      drawInteractivePreviewCanvas();
      return;
    }

    state.imgFaceStatus = "scanning";
    syncFaceBadgeDom();

    global.OneoraPassportSeg.detectFaces(src).then(function(res) {
      if (myToken !== faceDetectToken) return;
      state.imgFaces = res && Array.isArray(res.faces) ? res.faces : [];
      state.imgFaceStatus = state.imgFaces.length ? "found" : "fallback";
      computeSmartCropDefaults();
      syncFaceBadgeDom();
      drawInteractivePreviewCanvas();
      if (state.imgFitMode === "cover") {
        processSocialImage(root, true);
      }
    }).catch(function() {
      if (myToken !== faceDetectToken) return;
      state.imgFaces = [];
      state.imgFaceStatus = "fallback";
      computeSmartCropDefaults();
      syncFaceBadgeDom();
      drawInteractivePreviewCanvas();
    });
  }

  function loadSocialImageFile(file, root) {
    if (!file || !file.type || file.type.indexOf("image/") !== 0) {
      notifyToast("Invalid File", "Please choose a JPG, PNG, or WebP image.", "error");
      return;
    }

    var abPromise = typeof file.arrayBuffer === "function"
      ? file.arrayBuffer().catch(function() { return null; })
      : Promise.resolve(null);

    abPromise.then(function(buf) {
      var exifMeta = parseJpegExifMeta(buf);
      state.imgHasGps = Boolean(exifMeta.hasGps);
      state.imgGpsMeta = exifMeta.gps || null;
      return decodeFileWithOrientation(file, exifMeta.orientation || 1);
    }).then(function(orientedCanvas) {
      if (!orientedCanvas || !orientedCanvas.width || !orientedCanvas.height) {
        throw new Error("Could not decode image");
      }
      state.imgFile = file;
      state.imgSourceCanvas = orientedCanvas;
      state.imgDataUrl = orientedCanvas.toDataURL("image/jpeg", 0.94);
      state.imgOrigW = orientedCanvas.width;
      state.imgOrigH = orientedCanvas.height;
      state.imgOrigBytes = file.size || 0;
      state.imgFaces = [];
      state.imgFaceStatus = "scanning";
      state.imgCropZoom = 1;
      state.imgCropCx = 0.5;
      state.imgCropCy = 0.30;

      if (state.imgOutUrl) {
        try { URL.revokeObjectURL(state.imgOutUrl); } catch (e) {}
      }
      state.imgOutBlob = null;
      state.imgOutUrl = "";

      render(root);
      drawInteractivePreviewCanvas();
      runOfflineFaceScan(root);
      processSocialImage(root, false);
    }).catch(function() {
      notifyToast("Image Error", "Could not decode this image file.", "error");
    });
  }

  function canvasToBlob(canvas, mime, quality) {
    return new Promise(function(resolve) {
      if (canvas.toBlob) {
        canvas.toBlob(function(blob) { resolve(blob); }, mime, quality);
      } else {
        resolve(dataUrlToBlob(canvas.toDataURL(mime, quality), mime));
      }
    });
  }

  async function processSocialImage(root, silentMode) {
    if (!state.imgSourceCanvas && !state.imgDataUrl) return;
    if (!silentMode) state.imgBusy = true;

    try {
      var src = state.imgSourceCanvas;
      if (!src) {
        src = await new Promise(function(resolve, reject) {
          var el = new Image();
          el.onload = function() { resolve(el); };
          el.onerror = function() { reject(new Error("Image load failed")); };
          el.src = state.imgDataUrl;
        });
      }

      var dim = getEffectiveTargetDimensions();
      var canvas = document.createElement("canvas");
      canvas.width = dim.targetW;
      canvas.height = dim.targetH;
      var ctx = canvas.getContext("2d");
      renderFramePixels(ctx, src, dim.targetW, dim.targetH, dim);

      var q = clampNum(Number(state.imgQuality || 82) / 100, 0.25, 0.96);
      var mime = state.imgFormat || "image/jpeg";
      var rawBlob = await canvasToBlob(canvas, mime, q);
      var blob = await injectGpsIntoJpegBlobIfNeeded(rawBlob, mime, state.imgStripLocation, state.imgGpsMeta);

      // Exact Target KB binary reduction (accounts for any optional retained EXIF bytes)
      var targetBytes = Number(state.imgTargetKb || 0) * 1024;
      if (targetBytes > 0 && blob && blob.size > targetBytes) {
        var low = 0.14;
        var high = q;
        var best = blob;
        for (var iter = 0; iter < 6; iter++) {
          var mid = (low + high) / 2;
          var candRaw = await canvasToBlob(canvas, mime, mid);
          var cand = await injectGpsIntoJpegBlobIfNeeded(candRaw, mime, state.imgStripLocation, state.imgGpsMeta);
          if (cand && cand.size <= targetBytes) {
            best = cand;
            low = mid;
          } else {
            high = mid;
          }
        }
        blob = best;
      }

      canvas.width = 0;
      canvas.height = 0;

      if (state.imgOutUrl) {
        try { URL.revokeObjectURL(state.imgOutUrl); } catch (e) {}
      }
      state.imgOutBlob = blob;
      state.imgOutUrl = blob ? URL.createObjectURL(blob) : "";
      state.imgOutW = dim.targetW;
      state.imgOutH = dim.targetH;
    } catch (err) {
      if (!silentMode) {
        notifyToast("Compression Failed", err && err.message ? err.message : "Could not process image.", "error");
      }
    } finally {
      state.imgBusy = false;
      if (silentMode) {
        updateOptimizedOutputSummaryDom();
      } else {
        render(root);
        drawInteractivePreviewCanvas();
      }
    }
  }

  function updateOptimizedOutputSummaryDom() {
    var img = document.getElementById("socImgOutPreview");
    var stat = document.getElementById("socImgOutStat");
    if (img && state.imgOutUrl) {
      img.src = state.imgOutUrl;
    }
    if (stat && state.imgOutBlob) {
      var savedPct = state.imgOrigBytes > 0
        ? Math.round((1 - state.imgOutBlob.size / state.imgOrigBytes) * 100)
        : 0;
      stat.textContent = state.imgOutW + "×" + state.imgOutH + " · " + formatBytes(state.imgOutBlob.size) +
        (savedPct > 0 ? " (" + tr("socImgSavedWord", "Saved") + " " + savedPct + "%)" : "");
    }
  }

  function renderSocialImgPanel() {
    var dim = getEffectiveTargetDimensions();
    var savedPct = state.imgOutBlob && state.imgOrigBytes > 0
      ? Math.round((1 - state.imgOutBlob.size / state.imgOrigBytes) * 100)
      : 0;
    var cutEval = evaluateFacesCutStatus();
    var faceStatusText = state.imgFaceStatus === "scanning"
      ? tr("socImgFaceScanning", "Scanning faces offline…")
      : state.imgFaces.length > 1
        ? (state.imgFaces.length + " " + tr("socImgFacesDetectedSuffix", "faces detected"))
        : state.imgFaces.length === 1
          ? tr("socImgFaceDetected", "Face detected & protected inside frame")
          : tr("socImgFaceFallback", "No clear face detected — upper-third framing used");

    return (
      '<div class="space-y-4">' +
        '<div class="pastel-stage3-card p-5 space-y-4">' +
          '<div>' +
            '<p class="text-[11px] font-extrabold uppercase tracking-wider text-[#804800] dark:text-[#FCD34D]">' + esc(tr("socImgOverline", "100% Offline · On-Device Image Optimizer")) + "</p>" +
            '<h3 class="text-base sm:text-lg font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">' + esc(tr("socImgTitle", "Social Image Compressor & Resizer")) + "</h3>" +
            '<p class="text-xs font-medium text-[#5C506B] dark:text-[#C5B9DA] mt-0.5">' + esc(tr("socImgDesc", "Resize & compress photos for WhatsApp DP, Status, Instagram, YouTube & Facebook without cutting faces or uploading anywhere.")) + "</p>" +
          "</div>" +

          '<label class="w-full cursor-pointer flex flex-col items-center justify-center gap-2 p-5 rounded-[24px] border-2 border-dashed border-[#804800]/35 bg-[#FFE7C2]/35 dark:bg-[#3D2E1D]/60 text-center min-h-[104px] hover:bg-[#FFE7C2]/55 transition">' +
            '<span class="w-11 h-11 rounded-[16px] bg-white dark:bg-[#221C2E] text-[#804800] dark:text-[#FCD34D] inline-flex items-center justify-center shadow-xs">' +
              '<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect width="18" height="18" x="3" y="3" rx="3"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/></svg>' +
            "</span>" +
            '<span class="text-xs sm:text-sm font-extrabold text-[#2B2236] dark:text-[#F5EEFF] break-all">' +
              (state.imgFile ? esc(state.imgFile.name) + " (" + state.imgOrigW + "×" + state.imgOrigH + " · " + formatBytes(state.imgOrigBytes) + ")" : esc(tr("socImgChoose", "Tap to choose photo"))) +
            "</span>" +
            '<span class="text-[11px] font-semibold text-[#5C506B] dark:text-[#C5B9DA]">' + esc(tr("socImgSubHint", "JPG, PNG, WebP · EXIF orientation preserved · Private offline")) + "</span>" +
            '<input type="file" id="socImgInput" accept="image/*" class="hidden" />' +
          "</label>" +

          '<div class="space-y-2">' +
            '<p class="text-xs font-extrabold text-[#5C506B] dark:text-[#C5B9DA]">' + esc(tr("socImgPresetsLabel", "Social Presets")) + "</p>" +
            '<div class="flex flex-wrap gap-1.5">' +
              IMAGE_PRESETS.map(function(p) {
                return '<button type="button" data-soc-preset="' + p.id + '" class="pastel-pill-tab ' + (state.imgPreset === p.id ? "is-active" : "") + '">' + esc(getPresetLabel(p)) + " (" + esc(p.desc) + ")</button>";
              }).join("") +
            "</div>" +
          "</div>" +

          (state.imgFile
            ? '<div class="p-4 rounded-[24px] bg-[var(--oneora-bg)] border border-[var(--oneora-border)] space-y-3">' +
                '<div class="flex flex-wrap items-center justify-between gap-2">' +
                  '<div class="text-xs font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">' + esc(tr("socImgCropPreviewTitle", "Live Crop & Frame Preview")) + ' <span class="text-[#5B3FD0] dark:text-[#CBBBFF] tabular-nums">(' + dim.targetW + '×' + dim.targetH + ')</span></div>' +
                  '<span id="socImgFaceBadge" class="text-[10.5px] font-extrabold px-2.5 py-1 rounded-full ' + (state.imgFaces.length ? 'bg-[#CFF3E2] dark:bg-[#1B362E] text-[#115E42] dark:text-[#A7F3D0]' : 'bg-white/80 dark:bg-[#221C2E] text-[#5C506B] dark:text-[#C5B9DA]') + '">' + esc(faceStatusText) + "</span>" +
                "</div>" +

                '<div class="flex flex-col items-center justify-center gap-2">' +
                  '<canvas id="socImgCropCanvas" class="rounded-[18px] border border-[var(--oneora-border)] shadow-md select-none ' + (dim.canCrop ? 'cursor-grab active:cursor-grabbing' : '') + '" style="touch-action:none;max-width:100%;"></canvas>' +
                  '<p class="text-[11px] font-semibold text-center text-[#5C506B] dark:text-[#C5B9DA]">' +
                    esc(state.imgFitMode === "contain" || !dim.canCrop ? tr("socImgCropHintFit", "Whole photo preserved inside the frame (nothing cropped).") : tr("socImgCropHintDrag", "Drag photo to pan · Use slider or pinch to zoom · Face kept inside.")) +
                  "</p>" +
                  (dim.preset.id === "wa_dp"
                    ? '<p class="text-[10.5px] font-bold text-center text-[#5B3FD0] dark:text-[#CBBBFF]">' + esc(tr("socImgCircleGuideNote", "1:1 DP Circular Guide shown (inner circle is visible on WhatsApp DP)")) + "</p>"
                    : "") +
                "</div>" +

                // Prominent Face-Cut Warning
                '<div id="socImgFaceWarnBanner" class="' + (cutEval.anyCut ? '' : 'hidden ') + 'rounded-2xl bg-amber-50 dark:bg-amber-950/55 border border-amber-300 dark:border-amber-700 p-3 space-y-2">' +
                  '<p class="text-xs font-extrabold text-amber-900 dark:text-amber-200 leading-snug">' + esc(tr("socImgFaceCutWarn", "Warning: A face or head would be cut by this crop! Drag inside the frame, zoom out, or switch to Fit (no crop).")) + "</p>" +
                  '<div class="flex flex-wrap gap-2">' +
                    '<button type="button" id="socImgWarnRecenterBtn" class="px-3 py-1.5 rounded-full bg-white dark:bg-[#221C2E] border border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200 text-[11px] font-extrabold min-h-[34px]">' + esc(tr("socImgRecenterFaceBtn", "Center on Face")) + "</button>" +
                    '<button type="button" id="socImgWarnFitBtn" class="px-3 py-1.5 rounded-full bg-amber-600 text-white text-[11px] font-extrabold min-h-[34px]">' + esc(tr("socImgSwitchFitBtn", "Switch to Fit (No Crop)")) + "</button>" +
                  "</div>" +
                "</div>" +

                // Interactive Zoom & Re-Center Controls
                (dim.canCrop
                  ? '<div class="space-y-2 pt-1">' +
                      '<div class="flex items-center justify-between gap-2 text-xs font-extrabold text-[#5C506B] dark:text-[#C5B9DA]">' +
                        '<span>' + esc(tr("socImgZoomLabel", "Zoom")) + ' · <span id="socImgZoomVal" class="tabular-nums">' + Number(state.imgCropZoom).toFixed(2) + '×</span></span>' +
                        '<div class="flex items-center gap-1.5">' +
                          '<button type="button" id="socImgCenterFaceBtn" class="' + (state.imgFaces.length && state.imgFitMode === "cover" ? '' : 'hidden ') + 'px-2.5 py-1 rounded-full bg-[#E4D9FF] dark:bg-[#2D2347] text-[#3E26A0] dark:text-[#E4D9FF] text-[10.5px] font-extrabold min-h-[30px]">' + esc(tr("socImgRecenterFaceBtn", "Center on Face")) + "</button>" +
                          '<button type="button" id="socImgResetCropBtn" class="px-2.5 py-1 rounded-full bg-white dark:bg-[#221C2E] border border-[var(--oneora-border)] text-[10.5px] font-extrabold min-h-[30px]">' + esc(tr("socImgResetCropBtn", "Reset Frame")) + "</button>" +
                        "</div>" +
                      "</div>" +
                      '<div class="flex items-center gap-2">' +
                        '<button type="button" id="socImgZoomOutBtn" aria-label="Zoom out" class="w-9 h-9 rounded-full bg-white dark:bg-[#221C2E] border border-[var(--oneora-border)] font-extrabold text-sm shrink-0">−</button>' +
                        '<input type="range" id="socImgZoomRange" min="1.0" max="3.0" step="0.05" value="' + Number(state.imgCropZoom).toFixed(2) + '" class="flex-1 accent-[#5B3FD0]" />' +
                        '<button type="button" id="socImgZoomInBtn" aria-label="Zoom in" class="w-9 h-9 rounded-full bg-white dark:bg-[#221C2E] border border-[var(--oneora-border)] font-extrabold text-sm shrink-0">+</button>' +
                      "</div>" +
                    "</div>"
                  : "") +
              "</div>"
            : "") +

          '<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">' +
            '<div>' +
              '<label for="socImgFit" class="block text-xs font-extrabold text-[#5C506B] dark:text-[#C5B9DA] mb-1">' + esc(tr("socImgFitModeLabel", "Framing Mode")) + "</label>" +
              '<select id="socImgFit" class="pastel-pill-input w-full text-xs font-bold">' +
                '<option value="contain"' + (state.imgFitMode === "contain" ? " selected" : "") + ">" + esc(tr("socImgFitContain", "Fit (No Crop)")) + "</option>" +
                '<option value="cover"' + (state.imgFitMode === "cover" ? " selected" : "") + ">" + esc(tr("socImgFitSmartCrop", "Smart Crop (Face-Aware)")) + "</option>" +
              "</select>" +
            "</div>" +
            (state.imgFitMode === "contain"
              ? '<div>' +
                  '<label for="socImgContainBg" class="block text-xs font-extrabold text-[#5C506B] dark:text-[#C5B9DA] mb-1">' + esc(tr("socImgBgStyleLabel", "Fit Background")) + "</label>" +
                  '<div class="flex items-center gap-2">' +
                    '<select id="socImgContainBg" class="pastel-pill-input flex-1 text-xs font-bold">' +
                      '<option value="blur"' + (state.imgContainBg === "blur" ? " selected" : "") + ">" + esc(tr("socImgBgBlur", "Soft Blur Photo")) + "</option>" +
                      '<option value="solid"' + (state.imgContainBg === "solid" ? " selected" : "") + ">" + esc(tr("socImgBgSolid", "Solid Colour")) + "</option>" +
                    "</select>" +
                    (state.imgContainBg === "solid"
                      ? '<input type="color" id="socImgSolidColor" value="' + esc(state.imgSolidColor) + '" aria-label="' + esc(tr("socImgSolidColorLabel", "Background Colour")) + '" class="w-11 h-11 rounded-xl border border-[var(--oneora-border)] bg-transparent cursor-pointer shrink-0 p-0.5" />'
                      : "") +
                  "</div>" +
                "</div>"
              : '<div>' +
                  '<label for="socImgFmt" class="block text-xs font-extrabold text-[#5C506B] dark:text-[#C5B9DA] mb-1">' + esc(tr("socImgFormatLabel", "Format")) + "</label>" +
                  '<select id="socImgFmt" class="pastel-pill-input w-full text-xs font-bold">' +
                    '<option value="image/jpeg"' + (state.imgFormat === "image/jpeg" ? " selected" : "") + ">JPG (Best Compatibility)</option>" +
                    '<option value="image/webp"' + (state.imgFormat === "image/webp" ? " selected" : "") + ">WebP (Smallest File)</option>" +
                  "</select>" +
                "</div>") +
          "</div>" +

          '<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">' +
            (state.imgFitMode === "contain"
              ? '<div>' +
                  '<label for="socImgFmt" class="block text-xs font-extrabold text-[#5C506B] dark:text-[#C5B9DA] mb-1">' + esc(tr("socImgFormatLabel", "Format")) + "</label>" +
                  '<select id="socImgFmt" class="pastel-pill-input w-full text-xs font-bold">' +
                    '<option value="image/jpeg"' + (state.imgFormat === "image/jpeg" ? " selected" : "") + ">JPG (Best Compatibility)</option>" +
                    '<option value="image/webp"' + (state.imgFormat === "image/webp" ? " selected" : "") + ">WebP (Smallest File)</option>" +
                  "</select>" +
                "</div>"
              : "") +
            '<div class="' + (state.imgFitMode === "cover" ? "sm:col-span-2" : "") + '">' +
              '<label for="socImgTargetKb" class="block text-xs font-extrabold text-[#5C506B] dark:text-[#C5B9DA] mb-1">' + esc(tr("socImgTargetKbLabel", "Exact Size Target")) + "</label>" +
              '<select id="socImgTargetKb" class="pastel-pill-input w-full text-xs font-bold">' +
                '<option value="0"' + (state.imgTargetKb === 0 ? " selected" : "") + ">" + esc(tr("socImgTargetAuto", "Auto (Use Quality Slider)")) + "</option>" +
                '<option value="50"' + (state.imgTargetKb === 50 ? " selected" : "") + ">" + esc(tr("socImgTargetUnder", "Under")) + " 50 KB</option>" +
                '<option value="100"' + (state.imgTargetKb === 100 ? " selected" : "") + ">" + esc(tr("socImgTargetUnder", "Under")) + " 100 KB</option>" +
                '<option value="200"' + (state.imgTargetKb === 200 ? " selected" : "") + ">" + esc(tr("socImgTargetUnder", "Under")) + " 200 KB</option>" +
                '<option value="500"' + (state.imgTargetKb === 500 ? " selected" : "") + ">" + esc(tr("socImgTargetUnder", "Under")) + " 500 KB</option>" +
              "</select>" +
            "</div>" +
          "</div>" +

          '<div class="space-y-1">' +
            '<div class="flex justify-between text-xs font-extrabold text-[#5C506B] dark:text-[#C5B9DA]"><span>' + esc(tr("socImgQualityLabel", "Quality")) + '</span><span class="tabular-nums">' + state.imgQuality + "%</span></div>" +
            '<input type="range" id="socImgQuality" min="35" max="95" value="' + state.imgQuality + '" class="w-full accent-[#5B3FD0]" />' +
          "</div>" +

          '<div class="rounded-2xl bg-[var(--oneora-bg)] border border-[var(--oneora-border)] px-3.5 py-2.5 flex items-center justify-between gap-3">' +
            '<div class="min-w-0">' +
              '<div class="text-xs font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">' + esc(tr("socImgRemoveLocLabel", "Remove GPS Location Metadata (Privacy)")) + "</div>" +
              '<div class="text-[10.5px] font-semibold text-[#5C506B] dark:text-[#C5B9DA]">' +
                esc(!state.imgStripLocation && state.imgHasGps ? tr("socImgKeepLocNote", "Location tags kept (JPG only). EXIF orientation is always applied cleanly.") : state.imgFile ? (state.imgHasGps ? tr("socImgLocDetected", "GPS location found in photo") : tr("socImgLocClean", "No GPS location tags found")) : tr("socImgSubHint", "JPG, PNG, WebP · EXIF orientation preserved · Private offline")) +
              "</div>" +
            "</div>" +
            '<input type="checkbox" id="socImgStripLocToggle" ' + (state.imgStripLocation ? "checked" : "") + ' class="w-5 h-5 accent-[#5B3FD0] shrink-0 cursor-pointer" />' +
          "</div>" +

          (state.imgFile
            ? '<button type="button" id="socImgApplyBtn" class="w-full py-3.5 rounded-full bg-[#5B3FD0] hover:bg-[#4A30B8] text-white text-xs sm:text-sm font-extrabold min-h-[48px] shadow-sm">' + esc(state.imgBusy ? tr("socImgCompressing", "Optimizing…") : tr("socImgCompressBtn", "Save / Update Output")) + "</button>"
            : "") +
        "</div>" +

        (state.imgOutBlob && state.imgOutUrl
          ? '<div class="pastel-stage3-card p-5 space-y-4 animate-fade-in">' +
              '<div class="flex flex-wrap items-center justify-between gap-2">' +
                '<div>' +
                  '<p class="text-[11px] font-extrabold uppercase tracking-wider text-[#115E42] dark:text-[#6EE7B7]">' + esc(tr("socImgReadyOverline", "Optimized Ready")) + "</p>" +
                  '<p id="socImgOutStat" class="text-sm font-extrabold text-[#2B2236] dark:text-[#F5EEFF] tabular-nums">' +
                    state.imgOutW + "×" + state.imgOutH + " · " + formatBytes(state.imgOutBlob.size) +
                    (savedPct > 0 ? " (" + esc(tr("socImgSavedWord", "Saved")) + " " + savedPct + "%)" : "") +
                  "</p>" +
                "</div>" +
                '<span class="px-3 py-1 rounded-full bg-[#CFF3E2] dark:bg-[#1B362E] text-[#115E42] dark:text-[#A7F3D0] text-xs font-extrabold tabular-nums">' + esc(tr("socImgWasWord", "Was")) + " " + formatBytes(state.imgOrigBytes) + "</span>" +
              "</div>" +
              '<div class="rounded-[22px] overflow-hidden bg-[#FFF7EE] dark:bg-[#17131F] border border-[var(--oneora-border)] flex items-center justify-center p-2 max-h-72">' +
                '<img id="socImgOutPreview" src="' + esc(state.imgOutUrl) + '" alt="Compressed preview" class="max-h-64 w-auto object-contain rounded-[16px]" />' +
              "</div>" +
              '<div class="grid grid-cols-2 gap-2.5">' +
                '<button type="button" id="socImgDownloadBtn" class="py-3 px-4 rounded-full bg-[#5B3FD0] hover:bg-[#4A30B8] text-white text-xs font-extrabold min-h-[48px] shadow-sm">' + esc(tr("socImgDownloadBtn", "Download")) + "</button>" +
                '<button type="button" id="socImgShareBtn" class="py-3 px-4 rounded-full bg-[#FFE7C2] dark:bg-[#3D2E1D] text-[#5C3400] dark:text-[#FDE68A] text-xs font-extrabold min-h-[48px]">' + esc(tr("socImgShareBtn", "Share")) + "</button>" +
              "</div>" +
            "</div>"
          : "") +
      "</div>"
    );
  }

  /* -------------------- 3. AI CAPTION, BIO & HASHTAG GENERATOR -------------------- */

  function buildOfflineStarterOutput(topic, platform, contentType, tone, lang) {
    var cleanTopic = String(topic || "my day").trim();
    var slug = cleanTopic.toLowerCase().replace(/[^a-z0-9]+/g, "").slice(0, 18) || "oneora";

    if (lang === "bn") {
      return [
        "✨ অফলাইন স্টার্টার আইডিয়া (" + platform + " · " + tone + "):",
        "",
        "📝 ক্যাপশন (Captions):",
        "1. " + cleanTopic + " — প্রতিটি ছোট্ট মুহূর্তেই লুকিয়ে থাকে বড় আনন্দ! ✨",
        "2. আজকের গল্পটা একটু আলাদা — " + cleanTopic + " 💛",
        "3. সরলতা আর ভালোবাসায় ভরা সময়: " + cleanTopic + "। আপনার কেমন লাগলো কমেন্টে জানান!",
        "",
        "👤 প্রোফাইল বায়ো (Bio):",
        "✨ " + cleanTopic + " প্রেমী | প্রতিদিন নতুন কিছু শেখার পথে | Kolkata · India",
        "",
        "#️⃣ হ্যাশট্যাগ (Hashtags):",
        "#Bangla #Kolkata #" + slug + " #BanglaCaption #DailyVibes #ONEORA #WestBengal #TrendingNow"
      ].join("\n");
    }

    if (lang === "banglish") {
      return [
        "✨ Offline Starter Pack (" + platform + " · " + tone + "):",
        "",
        "📝 Captions:",
        "1. " + cleanTopic + " — chhoto muhurto, boro hashi! ✨",
        "2. Ajker vibe ekdom alada: " + cleanTopic + " 💛",
        "3. Simple moments make the best memories — " + cleanTopic + "!",
        "",
        "👤 Bio:",
        "✨ Creating & exploring " + cleanTopic + " | Good vibes only | India",
        "",
        "#️⃣ Hashtags:",
        "#Banglish #KolkataVibes #" + slug + " #DesiVibes #DailyMood #TrendingIndia #InstaBangla"
      ].join("\n");
    }

    return [
      "✨ Offline Starter Pack (" + platform + " · " + tone + "):",
      "",
      "📝 Captions (" + contentType + "):",
      "1. Keeping it real with " + cleanTopic + " — small moments, big smiles. ✨",
      "2. Today's highlight: " + cleanTopic + ". Drop a 💛 if you feel this vibe!",
      "3. Built with passion & patience — " + cleanTopic + ".",
      "",
      "👤 Profile Bio:",
      "✨ " + cleanTopic + " | Sharing everyday stories & ideas | DM for collabs",
      "",
      "#️⃣ Hashtags:",
      "#" + slug + " #DailyVibes #IndiaCreators #Trending #GoodVibesOnly #ContentCreator #ExplorePage"
    ].join("\n");
  }

  async function runAiSocialGenerator(root) {
    if (!isAiFeatureEnabled()) {
      notifyToast("Upcoming — Coming Soon", "AI caption generation is coming soon. Use Offline Starter Templates right now!", "info");
      return;
    }
    var topic = String(state.aiTopic || "").trim();
    if (!topic) {
      notifyToast("Add a Topic", "Describe your post, shop offer, or vibe first.", "error");
      return;
    }

    state.aiError = "";
    state.aiOfflineUsed = false;

    if (!isAiConfigured()) {
      state.aiError = "AI is not set up yet. Set ONEORA_API_BASE in oneora-config.js, or tap \"Use Offline Starter Templates\" below right away!";
      render(root);
      return;
    }

    if (!navigator.onLine) {
      state.aiError = "Needs internet. You are offline — tap \"Use Offline Starter Templates\" below to keep working offline.";
      render(root);
      return;
    }

    var rl = checkClientRateLimit();
    if (!rl.ok) {
      state.aiError = "Rate limit reached. Please wait " + rl.waitSec + " second(s) before generating again.";
      render(root);
      return;
    }

    state.aiBusy = true;
    render(root);

    var langName = state.aiLang === "bn" ? "Bengali (বাংলা)" : state.aiLang === "banglish" ? "Banglish (Bengali written in English letters)" : state.aiLang === "hi" ? "Hindi (हिन्दी)" : "English";
    var prompt =
      "Create " + state.aiType + " for " + state.aiPlatform + " in " + langName + " with a " + state.aiTone + " tone.\n" +
      "Topic / Context: " + topic + "\n" +
      "Format cleanly with short numbered options (3 captions, 2 concise bios if requested, and 10 relevant hashtags). Keep it natural, engaging, and copy-paste ready.";

    try {
      var apiFetcher = global.apiFetch || (global.OneoraConfig && global.OneoraConfig.apiFetch);
      if (typeof apiFetcher !== "function") {
        throw new Error("ONEORA API client is unavailable.");
      }
      var targetPath = getAiProxyUrl() || "/api/ai/chat";
      var res = await apiFetcher(targetPath, {
        method: "POST",
        body: JSON.stringify({
          message: prompt,
          language: state.aiLang === "banglish" ? "en" : state.aiLang,
          template: "social_caption_bio",
          docContext: "",
          docName: "",
          imageBase64: "",
          imageMimeType: "",
          history: []
        })
      });
      if (!res || !res.ok) {
        throw new Error((res && res.error) || "Could not reach AI service.");
      }
      state.aiOutput = String((res.data && res.data.reply) || "").trim();
      if (!state.aiOutput) throw new Error("Empty response from AI server.");
      haptic(10);
    } catch (err) {
      state.aiError = (err && err.message ? err.message : "Could not reach AI service.") + " You can still use Offline Starter Templates below.";
    } finally {
      state.aiBusy = false;
      render(root);
    }
  }

  function renderAiSocialPanel(store) {
    var online = navigator.onLine !== false;
    var aiEnabled = isAiFeatureEnabled();
    var aiConfigured = isAiConfigured();
    return (
      '<div class="space-y-4">' +
        '<div class="pastel-stage3-card p-5 space-y-4">' +
          '<div class="flex flex-wrap items-start justify-between gap-2">' +
            '<div>' +
              '<div class="flex items-center gap-2 flex-wrap">' +
                '<p class="text-[11px] font-extrabold uppercase tracking-wider text-[#5B3FD0] dark:text-[#CBBBFF]">Creator Studio · ক্যাপশন ও বায়ো</p>' +
                '<span class="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ' +
                  (!aiEnabled
                    ? "bg-[#FFF1A8] dark:bg-[#3A3219] text-[#6E5000] dark:text-[#FFE88E]"
                    : !aiConfigured
                      ? "bg-[#FFF1A8] dark:bg-[#3A3219] text-[#6E5000] dark:text-[#FFE88E]"
                      : online
                        ? "bg-[#E4D9FF] dark:bg-[#2D2347] text-[#3E26A0] dark:text-[#E4D9FF]"
                        : "bg-[#FFD6D6] dark:bg-[#3D212B] text-[#8E1B3B] dark:text-[#FDA4AF]") +
                  '">' + (!aiEnabled ? "Upcoming · Coming soon" : (!aiConfigured ? "AI is not set up yet" : (online ? "Online · Ready" : "Needs internet"))) + "</span>" +
              "</div>" +
              '<h3 class="text-base sm:text-lg font-extrabold text-[#2B2236] dark:text-[#F5EEFF] mt-0.5">AI Caption, Bio &amp; Hashtag Generator</h3>' +
            "</div>" +
          "</div>" +

          (!aiEnabled
            ? '<div class="rounded-[18px] p-3.5 bg-[#FFF1A8]/90 dark:bg-[#3A3219] text-xs font-bold text-[#4A3600] dark:text-[#FFE88E]"><strong>Upcoming — Coming soon:</strong> Live AI generation will be enabled in a future update. Tap <strong>Use Offline Starter Templates</strong> below for instant offline Bengali, English &amp; Banglish captions!</div>'
            : !aiConfigured
              ? '<div class="rounded-[18px] p-3.5 bg-[#FFF1A8]/90 dark:bg-[#3A3219] text-xs font-bold text-[#4A3600] dark:text-[#FFE88E]">AI is not set up yet (set <code>ONEORA_API_BASE</code> in <code>oneora-config.js</code>). Use <strong>Offline Starter Templates</strong> below right away!</div>'
              : (!online
                  ? '<div class="rounded-[18px] p-3.5 bg-[#FFE7C2]/80 dark:bg-[#3D2E1D] text-xs font-bold text-[#5C3400] dark:text-[#FDE68A]">Needs internet. Live AI generation requires a connection, or use <strong>Offline Starter Templates</strong> below right away.</div>'
                  : "")) +

          '<div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">' +
            '<div>' +
              '<label for="socAiPlatform" class="block text-xs font-extrabold text-[#5C506B] dark:text-[#C5B9DA] mb-1">Platform</label>' +
              '<select id="socAiPlatform" class="pastel-pill-input w-full text-xs font-bold">' +
                ["Instagram", "Facebook", "WhatsApp Status", "YouTube Shorts", "LinkedIn"].map(function(pl) {
                  return '<option value="' + pl + '"' + (state.aiPlatform === pl ? " selected" : "") + ">" + pl + "</option>";
                }).join("") +
              "</select>" +
            "</div>" +
            '<div>' +
              '<label for="socAiType" class="block text-xs font-extrabold text-[#5C506B] dark:text-[#C5B9DA] mb-1">Generate</label>' +
              '<select id="socAiType" class="pastel-pill-input w-full text-xs font-bold">' +
                ["All-in-One Pack", "Captions Only", "Profile Bio", "Hashtags Only"].map(function(tp) {
                  return '<option value="' + tp + '"' + (state.aiType === tp ? " selected" : "") + ">" + tp + "</option>";
                }).join("") +
              "</select>" +
            "</div>" +
            '<div>' +
              '<label for="socAiLang" class="block text-xs font-extrabold text-[#5C506B] dark:text-[#C5B9DA] mb-1">Language · ভাষা</label>' +
              '<select id="socAiLang" class="pastel-pill-input w-full text-xs font-bold">' +
                '<option value="bn"' + (state.aiLang === "bn" ? " selected" : "") + ">বাংলা (Bengali)</option>" +
                '<option value="en"' + (state.aiLang === "en" ? " selected" : "") + ">English</option>" +
                '<option value="banglish"' + (state.aiLang === "banglish" ? " selected" : "") + ">Banglish (বাংলিশ)</option>" +
                '<option value="hi"' + (state.aiLang === "hi" ? " selected" : "") + ">हिन्दी (Hindi)</option>" +
              "</select>" +
            "</div>" +
          "</div>" +

          '<div class="space-y-1.5">' +
            '<p class="text-xs font-extrabold text-[#5C506B] dark:text-[#C5B9DA]">Tone · ধরন</p>' +
            '<div class="flex flex-wrap gap-1.5">' +
              ["Friendly", "Professional", "Funny / Desi", "Inspirational", "Shop / Offer", "Festival / Pujo"].map(function(tn) {
                return '<button type="button" data-soc-tone="' + esc(tn) + '" class="pastel-pill-tab ' + (state.aiTone === tn ? "is-active" : "") + '">' + esc(tn) + "</button>";
              }).join("") +
            "</div>" +
          "</div>" +

          '<div>' +
            '<label for="socAiTopic" class="block text-xs font-extrabold text-[#5C506B] dark:text-[#C5B9DA] mb-1">Topic or Post Idea · বিষয় লিখুন *</label>' +
            '<textarea id="socAiTopic" rows="3" maxlength="500" placeholder="e.g. Evening tea with rain in Kolkata, New festive saree collection 20% off..." class="pastel-pill-input w-full text-sm font-medium">' + esc(state.aiTopic) + "</textarea>" +
          "</div>" +

          '<div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">' +
            (aiEnabled
              ? '<button type="button" id="socAiGenBtn" ' + (state.aiBusy ? "disabled" : "") + ' class="py-3.5 px-4 rounded-full bg-[#5B3FD0] hover:bg-[#4A30B8] text-white text-xs sm:text-sm font-extrabold min-h-[48px] shadow-sm">' +
                  (state.aiBusy ? "Generating with AI..." : "Generate with AI · তৈরি করুন") +
                "</button>"
              : '<button type="button" id="socAiGenBtn" disabled class="py-3.5 px-4 rounded-full bg-[#E4D9FF]/70 dark:bg-[#2F244D]/70 text-[#5B3FD0]/75 dark:text-[#CBBBFF]/75 text-xs sm:text-sm font-extrabold min-h-[48px] cursor-not-allowed">AI Generator · Coming Soon</button>') +
            '<button type="button" id="socAiOfflineBtn" class="py-3.5 px-4 rounded-full ' + (aiEnabled ? 'bg-[#FFE7C2] dark:bg-[#3D2E1D] text-[#5C3400] dark:text-[#FDE68A]' : 'bg-[#5B3FD0] hover:bg-[#4A30B8] text-white shadow-sm') + ' text-xs font-extrabold min-h-[48px]">Use Offline Starter Templates</button>' +
          "</div>" +

          (state.aiError
            ? '<p class="text-xs font-bold text-[#8E1B3B] dark:text-[#FDA4AF] bg-[#FFD6D6]/60 dark:bg-[#3D212B] p-3 rounded-[16px]">' + esc(state.aiError) + "</p>"
            : "") +
        "</div>" +

        (state.aiOutput
          ? '<div class="pastel-stage3-card p-5 space-y-3.5 animate-fade-in">' +
              '<div class="flex items-center justify-between gap-2">' +
                '<p class="text-xs font-extrabold text-[#115E42] dark:text-[#6EE7B7]">' + (state.aiOfflineUsed ? "Offline Starter Result" : "AI Generated Result") + "</p>" +
                '<span class="text-[11px] font-bold text-[#5C506B] dark:text-[#C5B9DA]">' + esc(state.aiPlatform) + " · " + esc(state.aiTone) + "</span>" +
              "</div>" +
              '<div class="pastel-inset-tile p-4 text-xs sm:text-sm font-medium whitespace-pre-wrap leading-relaxed text-[#2B2236] dark:text-[#F5EEFF]">' + esc(state.aiOutput) + "</div>" +
              '<div class="grid grid-cols-3 gap-2">' +
                '<button type="button" id="socAiCopyBtn" class="py-3 px-3 rounded-full bg-[#5B3FD0] hover:bg-[#4A30B8] text-white text-xs font-extrabold min-h-[44px]">Copy · কপি</button>' +
                '<button type="button" id="socAiSaveBtn" class="py-3 px-3 rounded-full bg-[#FFE7C2] dark:bg-[#3D2E1D] text-[#5C3400] dark:text-[#FDE68A] text-xs font-extrabold min-h-[44px]">Save · সেভ</button>' +
                '<button type="button" id="socAiShareBtn" class="py-3 px-3 rounded-full bg-[#CFF3E2] dark:bg-[#1B362E] text-[#115E42] dark:text-[#A7F3D0] text-xs font-extrabold min-h-[44px]">Share</button>' +
              "</div>" +
            "</div>"
          : "") +

        (store.savedCaptions.length
          ? '<div class="pastel-stage3-card p-4 sm:p-5 space-y-2.5">' +
              '<h4 class="text-sm font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">Saved Captions &amp; Bios (' + store.savedCaptions.length + ")</h4>" +
              '<div class="space-y-2">' +
                store.savedCaptions.map(function(item) {
                  return (
                    '<div class="pastel-inset-tile p-3.5 flex items-start justify-between gap-2">' +
                      '<div class="min-w-0 flex-1">' +
                        '<p class="text-[11px] font-extrabold text-[#5B3FD0] dark:text-[#CBBBFF]">' + esc(item.platform) + " · " + esc(item.topic) + "</p>" +
                        '<p class="text-xs font-medium text-[#2B2236] dark:text-[#F5EEFF] line-clamp-2 mt-0.5">' + esc(item.text) + "</p>" +
                      "</div>" +
                      '<div class="flex items-center gap-1.5 shrink-0">' +
                        '<button type="button" data-cap-copy="' + esc(item.id) + '" class="px-3 py-2 rounded-full bg-white dark:bg-[#221C2E] text-[#5B3FD0] dark:text-[#CBBBFF] text-xs font-extrabold min-h-[40px]">Copy</button>' +
                        '<button type="button" data-cap-del="' + esc(item.id) + '" aria-label="Delete" class="w-10 h-10 rounded-full bg-[#FFD6D6]/80 dark:bg-[#3D212B] text-[#8E1B3B] dark:text-[#FDA4AF] text-xs font-extrabold">✕</button>' +
                      "</div>" +
                    "</div>"
                  );
                }).join("") +
              "</div>" +
            "</div>"
          : "") +
      "</div>"
    );
  }

  /* -------------------- Main Renderer & Event Wiring -------------------- */

  var socTabRestored = false;

  function renderBody(root) {
    var bodyPanel = root.querySelector("#socBodyPanel");
    if (!bodyPanel) return;
    var store = loadStore();
    var panelHtml = "";
    if (state.activeTab === "wa_direct") panelHtml = renderWaDirectPanel(store);
    else if (state.activeTab === "social_img") panelHtml = renderSocialImgPanel();
    else panelHtml = renderAiSocialPanel(store);
    bodyPanel.innerHTML = panelHtml;
    bindEvents(root);
    if (state.activeTab === "social_img" && (state.imgSourceCanvas || state.imgDataUrl)) {
      drawInteractivePreviewCanvas();
    }
  }

  function render(container, subTab) {
    if (typeof container === "string" && !subTab) {
      subTab = container;
      container = null;
    }
    var root = container || document.getElementById("oneoraSocialRoot");
    if (!root) return;

    if (subTab === "hub") {
      state.activeTab = "hub";
    } else if (subTab && SOCIAL_TILES.some(function(t) { return t.id === subTab; })) {
      state.activeTab = subTab;
    } else if (!state.activeTab || (state.activeTab !== "hub" && !SOCIAL_TILES.some(function(t) { return t.id === state.activeTab; }))) {
      state.activeTab = "hub";
    }

    if (state.activeTab === "hub") {
      root.innerHTML =
        '<div class="oneora-tile-hub-grid is-wide-desktop pb-6">' +
          SOCIAL_TILES.map(function(t) {
            return (
              '<button type="button" data-soc-tile="' + t.id + '" class="oneora-tile-hub-card">' +
                '<div class="oneora-tile-hub-icon" style="background:' + t.bg + ';color:' + t.fg + '">' + t.icon + '</div>' +
                '<div class="oneora-tile-hub-title">' + esc(t.title) + '</div>' +
                '<div class="oneora-tile-hub-desc">' + esc(t.desc) + '</div>' +
              '</button>'
            );
          }).join("") +
        '</div>';
      root.querySelectorAll("[data-soc-tile]").forEach(function(btn) {
        btn.addEventListener("click", function() {
          var next = btn.getAttribute("data-soc-tile");
          if (next) {
            haptic(8);
            render(root, next);
          }
        });
      });
      return;
    }

    var store = loadStore();
    var panelHtml = "";
    if (state.activeTab === "wa_direct") panelHtml = renderWaDirectPanel(store);
    else if (state.activeTab === "social_img") panelHtml = renderSocialImgPanel();
    else panelHtml = renderAiSocialPanel(store);

    var meta = SOCIAL_TILES.find(function(t) { return t.id === state.activeTab; }) || SOCIAL_TILES[0];
    root.innerHTML =
      '<div class="space-y-4 pb-6" data-pastel-cat="lifemoney">' +
        '<div class="oneora-subscreen-bar">' +
          '<button type="button" id="socBackHubBtn" class="oneora-subscreen-back">' +
            '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>' +
            '<span>Social Tools</span>' +
          '</button>' +
          '<h3 class="text-[17px] font-extrabold text-[var(--oneora-text)] truncate">' + esc(meta.title) + '</h3>' +
        '</div>' +
        '<div id="socBodyPanel">' + panelHtml + "</div>" +
      "</div>";

    var backBtn = root.querySelector("#socBackHubBtn");
    if (backBtn) {
      backBtn.addEventListener("click", function() {
        haptic(8);
        render(root, "hub");
      });
    }
    bindEvents(root);
    if (state.activeTab === "social_img" && (state.imgSourceCanvas || state.imgDataUrl)) {
      drawInteractivePreviewCanvas();
    }
  }

  function bindEvents(root) {
    var bodyScope = root.querySelector("#socBodyPanel") || root;

    // Direct WhatsApp events
    var ccEl = bodyScope.querySelector("#socWaCountry");
    var phEl = bodyScope.querySelector("#socWaPhone");
    var lbEl = bodyScope.querySelector("#socWaLabel");
    var msgEl = bodyScope.querySelector("#socWaMsg");
    var openWaLink = bodyScope.querySelector("#socWaOpenLink");
    var copyWaBtn = bodyScope.querySelector("#socWaCopyLinkBtn");
    var qrWaBtn = bodyScope.querySelector("#socWaQrBtn");
    var clearRecBtn = bodyScope.querySelector("#socWaClearRecentBtn");

    if (ccEl) ccEl.addEventListener("change", function() { state.waCountry = ccEl.value; renderBody(root); });
    if (phEl) {
      phEl.addEventListener("input", function() {
        state.waPhone = phEl.value;
        var pos = phEl.selectionStart;
        renderBody(root);
        var re = root.querySelector("#socWaPhone");
        if (re) {
          re.focus();
          try { re.setSelectionRange(pos, pos); } catch (e) {}
        }
      });
    }
    if (lbEl) lbEl.addEventListener("input", function() { state.waLabel = lbEl.value; });
    if (msgEl) {
      msgEl.addEventListener("input", function() {
        state.waMsg = msgEl.value;
        var link = bodyScope.querySelector("#socWaOpenLink");
        if (link) {
          var full = buildFullWaNumber(state.waCountry, state.waPhone);
          link.href = "https://wa.me/" + encodeURIComponent(full) + (state.waMsg.trim() ? "?text=" + encodeURIComponent(state.waMsg.trim()) : "");
        }
      });
    }
    bodyScope.querySelectorAll("[data-wa-tpl]").forEach(function(btn) {
      btn.addEventListener("click", function() {
        var idx = Number(btn.getAttribute("data-wa-tpl"));
        if (WA_TEMPLATES[idx]) {
          state.waMsg = WA_TEMPLATES[idx].text;
          renderBody(root);
        }
      });
    });
    if (openWaLink) {
      openWaLink.addEventListener("click", function() {
        recordRecentWa(state.waCountry, state.waPhone, state.waLabel, state.waMsg);
      });
    }
    if (copyWaBtn) {
      copyWaBtn.addEventListener("click", function() {
        var full = buildFullWaNumber(state.waCountry, state.waPhone);
        var url = "https://wa.me/" + encodeURIComponent(full) + (state.waMsg.trim() ? "?text=" + encodeURIComponent(state.waMsg.trim()) : "");
        recordRecentWa(state.waCountry, state.waPhone, state.waLabel, state.waMsg);
        copyText(url, "WhatsApp link");
      });
    }
    if (qrWaBtn) {
      qrWaBtn.addEventListener("click", function() {
        var full = buildFullWaNumber(state.waCountry, state.waPhone);
        var url = "https://wa.me/" + encodeURIComponent(full) + (state.waMsg.trim() ? "?text=" + encodeURIComponent(state.waMsg.trim()) : "");
        recordRecentWa(state.waCountry, state.waPhone, state.waLabel, state.waMsg);
        openWaQrModal(url, full);
      });
    }
    if (clearRecBtn) {
      clearRecBtn.addEventListener("click", function() {
        var st = loadStore();
        st.recentWa = [];
        saveStore(st);
        renderBody(root);
      });
    }
    bodyScope.querySelectorAll("[data-wa-reuse]").forEach(function(btn) {
      btn.addEventListener("click", function() {
        var id = btn.getAttribute("data-wa-reuse");
        var found = loadStore().recentWa.find(function(x) { return x.id === id; });
        if (found) {
          state.waCountry = found.country || "91";
          state.waPhone = found.phone || "";
          state.waLabel = found.label || "";
          state.waMsg = found.lastMsg || "";
          renderBody(root);
        }
      });
    });
    bodyScope.querySelectorAll("[data-wa-del]").forEach(function(btn) {
      btn.addEventListener("click", function() {
        var id = btn.getAttribute("data-wa-del");
        var st = loadStore();
        st.recentWa = st.recentWa.filter(function(x) { return x.id !== id; });
        saveStore(st);
        renderBody(root);
      });
    });

    // Social Image Compressor events
    var imgInput = bodyScope.querySelector("#socImgInput");
    if (imgInput) {
      imgInput.addEventListener("change", function(ev) {
        var files = ev.target.files;
        if (files && files[0]) loadSocialImageFile(files[0], root);
      });
    }
    bodyScope.querySelectorAll("[data-soc-preset]").forEach(function(btn) {
      btn.addEventListener("click", function() {
        state.imgPreset = btn.getAttribute("data-soc-preset") || "wa_dp";
        computeSmartCropDefaults();
        if (state.imgSourceCanvas || state.imgDataUrl) {
          drawInteractivePreviewCanvas();
          processSocialImage(root, false);
        } else {
          renderBody(root);
        }
      });
    });

    var fitEl = bodyScope.querySelector("#socImgFit");
    var bgEl = bodyScope.querySelector("#socImgContainBg");
    var solidEl = bodyScope.querySelector("#socImgSolidColor");
    var fmtEl = bodyScope.querySelector("#socImgFmt");
    var kbEl = bodyScope.querySelector("#socImgTargetKb");
    var qEl = bodyScope.querySelector("#socImgQuality");
    var stripLocEl = bodyScope.querySelector("#socImgStripLocToggle");
    var applyImgBtn = bodyScope.querySelector("#socImgApplyBtn");
    var dlImgBtn = bodyScope.querySelector("#socImgDownloadBtn");
    var shImgBtn = bodyScope.querySelector("#socImgShareBtn");

    if (fitEl) fitEl.addEventListener("change", function() {
      state.imgFitMode = fitEl.value === "cover" ? "cover" : "contain";
      if (state.imgFitMode === "cover") computeSmartCropDefaults();
      if (state.imgSourceCanvas || state.imgDataUrl) {
        processSocialImage(root, false);
      } else {
        renderBody(root);
      }
    });
    if (bgEl) bgEl.addEventListener("change", function() {
      state.imgContainBg = bgEl.value === "solid" ? "solid" : "blur";
      if (state.imgSourceCanvas || state.imgDataUrl) {
        processSocialImage(root, false);
      } else {
        renderBody(root);
      }
    });
    if (solidEl) solidEl.addEventListener("input", function() {
      state.imgSolidColor = solidEl.value || "#FFF7EE";
      drawInteractivePreviewCanvas();
      scheduleOutputRebuild(root);
    });
    if (fmtEl) fmtEl.addEventListener("change", function() { state.imgFormat = fmtEl.value; if (state.imgSourceCanvas || state.imgDataUrl) processSocialImage(root, false); });
    if (kbEl) kbEl.addEventListener("change", function() { state.imgTargetKb = Number(kbEl.value || 0); if (state.imgSourceCanvas || state.imgDataUrl) processSocialImage(root, false); });
    if (qEl) qEl.addEventListener("change", function() { state.imgQuality = Number(qEl.value || 82); if (state.imgSourceCanvas || state.imgDataUrl) processSocialImage(root, false); });
    if (stripLocEl) stripLocEl.addEventListener("change", function() {
      state.imgStripLocation = Boolean(stripLocEl.checked);
      if (state.imgSourceCanvas || state.imgDataUrl) processSocialImage(root, false);
    });
    if (applyImgBtn) applyImgBtn.addEventListener("click", function() { haptic(8); processSocialImage(root, false); });

    // Interactive Crop Frame Drag, Pinch-Zoom & Warning Actions
    var cropCanvas = bodyScope.querySelector("#socImgCropCanvas");
    var zoomRange = bodyScope.querySelector("#socImgZoomRange");
    var zoomValEl = bodyScope.querySelector("#socImgZoomVal");
    var zoomOutBtn = bodyScope.querySelector("#socImgZoomOutBtn");
    var zoomInBtn = bodyScope.querySelector("#socImgZoomInBtn");
    var centerFaceBtn = bodyScope.querySelector("#socImgCenterFaceBtn");
    var resetCropBtn = bodyScope.querySelector("#socImgResetCropBtn");
    var warnRecenterBtn = bodyScope.querySelector("#socImgWarnRecenterBtn");
    var warnFitBtn = bodyScope.querySelector("#socImgWarnFitBtn");

    function setZoomAndRedraw(nextZoom, rebuildNow) {
      var clamped = clampNum(Number(nextZoom || 1), 1.0, 3.0);
      if (clamped > 1.01 && state.imgFitMode !== "cover") {
        state.imgFitMode = "cover";
        computeSmartCropDefaults();
        if (fitEl) fitEl.value = "cover";
      }
      state.imgCropZoom = clamped;
      if (zoomRange) zoomRange.value = clamped.toFixed(2);
      if (zoomValEl) zoomValEl.textContent = clamped.toFixed(2) + "×";
      drawInteractivePreviewCanvas();
      if (rebuildNow) scheduleOutputRebuild(root);
    }

    if (zoomRange) {
      zoomRange.addEventListener("input", function() {
        setZoomAndRedraw(Number(zoomRange.value), true);
      });
    }
    if (zoomOutBtn) zoomOutBtn.addEventListener("click", function() { setZoomAndRedraw(state.imgCropZoom - 0.15, true); });
    if (zoomInBtn) zoomInBtn.addEventListener("click", function() { setZoomAndRedraw(state.imgCropZoom + 0.15, true); });

    function recenterOnFacesHandler() {
      haptic(8);
      state.imgFitMode = "cover";
      computeSmartCropDefaults();
      render(root);
      processSocialImage(root, false);
    }
    if (centerFaceBtn) centerFaceBtn.addEventListener("click", recenterOnFacesHandler);
    if (warnRecenterBtn) warnRecenterBtn.addEventListener("click", recenterOnFacesHandler);

    if (warnFitBtn) warnFitBtn.addEventListener("click", function() {
      haptic(8);
      state.imgFitMode = "contain";
      state.imgCropZoom = 1;
      processSocialImage(root, false);
    });
    if (resetCropBtn) resetCropBtn.addEventListener("click", function() {
      haptic(8);
      computeSmartCropDefaults();
      if (zoomRange) zoomRange.value = "1.00";
      if (zoomValEl) zoomValEl.textContent = "1.00×";
      drawInteractivePreviewCanvas();
      processSocialImage(root, false);
    });

    if (cropCanvas) {
      var activePtrs = {};
      var dragStart = null;
      var pinchStart = null;

      cropCanvas.addEventListener("pointerdown", function(e) {
        var dim = getEffectiveTargetDimensions();
        if (!dim.canCrop) return;
        if (state.imgFitMode !== "cover") {
          state.imgFitMode = "cover";
          computeSmartCropDefaults();
          if (fitEl) fitEl.value = "cover";
        }
        try { cropCanvas.setPointerCapture(e.pointerId); } catch (err) {}
        activePtrs[e.pointerId] = { x: e.clientX, y: e.clientY };
        var keys = Object.keys(activePtrs);
        if (keys.length === 1) {
          dragStart = {
            x: e.clientX,
            y: e.clientY,
            cx: state.imgCropCx,
            cy: state.imgCropCy
          };
          pinchStart = null;
        } else if (keys.length >= 2) {
          var p0 = activePtrs[keys[0]];
          var p1 = activePtrs[keys[1]];
          pinchStart = {
            dist: Math.max(10, Math.hypot(p1.x - p0.x, p1.y - p0.y)),
            zoom: state.imgCropZoom
          };
          dragStart = null;
        }
      });

      cropCanvas.addEventListener("pointermove", function(e) {
        if (!activePtrs[e.pointerId]) return;
        activePtrs[e.pointerId] = { x: e.clientX, y: e.clientY };
        var keys = Object.keys(activePtrs);
        var dim = getEffectiveTargetDimensions();
        if (!dim.canCrop) return;

        if (keys.length >= 2 && pinchStart) {
          var p0 = activePtrs[keys[0]];
          var p1 = activePtrs[keys[1]];
          var distNow = Math.max(10, Math.hypot(p1.x - p0.x, p1.y - p0.y));
          setZoomAndRedraw(pinchStart.zoom * (distNow / pinchStart.dist), false);
          return;
        }

        if (keys.length === 1 && dragStart) {
          var box = cropCanvas.getBoundingClientRect();
          var rect = computeNormalizedCropRect(state.imgOrigW, state.imgOrigH, dim.targetW, dim.targetH, state.imgCropZoom, dragStart.cx, dragStart.cy);
          var dx = (e.clientX - dragStart.x) / Math.max(40, box.width);
          var dy = (e.clientY - dragStart.y) / Math.max(40, box.height);
          state.imgCropCx = clampNum(dragStart.cx - dx * rect.cw, rect.cw / 2, 1 - rect.cw / 2);
          state.imgCropCy = clampNum(dragStart.cy - dy * rect.ch, rect.ch / 2, 1 - rect.ch / 2);
          drawInteractivePreviewCanvas();
        }
      });

      var endPtr = function(e) {
        delete activePtrs[e.pointerId];
        var keys = Object.keys(activePtrs);
        if (keys.length === 0) {
          if (dragStart || pinchStart) {
            scheduleOutputRebuild(root);
          }
          dragStart = null;
          pinchStart = null;
        }
      };
      cropCanvas.addEventListener("pointerup", endPtr);
      cropCanvas.addEventListener("pointercancel", endPtr);
      cropCanvas.addEventListener("wheel", function(e) {
        var dim = getEffectiveTargetDimensions();
        if (!dim.canCrop) return;
        e.preventDefault();
        var delta = e.deltaY < 0 ? 0.12 : -0.12;
        setZoomAndRedraw(state.imgCropZoom + delta, true);
      }, { passive: false });
    }

    function getImgFilename() {
      var ext = state.imgFormat === "image/webp" ? "webp" : "jpg";
      return "ONEORA_" + state.imgPreset + "_" + state.imgOutW + "x" + state.imgOutH + "." + ext;
    }

    if (dlImgBtn) {
      dlImgBtn.addEventListener("click", function() {
        if (!state.imgOutBlob) return;
        var fname = getImgFilename();
        if (global.utils && typeof global.utils.downloadBlob === "function") {
          global.utils.downloadBlob(state.imgOutBlob, fname);
        } else {
          var a = document.createElement("a");
          a.href = state.imgOutUrl;
          a.download = fname;
          document.body.appendChild(a);
          a.click();
          a.remove();
        }
        notifyToast("Saved · সেভ হয়েছে", fname + " downloaded.", "success");
      });
    }
    if (shImgBtn) {
      shImgBtn.addEventListener("click", function() {
        if (!state.imgOutBlob) return;
        var fname = getImgFilename();
        if (typeof global.shareFile === "function") {
          global.shareFile(state.imgOutBlob, fname, { title: "ONEORA Social Image", mimeType: state.imgFormat });
          return;
        }
        if (dlImgBtn) dlImgBtn.click();
      });
    }

    // AI Caption / Bio / Hashtag events
    var plEl = bodyScope.querySelector("#socAiPlatform");
    var tpEl = bodyScope.querySelector("#socAiType");
    var lgEl = bodyScope.querySelector("#socAiLang");
    var topicEl = bodyScope.querySelector("#socAiTopic");
    var genBtn = bodyScope.querySelector("#socAiGenBtn");
    var offBtn = bodyScope.querySelector("#socAiOfflineBtn");
    var capCopyBtn = bodyScope.querySelector("#socAiCopyBtn");
    var capSaveBtn = bodyScope.querySelector("#socAiSaveBtn");
    var capShareBtn = bodyScope.querySelector("#socAiShareBtn");

    if (plEl) plEl.addEventListener("change", function() { state.aiPlatform = plEl.value; });
    if (tpEl) tpEl.addEventListener("change", function() { state.aiType = tpEl.value; });
    if (lgEl) lgEl.addEventListener("change", function() { state.aiLang = lgEl.value; });
    if (topicEl) topicEl.addEventListener("input", function() { state.aiTopic = topicEl.value; });

    bodyScope.querySelectorAll("[data-soc-tone]").forEach(function(btn) {
      btn.addEventListener("click", function() {
        state.aiTone = btn.getAttribute("data-soc-tone") || "Friendly";
        renderBody(root);
      });
    });
    if (genBtn) genBtn.addEventListener("click", function() { runAiSocialGenerator(root); });
    if (offBtn) {
      offBtn.addEventListener("click", function() {
        state.aiError = "";
        state.aiOfflineUsed = true;
        state.aiOutput = buildOfflineStarterOutput(state.aiTopic, state.aiPlatform, state.aiType, state.aiTone, state.aiLang);
        haptic(8);
        renderBody(root);
      });
    }
    if (capCopyBtn) capCopyBtn.addEventListener("click", function() { copyText(state.aiOutput, "Captions & Hashtags"); });
    if (capSaveBtn) {
      capSaveBtn.addEventListener("click", function() {
        if (!state.aiOutput) return;
        var st = loadStore();
        st.savedCaptions.unshift({
          id: uid("cap"),
          platform: state.aiPlatform,
          topic: String(state.aiTopic || state.aiTone).slice(0, 60),
          text: state.aiOutput,
          atMs: Date.now()
        });
        saveStore(st);
        notifyToast("Saved · সেভ হয়েছে", "Caption saved to offline library.", "success");
        renderBody(root);
      });
    }
    if (capShareBtn) {
      capShareBtn.addEventListener("click", function() {
        if (navigator.share) {
          navigator.share({ title: state.aiPlatform + " Captions", text: state.aiOutput }).catch(function() {});
        } else {
          copyText(state.aiOutput, "Captions");
        }
      });
    }
    bodyScope.querySelectorAll("[data-cap-copy]").forEach(function(btn) {
      btn.addEventListener("click", function() {
        var id = btn.getAttribute("data-cap-copy");
        var found = loadStore().savedCaptions.find(function(x) { return x.id === id; });
        if (found) copyText(found.text, "Saved caption");
      });
    });
    bodyScope.querySelectorAll("[data-cap-del]").forEach(function(btn) {
      btn.addEventListener("click", function() {
        var id = btn.getAttribute("data-cap-del");
        var st = loadStore();
        st.savedCaptions = st.savedCaptions.filter(function(x) { return x.id !== id; });
        saveStore(st);
        renderBody(root);
      });
    });
  }

  global.OneoraSocialTools = {
    render: render,
    isSubOpen: function() { return state.activeTab !== "hub"; },
    backToHub: function() { render(null, "hub"); },
    open: function(subTab) {
      var target = subTab || "hub";
      state.activeTab = target;
      if (typeof global.openOneoraTool === "function") {
        global.openOneoraTool("oneoraSocialTool", { sub: state.activeTab });
      } else {
        render(null, state.activeTab);
      }
    }
  };
})(window);
