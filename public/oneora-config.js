/* ==========================================================================
   ONEORA — Central Configuration, Legacy Key Migration & Native Bridge
   Strict ES2017 · Offline-First · Zero External CDNs
   ========================================================================== */

// Single top-level endpoint constants (set absolute HTTPS URLs when deploying a backend).
// Leave empty ("") for purely offline builds — ONEORA will display a friendly "not configured" state.
var AI_PROXY_URL = ""; // e.g. "https://api.oneora.app/api/ai/chat"
var FEEDBACK_ENDPOINT = ""; // e.g. "https://api.oneora.app/api/feedback"

(function (global) {
  "use strict";

  var APP_NAME = "ONEORA";
  var APP_VERSION = "3.1.0";

  // Legacy -> ONEORA localStorage key map (one-time non-destructive migration)
  var LEGACY_KEY_MAP = [
    ["pdfBondhuConsentConfig_v2", "oneora_consent_config_v2"],
    ["pdfBondhuFavs_v2", "oneora_favs_v2"],
    ["pdfBondhuRecentTools_v2", "oneora_recent_tools_v2"],
    ["pdfBondhuRecentDocs_v2", "oneora_recent_docs_v2"],
    ["pdfBondhuRecentSearch_v2", "oneora_recent_search_v2"],
    ["pdfBondhuProfile_v2", "oneora_profile_v2"],
    ["pdfBondhuThemeMode_v2", "oneora_theme_mode_v2"],
    ["pdfBondhuTheme", "oneora_theme"],
    ["pdfBondhuLang_v2", "oneora_lang_v2"],
    ["pdfBondhuLang_v1", "oneora_lang_v2"],
    ["pdfBondhuDefaultAuthor", "oneora_default_author"],
    ["pdfBondhuCount", "oneora_processed_count"],
    ["pdfBondhuVaultFolders_v2", "oneora_vault_folders_v2"],
    ["pdfBondhuVaultPinHash_v2", "oneora_vault_pin_hash_v2"],
    ["pdfBondhuVault", "oneora_vault_meta_v2"],
    ["pdfBondhuIndiaChecklist_v2", "oneora_india_checklist_v2"],
    ["pdfBondhuNotes_v2", "oneora_notes_v2"],
    ["pdfBondhuTodo_v2", "oneora_todo_v2"],
    ["pdfBondhuShop_v2", "oneora_shop_v2"],
    ["pdfBondhuExpenses_v2", "oneora_expenses_v2"],
    ["pdfBondhuReminders_v2", "oneora_reminders_v2"]
  ];

  function migrateLegacyStorageOnce() {
    try {
      if (!global.localStorage) return;
      var flagKey = "oneora_legacy_migrated_v1";
      var alreadyDone = global.localStorage.getItem(flagKey) === "1";
      for (var i = 0; i < LEGACY_KEY_MAP.length; i++) {
        var oldKey = LEGACY_KEY_MAP[i][0];
        var newKey = LEGACY_KEY_MAP[i][1];
        var existingNew = global.localStorage.getItem(newKey);
        if (existingNew === null || existingNew === "") {
          var legacyVal = global.localStorage.getItem(oldKey);
          if (legacyVal !== null && legacyVal !== "") {
            global.localStorage.setItem(newKey, legacyVal);
          }
        }
      }
      if (!alreadyDone) {
        global.localStorage.setItem(flagKey, "1");
      }
    } catch (e) {
      // Storage unavailable (private mode / quota) — continue gracefully
    }
  }

  migrateLegacyStorageOnce();

  function cleanEndpointUrl(raw) {
    var val = String(raw || "").trim();
    if (!val) return "";
    if (/^https?:\/\//i.test(val)) return val;
    return "";
  }

  function getAiProxyUrl() {
    var configured = cleanEndpointUrl(AI_PROXY_URL);
    if (configured) return configured;
    try {
      var custom = cleanEndpointUrl(global.localStorage && global.localStorage.getItem("oneora_ai_proxy_url"));
      if (custom) return custom;
    } catch (e) {}
    return "";
  }

  function getFeedbackEndpoint() {
    var configured = cleanEndpointUrl(FEEDBACK_ENDPOINT);
    if (configured) return configured;
    try {
      var custom = cleanEndpointUrl(global.localStorage && global.localStorage.getItem("oneora_feedback_endpoint"));
      if (custom) return custom;
    } catch (e) {}
    return "";
  }

  function resolveVendorAssetUrl(relPath) {
    try {
      return new URL(relPath, global.location.href).href;
    } catch (e) {
      return relPath;
    }
  }

  var OCR_CONFIG = {
    workerPath: "./vendor/tesseract-worker.min.js",
    corePath: "./vendor/tesseract-core",
    langPath: "./vendor/tessdata",
    coreSizeMb: 3.8,
    langSizesMb: {
      eng: 1.9,
      ben: 0.54
    },
    bundledLangs: ["eng", "ben"],
    resolvePaths: function () {
      return {
        workerPath: resolveVendorAssetUrl("./vendor/tesseract-worker.min.js"),
        corePath: resolveVendorAssetUrl("./vendor/tesseract-core"),
        langPath: resolveVendorAssetUrl("./vendor/tessdata")
      };
    },
    estimateLangSizeMb: function (langSpec) {
      var parts = String(langSpec || "eng+ben").split("+");
      var total = 0;
      for (var i = 0; i < parts.length; i++) {
        var code = parts[i].trim();
        if (OCR_CONFIG.langSizesMb[code]) total += OCR_CONFIG.langSizesMb[code];
      }
      return Math.round(total * 100) / 100;
    }
  };

  global.OneoraConfig = {
    APP_NAME: APP_NAME,
    APP_VERSION: APP_VERSION,
    AI_PROXY_URL: cleanEndpointUrl(AI_PROXY_URL),
    FEEDBACK_ENDPOINT: cleanEndpointUrl(FEEDBACK_ENDPOINT),
    getAiProxyUrl: getAiProxyUrl,
    isAiConfigured: function () {
      return Boolean(getAiProxyUrl());
    },
    getFeedbackEndpoint: getFeedbackEndpoint,
    isFeedbackConfigured: function () {
      return Boolean(getFeedbackEndpoint());
    },
    OCR: OCR_CONFIG,
    LEGACY_KEY_MAP: LEGACY_KEY_MAP,
    migrateLegacyStorageOnce: migrateLegacyStorageOnce
  };

  // Keep global.AI_PROXY_URL in sync for any modules reading it directly
  global.AI_PROXY_URL = getAiProxyUrl();

  /* ------------------------------------------------------------------------
     Unified Native Bridge Facade (window.OneoraNative)
     Wraps window.AndroidBridge (if present) with safe feature detection &
     graceful web fallbacks. Never crashes when running in standard browsers.
     ------------------------------------------------------------------------ */
  function getBridge() {
    return global.AndroidBridge && typeof global.AndroidBridge === "object"
      ? global.AndroidBridge
      : null;
  }

  global.OneoraNative = {
    isNative: function () {
      return Boolean(getBridge());
    },
    has: function (methodName) {
      var b = getBridge();
      return Boolean(b && typeof b[methodName] === "function");
    },
    call: function (methodName) {
      var b = getBridge();
      if (!b || typeof b[methodName] !== "function") return undefined;
      var args = Array.prototype.slice.call(arguments, 1);
      try {
        return b[methodName].apply(b, args);
      } catch (e) {
        return undefined;
      }
    },
    vibrate: function (ms) {
      var dur = Number(ms) || 10;
      try {
        if (global.navigator && typeof global.navigator.vibrate === "function") {
          return global.navigator.vibrate(dur);
        }
      } catch (e) {}
      return false;
    },
    openExternalUrl: function (url) {
      var b = getBridge();
      if (b && typeof b.openExternalUrl === "function") {
        try {
          b.openExternalUrl(url);
          return true;
        } catch (e) {}
      }
      try {
        var a = document.createElement("a");
        a.href = url;
        if (/^https?:\/\//i.test(url)) {
          a.target = "_blank";
          a.rel = "noopener noreferrer";
        }
        document.body.appendChild(a);
        a.click();
        a.remove();
        return true;
      } catch (e2) {
        return false;
      }
    },
    shareText: function (title, text) {
      var b = getBridge();
      if (b && typeof b.shareText === "function") {
        try {
          b.shareText(title, text);
          return Promise.resolve(true);
        } catch (e) {}
      }
      if (global.navigator && typeof global.navigator.share === "function") {
        return global.navigator.share({ title: title, text: text }).then(
          function () { return true; },
          function () { return false; }
        );
      }
      return Promise.resolve(false);
    },
    saveToGallery: function (base64Data, filename, mimeType) {
      var b = getBridge();
      if (b && typeof b.saveFile === "function") {
        try {
          b.saveFile(base64Data, filename, mimeType || "image/jpeg");
          return true;
        } catch (e) {}
      }
      return false;
    },
    setTorch: function (enabled) {
      var b = getBridge();
      if (b && typeof b.setTorch === "function") {
        try {
          b.setTorch(Boolean(enabled));
          return { supported: true, active: Boolean(enabled) };
        } catch (e) {}
      }
      return { supported: false, active: false };
    },
    hasNativeSensor: function (sensorName) {
      var b = getBridge();
      return Boolean(b && typeof b.getSensorReading === "function" && sensorName);
    }
  };
})(window);
