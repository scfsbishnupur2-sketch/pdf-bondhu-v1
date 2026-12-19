/* ==========================================================================
   ONEORA — Central Configuration, API Client (apiUrl / apiFetch),
   Subscription Plans & Native Bridge
   Strict ES2017 · Offline-First · Zero External CDNs · Zero AI Provider Keys
   ========================================================================== */

// Single domain configuration (synced with /site.config.json at build time).
// Update SITE_URL in /site.config.json when connecting your production custom domain.
var SITE_URL = "https://oneora.app";

// Backend API Base URL for installed Android/WebView app builds.
// - Defaults to SITE_URL; on the website same-origin is used automatically when local/preview.
// - Never put any AI provider key (Gemini/OpenAI) in this file — provider keys stay on the server only.
var ONEORA_API_BASE = SITE_URL;
var ONEORA_APP_KEY = "";  // Optional app header sent as X-Oneora-Key

// Optional explicit overrides (left empty to derive automatically from ONEORA_API_BASE)
var AI_PROXY_URL = "";
var FEEDBACK_ENDPOINT = "";
var GEOCODER_URL = "";

// Feature flags — flip ai / cloudSync to true to re-enable without changing tool code.
var FEATURES = {
  ai: false,
  cloudSync: false
};

// Single top-level Ads feature flag & placeholder IDs (keep ADS_ENABLED = false for Free-First Launch).
// Web AdSense slots ONLY ever render on landing, SEO tool pages, and result pages AFTER CMP consent.
// Native Android AdMob slots ONLY ever render on Home, Category lists, and Result screens AFTER UMP/CMP consent.
var ADS_ENABLED = false;
var SUBSCRIPTION_ENABLED = false;

// Single source of truth for ONEORA Premium plans (Ready, switched OFF via SUBSCRIPTION_ENABLED = false).
// Play Billing product details always override fallback prices when Play Console products are configured.
var PLANS = {
  currency: "INR",
  symbol: "₹",
  manageUrl: "https://play.google.com/store/account/subscriptions?package=com.oneora.app",
  free: {
    id: "free",
    name: "ONEORA Free",
    badge: "Active Forever",
    tagline: "Every core offline tool, zero account required",
    monthlyInr: 0,
    yearlyInr: 0,
    productId: "",
    yearlyProductId: "",
    features: [
      { key: "core_tools", label: "All core PDF, Image, Office, Planner & Vault tools", status: "Available" },
      { key: "gps_camera_core", label: "GPS Map Camera with offline coordinates", status: "Available" },
      { key: "calculators_notes", label: "Money Manager, Calculators & Notes with reminders", status: "Available" }
    ]
  },
  plus: {
    id: "plus",
    name: "ONEORA Plus",
    badge: "Popular",
    tagline: "Ad-free & enhanced exports",
    monthlyInr: 49,
    yearlyInr: 399,
    productId: "oneora_plus_monthly",
    yearlyProductId: "oneora_plus_yearly",
    features: [
      { key: "no_ads", label: "No ads across Home, categories & results", status: "Available" },
      { key: "no_watermark", label: "No watermark on exports", status: "Available" },
      { key: "extra_gps_templates", label: "More GPS-camera stamp templates", status: "Available" },
      { key: "premium_themes", label: "Premium themes", status: "Available" },
      { key: "larger_batch", label: "Larger batch limits", status: "Available" }
    ]
  },
  pro: {
    id: "pro",
    name: "ONEORA Pro",
    badge: "Power Toolkit",
    tagline: "Everything in Plus + HD OCR & unlimited batch",
    monthlyInr: 99,
    yearlyInr: 799,
    productId: "oneora_pro_monthly",
    yearlyProductId: "oneora_pro_yearly",
    includes: "Everything in Plus, plus:",
    features: [
      { key: "bengali_ocr_hd", label: "Bengali OCR HD and searchable PDFs", status: "Available" },
      { key: "unlimited_batch", label: "Unlimited batch processing", status: "Available" },
      { key: "signature_library", label: "Signature and stamp library", status: "Available" },
      { key: "advanced_scan_modes", label: "Advanced scan modes", status: "Available" }
    ]
  },
  max: {
    id: "max",
    name: "ONEORA Max",
    badge: "Upcoming · Complete",
    tagline: "Everything in Pro + AI & Cloud Sync when launched",
    monthlyInr: 149,
    yearlyInr: 1199,
    productId: "oneora_max_monthly",
    yearlyProductId: "oneora_max_yearly",
    includes: "Everything in Pro, plus:",
    features: [
      { key: "oneora_ai_quota", label: "ONEORA AI with a monthly quota", status: "Upcoming" },
      { key: "cloud_backup_sync", label: "Cloud backup and sync", status: "Upcoming" },
      { key: "early_access", label: "Early access to new tools", status: "Available" }
    ]
  }
};

