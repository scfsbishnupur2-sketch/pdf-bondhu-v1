/* ==========================================================================
   ONEORA — Unified Haptic Engine (Stage 4 · ES2017 · Android WebView Safe)
   API: haptic("light" | "select" | "medium" | "success" | "error")
   - Uses window.OneoraNative.haptic(type) when available
   - Falls back to navigator.vibrate(pattern)
   - Debounced to at most once every 60 ms
   - Settings toggle "Haptic feedback" (default ON, persisted in localStorage)
   - Never throws
   ========================================================================== */
(function (global) {
  "use strict";

  var STORAGE_KEY = "oneora_haptics_enabled_v1";
  var DEBOUNCE_MS = 60;
  var lastFiredAt = 0;

  var PATTERNS = {
    light: 8,
    select: 6,
    medium: 16,
    success: [10, 45, 22],
    error: [24, 40, 24]
  };

  function isEnabled() {
    try {
      var val = global.localStorage && global.localStorage.getItem(STORAGE_KEY);
      if (val === "0" || val === "false") return false;
      return true;
    } catch (e) {
      return true;
    }
  }

  function setEnabled(enabled) {
    var next = Boolean(enabled);
    try {
      if (global.localStorage) {
        global.localStorage.setItem(STORAGE_KEY, next ? "1" : "0");
      }
    } catch (e) {}
    try {
      if (typeof document !== "undefined") {
        document.documentElement.setAttribute("data-haptics", next ? "on" : "off");
        var toggle = document.getElementById("oneoraSettingHapticsToggle");
        if (toggle && toggle.checked !== next) toggle.checked = next;
        document.dispatchEvent(new CustomEvent("oneora:hapticschange", { detail: { enabled: next } }));
      }
    } catch (e) {}
    return next;
  }

  function normalizeType(input) {
    if (typeof input === "string") {
      var key = input.toLowerCase();
      if (Object.prototype.hasOwnProperty.call(PATTERNS, key)) return key;
      return "light";
    }
    if (Array.isArray(input)) {
      if (input.length >= 3 && input[0] >= 20) return "error";
      return "success";
    }
    if (typeof input === "number") {
      if (input <= 7) return "select";
      if (input <= 12) return "light";
      return "medium";
    }
    return "light";
  }

  function haptic(type) {
    try {
      if (!isEnabled()) return false;
      var now = Date.now();
      if (now - lastFiredAt < DEBOUNCE_MS) return false;
      lastFiredAt = now;

      var kind = normalizeType(type);
      var pattern = PATTERNS[kind] || PATTERNS.light;

      if (global.OneoraNative && typeof global.OneoraNative.haptic === "function") {
        global.OneoraNative.haptic(kind);
        return true;
      }

      if (global.navigator && typeof global.navigator.vibrate === "function") {
        if (global.navigator.userActivation && !global.navigator.userActivation.hasBeenActive) {
          return false;
        }
        global.navigator.vibrate(pattern);
        return true;
      }

      if (global.OneoraNative && typeof global.OneoraNative.vibrate === "function") {
        var ms = Array.isArray(pattern) ? pattern[0] : pattern;
        global.OneoraNative.vibrate(ms || 8);
        return true;
      }
    } catch (e) {}
    return false;
  }

  // Expose standard API + legacy alias so every module routes through one engine
  global.haptic = haptic;
  global.oneoraHaptic = haptic;
  global.OneoraHaptics = {
    haptic: haptic,
    trigger: haptic,
    isEnabled: isEnabled,
    setEnabled: setEnabled,
    toggle: function () {
      var next = setEnabled(!isEnabled());
      if (next) {
        lastFiredAt = 0;
        haptic("select");
      }
      return next;
    },
    PATTERNS: PATTERNS,
    STORAGE_KEY: STORAGE_KEY
  };

  /* ------------------------------------------------------------------------
     Global Passive Interaction Hooks (never blocks input, never throws)
     - Tap -> light
     - Tab / segment / toggle / select -> select
     - Sheet open / card expand -> medium
     - Long-press pin -> medium
     - Toast success / error -> success / error
     ------------------------------------------------------------------------ */
  function setupGlobalHapticHooks() {
    if (typeof document === "undefined") return;
    document.documentElement.setAttribute("data-haptics", isEnabled() ? "on" : "off");

    // 1. Tap / select / card expand via passive pointer & click delegation
    var SELECT_SELECTOR = [
      ".pb-nav-btn",
      ".oneora-seg-btn",
      ".scan-filter-chip",
      ".scan-sheet-filter-btn",
      ".oneora-scan-mode-chip",
      ".oneora-fb-type-chip",
      ".pastel-scale-btn",
      "[data-theme-mode]",
      "[data-set-lang]",
      "[data-set-persona]",
      "[role='tab']",
      "[role='switch']"
    ].join(",");

    var MEDIUM_SELECTOR = [
      ".pastel-cat-card",
      "[data-open-pastel-cat]",
      "#scanToolAdjust",
      "#scanSettingsBtn",
      "#scanLiveOptionsBtn",
      "#headerNotificationBtn",
      "#customizeQuickActionsBtn",
      "#oneoraDiagnosticsBtn"
    ].join(",");

    var TAP_SELECTOR = [
      "button",
      "a[href]",
      "[role='button']",
      ".pastel-tool-row",
      ".pb-tool-tile",
      ".oneora-profile-row",
      ".oneora-icon-btn",
      ".pastel-hero-card",
      ".oneora-qa-tile"
    ].join(",");

    document.addEventListener("click", function (ev) {
      try {
        var target = ev.target && ev.target.closest ? ev.target : null;
        if (!target) return;
        if (target.closest(MEDIUM_SELECTOR)) {
          haptic("medium");
          return;
        }
        if (target.closest(SELECT_SELECTOR)) {
          haptic("select");
          return;
        }
        if (target.closest(TAP_SELECTOR)) {
          haptic("light");
        }
      } catch (e) {}
    }, { passive: true, capture: true });

    // 2. Toggle / checkbox / radio / select changes -> select
    document.addEventListener("change", function (ev) {
      try {
        var t = ev.target;
        if (!t) return;
        var tag = (t.tagName || "").toLowerCase();
        if (tag === "select" || (tag === "input" && (t.type === "checkbox" || t.type === "radio"))) {
          haptic("select");
        }
      } catch (e) {}
    }, { passive: true });

    // 3. Long-press pin detection (450ms hold on pin / favourite / tool row)
    var longPressTimer = null;
    function clearLongPress() {
      if (longPressTimer) {
        clearTimeout(longPressTimer);
        longPressTimer = null;
      }
    }
    document.addEventListener("pointerdown", function (ev) {
      try {
        clearLongPress();
        var t = ev.target && ev.target.closest ? ev.target.closest("#toolContextPinBtn, [data-fav-toggle], .pastel-tool-row, .pb-tool-tile") : null;
        if (!t) return;
        longPressTimer = setTimeout(function () {
          haptic("medium");
        }, 450);
      } catch (e) {}
    }, { passive: true });
    document.addEventListener("pointerup", clearLongPress, { passive: true });
    document.addEventListener("pointercancel", clearLongPress, { passive: true });
    document.addEventListener("pointermove", clearLongPress, { passive: true });

    // 4. Wrap global utils.showToast once available so success/error toasts always trigger haptics
    function patchToastHaptics() {
      try {
        if (global.utils && typeof global.utils.showToast === "function" && !global.utils.showToast._hapticPatched) {
          var origToast = global.utils.showToast;
          var wrapped = function (title, msg, type) {
            if (type === "error") haptic("error");
            else if (type === "success") haptic("success");
            return origToast.apply(this, arguments);
          };
          wrapped._hapticPatched = true;
          global.utils.showToast = wrapped;
        }
      } catch (e) {}
    }
    patchToastHaptics();
    document.addEventListener("DOMContentLoaded", function () {
      patchToastHaptics();
      setTimeout(patchToastHaptics, 350);
    });
  }

  setupGlobalHapticHooks();
})(typeof window !== "undefined" ? window : this);