var ADSENSE_CLIENT_ID = ""; // e.g. "ca-pub-0000000000000000"
var ADSENSE_SLOTS = {
  landing: "",
  tool: "",
  result: "",
  home: "",
  category: ""
};
var ADMOB_SLOTS = {
  home: "",
  category: "",
  result: ""
};

(function (global) {
  "use strict";

  var APP_NAME = "ONEORA";
  var APP_VERSION = "4.7.0";
  var DEFAULT_TIMEOUT_MS = 25000;

  /* ------------------------------------------------------------------------
     API Base Resolution, apiUrl(path) & apiFetch(path, options)
     ------------------------------------------------------------------------ */
  function isPlaceholderBase(raw) {
    var val = String(raw || "").trim();
    if (!val) return false;
    return /YOUR-BACKEND|example\.com|your-domain/i.test(val);
  }

  function cleanEndpointUrl(raw) {
    var val = String(raw || "").trim();
    if (!val || isPlaceholderBase(val)) return "";
    if (/^https?:\/\//i.test(val)) return val.replace(/\/+$/, "");
    return "";
  }

  function isInstalledAppContext() {
    try {
      if (global.AndroidBridge && typeof global.AndroidBridge === "object") return true;
      var loc = global.location;
      if (!loc) return false;
      var proto = String(loc.protocol || "").toLowerCase();
      var host = String(loc.hostname || "").toLowerCase();
      if (proto === "file:" || proto === "capacitor:" || proto === "ionic:") return true;
      if (host === "appassets.androidplatform.net" || host === "android_asset") return true;
    } catch (e) {}
    return false;
  }

  function isLocalPreviewHost() {
    try {
      if (isInstalledAppContext()) return false;
      var host = global.location && global.location.hostname ? String(global.location.hostname).toLowerCase() : "";
      if (!host) return false;
      return host === "localhost" || host === "127.0.0.1" || host.slice(-8) === ".run.app";
    } catch (e) {}
    return false;
  }

  function getApiBase() {
    try {
      var stored = cleanEndpointUrl(global.localStorage && global.localStorage.getItem("oneora_api_base"));
      if (stored) return stored;
    } catch (e) {}
    if (isLocalPreviewHost()) return "";
    var configured = cleanEndpointUrl(ONEORA_API_BASE);
    if (configured) return configured;
    return "";
  }

  function getAppKey() {
    var key = String(ONEORA_APP_KEY || "").trim();
    if (key) return key;
    try {
      var stored = String((global.localStorage && global.localStorage.getItem("oneora_app_key")) || "").trim();
      if (stored) return stored;
    } catch (e) {}
    return "";
  }

  function isApiConfigured() {
    // Explicit placeholder string like "https://YOUR-BACKEND.vercel.app" counts as not configured
    if (isPlaceholderBase(ONEORA_API_BASE)) {
      return Boolean(getApiBase());
    }
    var base = getApiBase();
    if (base) return true;
    // Empty base means same-origin on the website, but cannot work in an installed APK/WebView
    return !isInstalledAppContext();
  }

  function isAiEnabled() {
    var flags = global.FEATURES || FEATURES;
    return Boolean(flags && flags.ai === true);
  }

  function isCloudSyncEnabled() {
    var flags = global.FEATURES || FEATURES;
    return Boolean(flags && flags.cloudSync === true);
  }

  function apiUrl(path) {
    var p = String(path || "").trim();
    if (!p) return getApiBase() || "";
    if (/^https?:\/\//i.test(p)) return p;
    var normPath = p.charAt(0) === "/" ? p : "/" + p;
    var base = getApiBase();
    return base ? base + normPath : normPath;
  }

  function formatApiError(status, serverMsg, code) {
    var cleanServer = String(serverMsg || "").trim();
    if (code === "NOT_CONFIGURED") {
      return "AI is not set up yet. Set ONEORA_API_BASE in oneora-config.js to connect your backend server.";
    }
    if (code === "OFFLINE") {
      return "Needs internet. You are currently offline — all offline tools and starter templates still work.";
    }
    if (code === "TIMEOUT") {
      return "The request timed out after 25 seconds. Please check your connection and try again.";
    }
    if (status === 401 || status === 403) {
      return cleanServer || "Access denied (401). Please check your ONEORA_APP_KEY configuration.";
    }
    if (status === 429) {
      return cleanServer || "Too many requests (429). Please wait a minute and try again.";
    }
    if (status >= 500 && status <= 599) {
      return cleanServer || ("Server error (" + status + "). The ONEORA backend is temporarily unavailable — please try again shortly.");
    }
    if (cleanServer) return cleanServer;
    if (status > 0) return "Request failed with status " + status + ".";
    return "Could not reach the ONEORA backend server. Check your internet connection and backend URL.";
  }

  function fetchWithTimeout(url, fetchOpts, timeoutMs) {
    var ms = Number(timeoutMs) > 0 ? Number(timeoutMs) : DEFAULT_TIMEOUT_MS;
    if (typeof global.AbortController === "function") {
      var controller = new global.AbortController();
      var timerId = setTimeout(function () {
        try { controller.abort(); } catch (e) {}
      }, ms);
      var merged = Object.assign({}, fetchOpts, { signal: controller.signal });
      return global.fetch(url, merged).then(
        function (res) {
          clearTimeout(timerId);
          return res;
        },
        function (err) {
          clearTimeout(timerId);
          if (err && err.name === "AbortError") {
            var tErr = new Error("Request timed out");
            tErr.code = "TIMEOUT";
            throw tErr;
          }
          throw err;
        }
      );
    }

    // ES2017 fallback for very old WebViews without AbortController
    return new Promise(function (resolve, reject) {
      var settled = false;
      var timerId = setTimeout(function () {
        if (settled) return;
        settled = true;
        var tErr = new Error("Request timed out");
        tErr.code = "TIMEOUT";
        reject(tErr);
      }, ms);
      global.fetch(url, fetchOpts).then(
        function (res) {
          if (settled) return;
          settled = true;
          clearTimeout(timerId);
          resolve(res);
        },
        function (err) {
          if (settled) return;
          settled = true;
          clearTimeout(timerId);
          reject(err);
        }
      );
    });
  }

  function delayMs(ms) {
    return new Promise(function (resolve) {
      setTimeout(resolve, ms);
    });
  }

  function apiFetch(path, options) {
    var opts = options && typeof options === "object" ? options : {};
    var rawPath = String(path || "").trim();
    if (!isAiEnabled() && /\/api\/ai(\/|$)/i.test(rawPath)) {
      return Promise.resolve({
        ok: false,
        status: 0,
        code: "FEATURE_DISABLED",
        data: null,
        error: "ONEORA AI is upcoming — coming soon."
      });
    }
    var isAbsoluteOverride = /^https?:\/\//i.test(rawPath);

    if (!isAbsoluteOverride && !isApiConfigured()) {
      return Promise.resolve({
        ok: false,
        status: 0,
        code: "NOT_CONFIGURED",
        data: null,
        error: formatApiError(0, "", "NOT_CONFIGURED")
      });
    }

    if (global.navigator && global.navigator.onLine === false) {
      return Promise.resolve({
        ok: false,
        status: 0,
        code: "OFFLINE",
        data: null,
        error: formatApiError(0, "", "OFFLINE")
      });
    }

    var targetUrl = apiUrl(path);
    var headers = {};
    if (opts.headers && typeof opts.headers === "object") {
      var hKeys = Object.keys(opts.headers);
      for (var i = 0; i < hKeys.length; i++) {
        headers[hKeys[i]] = opts.headers[hKeys[i]];
      }
    }

    var responseType = opts.responseType || "json";
    if (responseType === "json" && !headers["Accept"] && !headers["accept"]) {
      headers["Accept"] = "application/json";
    }
    if (opts.body && typeof opts.body === "string" && !headers["Content-Type"] && !headers["content-type"]) {
      headers["Content-Type"] = "application/json";
    }
    var appKey = getAppKey();
    if (appKey && !headers["X-Oneora-Key"] && !headers["x-oneora-key"]) {
      headers["X-Oneora-Key"] = appKey;
    }

    var fetchOpts = {
      method: opts.method || "GET",
      headers: headers,
      cache: "no-store"
    };
    if (opts.body !== undefined) {
      fetchOpts.body = opts.body;
    }

    var timeoutMs = typeof opts.timeoutMs === "number" ? opts.timeoutMs : DEFAULT_TIMEOUT_MS;
    var maxRetries = typeof opts.retries === "number" ? opts.retries : 1;

    function attempt(tryNum) {
      return fetchWithTimeout(targetUrl, fetchOpts, timeoutMs)
        .then(function (resp) {
          if (responseType === "arrayBuffer") {
            if (!resp.ok) {
              return resp.text().catch(function () { return ""; }).then(function (txt) {
                return {
                  ok: false,
                  status: resp.status,
                  code: "HTTP_" + resp.status,
                  data: null,
                  error: formatApiError(resp.status, txt, "HTTP_" + resp.status)
                };
              });
            }
            return resp.arrayBuffer().then(function (buf) {
              return { ok: true, status: resp.status, code: "OK", data: buf, error: "" };
            });
          }

          if (responseType === "text") {
            return resp.text().then(function (txt) {
              if (!resp.ok) {
                return {
                  ok: false,
                  status: resp.status,
                  code: "HTTP_" + resp.status,
                  data: txt,
                  error: formatApiError(resp.status, txt, "HTTP_" + resp.status)
                };
              }
              return { ok: true, status: resp.status, code: "OK", data: txt, error: "" };
            });
          }

          // Default JSON parsing (resilient against non-JSON proxy error pages)
          return resp.text().then(function (rawText) {
            var parsed = null;
            if (rawText) {
              try {
                parsed = JSON.parse(rawText);
              } catch (parseErr) {
                parsed = null;
              }
            }
            if (!resp.ok) {
              var serverMsg = parsed && typeof parsed.error === "string"
                ? parsed.error
                : (parsed && typeof parsed.message === "string" ? parsed.message : "");
              return {
                ok: false,
                status: resp.status,
                code: "HTTP_" + resp.status,
                data: parsed || {},
                error: formatApiError(resp.status, serverMsg, "HTTP_" + resp.status)
              };
            }
            if (parsed === null && rawText && rawText.trim().charAt(0) === "<") {
              // Caught HTML fallback page (e.g. SPA index.html returned instead of API JSON)
              return {
                ok: false,
                status: 502,
                code: "INVALID_BACKEND_RESPONSE",
                data: null,
                error: "The configured backend returned HTML instead of JSON. Check ONEORA_API_BASE in oneora-config.js."
              };
            }
            return {
              ok: true,
              status: resp.status,
              code: "OK",
              data: parsed || {},
              error: ""
            };
          });
        })
        .catch(function (err) {
          var isTimeout = Boolean(err && err.code === "TIMEOUT");
          if (!isTimeout && tryNum < maxRetries) {
            return delayMs(450).then(function () {
              return attempt(tryNum + 1);
            });
          }
          var code = isTimeout ? "TIMEOUT" : (global.navigator && global.navigator.onLine === false ? "OFFLINE" : "NETWORK_ERROR");
          return {
            ok: false,
            status: 0,
            code: code,
            data: null,
            error: formatApiError(0, "", code)
          };
        });
    }

    return attempt(0);
  }

  function getAiProxyUrl() {
    if (!isAiEnabled()) return "";
    var explicit = cleanEndpointUrl(AI_PROXY_URL);
    if (explicit) return explicit;
    try {
      var custom = cleanEndpointUrl(global.localStorage && global.localStorage.getItem("oneora_ai_proxy_url"));
      if (custom) return custom;
    } catch (e) {}
    if (!isApiConfigured()) return "";
    return apiUrl("/api/ai/chat");
  }

  function getFeedbackEndpoint() {
    var explicit = cleanEndpointUrl(FEEDBACK_ENDPOINT);
    if (explicit) return explicit;
    try {
      var custom = cleanEndpointUrl(global.localStorage && global.localStorage.getItem("oneora_feedback_endpoint"));
      if (custom) return custom;
    } catch (e) {}
    if (!isApiConfigured()) return "";
    return apiUrl("/api/feedback");
  }

  function cleanRouteOrUrl(raw) {
    var val = String(raw || "").trim();
    if (!val || isPlaceholderBase(val)) return "";
    if (val.charAt(0) === "/" && val.charAt(1) !== "/") return val.replace(/\/+$/, "");
    return cleanEndpointUrl(val);
  }

  function getGeocoderUrl() {
    var explicit = cleanRouteOrUrl(GEOCODER_URL);
    if (explicit) return apiUrl(explicit);
    try {
      var custom = cleanRouteOrUrl(global.localStorage && global.localStorage.getItem("oneora_geocoder_url"));
      if (custom) return apiUrl(custom);
    } catch (e) {}
    if (!isApiConfigured()) return "";
    return apiUrl("/api/geocode/reverse");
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

  function isAdsEnabled() {
    if (Boolean(ADS_ENABLED)) return true;
    try {
      if (global.OneoraMonetization && typeof global.OneoraMonetization.getConfig === "function") {
        var cfg = global.OneoraMonetization.getConfig();
        if (cfg && cfg.flags && cfg.flags.MONETIZATION_ENABLED && cfg.flags.ADS_ENABLED) {
          return true;
        }
      }
    } catch (e) {}
    return false;
  }

  var ADS_CONFIG = {
    enabled: Boolean(ADS_ENABLED),
    isAdsEnabled: isAdsEnabled,
    adSenseClientId: String(ADSENSE_CLIENT_ID || "").trim(),
    adSenseSlots: {
      landing: String((ADSENSE_SLOTS && ADSENSE_SLOTS.landing) || "").trim(),
      tool: String((ADSENSE_SLOTS && ADSENSE_SLOTS.tool) || "").trim(),
      result: String((ADSENSE_SLOTS && ADSENSE_SLOTS.result) || "").trim(),
      home: String((ADSENSE_SLOTS && ADSENSE_SLOTS.home) || "").trim(),
      category: String((ADSENSE_SLOTS && ADSENSE_SLOTS.category) || "").trim()
    },
    adMobSlots: {
      home: String((ADMOB_SLOTS && ADMOB_SLOTS.home) || "").trim(),
      category: String((ADMOB_SLOTS && ADMOB_SLOTS.category) || "").trim(),
      result: String((ADMOB_SLOTS && ADMOB_SLOTS.result) || "").trim()
    }
  };

  global.OneoraConfig = {
    APP_NAME: APP_NAME,
    APP_VERSION: APP_VERSION,
    SITE_URL: SITE_URL,
    FEATURES: FEATURES,
    PLANS: PLANS,
    SUBSCRIPTION_ENABLED: Boolean(SUBSCRIPTION_ENABLED),
    ONEORA_API_BASE: getApiBase(),
    ONEORA_APP_KEY: getAppKey(),
    AI_PROXY_URL: getAiProxyUrl(),
    FEEDBACK_ENDPOINT: getFeedbackEndpoint(),
    GEOCODER_URL: getGeocoderUrl(),
    ADS_ENABLED: Boolean(ADS_ENABLED),
    ADS: ADS_CONFIG,
    isInstalledAppContext: isInstalledAppContext,
    isAiEnabled: isAiEnabled,
    isCloudSyncEnabled: isCloudSyncEnabled,
    getApiBase: getApiBase,
    getAppKey: getAppKey,
    isApiConfigured: isApiConfigured,
    apiUrl: apiUrl,
    apiFetch: apiFetch,
    formatApiError: formatApiError,
    getAiProxyUrl: getAiProxyUrl,
    isAiConfigured: function () {
      return isAiEnabled() && Boolean(getAiProxyUrl());
    },
    getFeedbackEndpoint: getFeedbackEndpoint,
    isFeedbackConfigured: function () {
      return Boolean(getFeedbackEndpoint());
    },
    getGeocoderUrl: getGeocoderUrl,
    OCR: OCR_CONFIG
  };

  // Expose top-level helpers & backward-compatible aliases
  global.SITE_URL = SITE_URL;
  global.FEATURES = FEATURES;
  global.PLANS = PLANS;
  global.SUBSCRIPTION_ENABLED = Boolean(SUBSCRIPTION_ENABLED);
  global.apiUrl = apiUrl;
  global.apiFetch = apiFetch;
  global.AI_PROXY_URL = getAiProxyUrl();
  global.GEOCODER_URL = getGeocoderUrl();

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
      if (typeof global.haptic === "function") return global.haptic(ms || "light");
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
    },
    getSensorReading: function (sensorName) {
      var b = getBridge();
      if (!b || typeof b.getSensorReading !== "function" || !sensorName) return null;
      try {
        var raw = b.getSensorReading(String(sensorName));
        if (raw == null || raw === "") return null;
        if (typeof raw === "string") {
          try {
            return JSON.parse(raw);
          } catch (e1) {
            var num = Number(raw);
            return isFinite(num) ? num : null;
          }
        }
        return raw;
      } catch (e) {
        return null;
      }
    },
    showBannerAd: function (slotKey, personalized) {
      var b = getBridge();
      if (!b) return false;
      try {
        if (typeof b.showBannerAd === "function") {
          var unitId = (ADS_CONFIG.adMobSlots && ADS_CONFIG.adMobSlots[slotKey]) || String(slotKey || "home");
          b.showBannerAd(unitId, Boolean(personalized));
          return true;
        }
      } catch (e) {}
      return false;
    },
    hideBannerAd: function () {
      var b = getBridge();
      if (!b) return false;
      try {
        if (typeof b.hideBannerAd === "function") {
          b.hideBannerAd();
          return true;
        }
      } catch (e) {}
      return false;
    },
    updateAdConsent: function (personalized) {
      var b = getBridge();
      if (!b) return false;
      try {
        if (typeof b.updateAdConsent === "function") {
          b.updateAdConsent(Boolean(personalized));
          return true;
        }
      } catch (e) {}
      return false;
    }
  };

  /* ------------------------------------------------------------------------
     Unified File Sharing Helper — window.shareFile(blob, filename, options)
     Order of attempts:
       (a) AndroidBridge.shareBase64File(base64, filename, mimeType)
       (b) navigator.share({ files: [file], title, text })
       (c) Save locally + clear user message
     ------------------------------------------------------------------------ */
  function inferMimeFromName(filename, fallback) {
    if (fallback && String(fallback).trim()) return String(fallback).trim();
    var lower = String(filename || "").toLowerCase();
    if (/\.pdf$/.test(lower)) return "application/pdf";
    if (/\.jpe?g$/.test(lower)) return "image/jpeg";
    if (/\.png$/.test(lower)) return "image/png";
    if (/\.webp$/.test(lower)) return "image/webp";
    if (/\.xlsx$/.test(lower)) return "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
    if (/\.csv$/.test(lower)) return "text/csv";
    if (/\.docx$/.test(lower)) return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
    if (/\.zip$/.test(lower)) return "application/zip";
    if (/\.txt$/.test(lower)) return "text/plain";
    return "application/octet-stream";
  }

  function blobToBase64Payload(blob) {
    return new Promise(function (resolve, reject) {
      try {
        var reader = new FileReader();
        reader.onloadend = function () {
          var result = String(reader.result || "");
          var commaIdx = result.indexOf(",");
          resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
        };
        reader.onerror = function () {
          reject(new Error("Could not read file for sharing."));
        };
        reader.readAsDataURL(blob);
      } catch (err) {
        reject(err);
      }
    });
  }

  function triggerLocalSaveFallback(blob, safeName, mimeType) {
    try {
      global.__oneoraSuppressResultOverlay = true;
      if (global.utils && typeof global.utils.downloadBlob === "function") {
        global.utils.downloadBlob(blob, safeName);
      } else if (global.AndroidBridge && typeof global.AndroidBridge.saveBase64File === "function") {
        blobToBase64Payload(blob).then(function (b64) {
          global.AndroidBridge.saveBase64File(b64, safeName, mimeType);
        }).catch(function () {});
      } else {
        var url = URL.createObjectURL(blob);
        var a = document.createElement("a");
        a.href = url;
        a.download = safeName;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(function () {
          try { URL.revokeObjectURL(url); } catch (e) {}
        }, 4000);
      }
    } finally {
      setTimeout(function () {
        global.__oneoraSuppressResultOverlay = false;
      }, 150);
    }
    if (global.utils && typeof global.utils.showToast === "function") {
      global.utils.showToast(
        "Saved to Device",
        '"' + safeName + '" was saved locally — share it from your Downloads or Files app.',
        "info"
      );
    }
  }

  function shareFile(blob, filename, options) {
    if (!blob) return Promise.resolve({ ok: false, method: "none" });
    var opts = options && typeof options === "object" ? options : {};
    var safeName = String(filename || "ONEORA_File.pdf").trim() || "ONEORA_File.pdf";
    var mimeType = inferMimeFromName(safeName, opts.mimeType || blob.type);
    var shareTitle = opts.title || safeName;
    var shareText = opts.text || ("Shared via ONEORA: " + safeName);

    // (a) Native Android WebView bridge (preferred on Android APK)
    var bridge = getBridge();
    if (bridge && typeof bridge.shareBase64File === "function") {
      return blobToBase64Payload(blob)
        .then(function (b64) {
          bridge.shareBase64File(b64, safeName, mimeType);
          return { ok: true, method: "android_bridge" };
        })
        .catch(function () {
          triggerLocalSaveFallback(blob, safeName, mimeType);
          return { ok: true, method: "download_fallback" };
        });
    }

    // (b) Web Share API with files
    try {
      if (global.navigator && typeof global.navigator.share === "function" && typeof File === "function") {
        var fileObj = new File([blob], safeName, { type: mimeType });
        var canShareFiles = !global.navigator.canShare || global.navigator.canShare({ files: [fileObj] });
        if (canShareFiles) {
          return global.navigator.share({
            title: shareTitle,
            text: shareText,
            files: [fileObj]
          }).then(
            function () {
              return { ok: true, method: "web_share" };
            },
            function (err) {
              if (err && err.name === "AbortError") {
                return { ok: false, method: "cancelled" };
              }
              triggerLocalSaveFallback(blob, safeName, mimeType);
              return { ok: true, method: "download_fallback" };
            }
          );
        }
      }
    } catch (e) {}

    // (c) Save locally & inform user clearly
    triggerLocalSaveFallback(blob, safeName, mimeType);
    return Promise.resolve({ ok: true, method: "download_fallback" });
  }

  global.shareFile = shareFile;
  global.OneoraNative.shareFile = shareFile;
})(window);
