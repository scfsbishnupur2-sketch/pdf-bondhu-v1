/* ==========================================================================
   ONEORA — Stage 4 Central Back & Layer Stack Manager (ES2017 · WebView Safe)
   - Single source of truth for screen, sub-hub, sheet, modal, viewer & result layers
   - Unified handling for Android hardware back (handleAndroidBackPress),
     left-edge swipe-back gesture, browser popstate, and on-screen Back buttons
   - Double-tap Back on empty Home stack shows toast and exits cleanly
   ========================================================================== */
(function (global) {
  "use strict";

  var DOUBLE_BACK_EXIT_MS = 2000;
  var SWIPE_EDGE_MAX_X = 28;
  var SWIPE_MIN_DX = 68;

  var layers = [];
  if (typeof global.history !== "undefined" && "scrollRestoration" in global.history) {
    try { global.history.scrollRestoration = "manual"; } catch (e) {}
  }
  var isPopping = false;
  var lastExitBackMs = 0;
  var isHomeChecker = null;
  var returnHomeFn = null;
  var historyDepth = 0;
  var skipPopstateCount = 0;
  var historySyncTimer = null;

  function fireHaptic(kind) {
    try {
      if (typeof global.haptic === "function") global.haptic(kind);
    } catch (e) {}
  }

  function isNativeAndroid() {
    return Boolean(global.AndroidBridge);
  }

  function isHomeScreen() {
    if (typeof isHomeChecker === "function") {
      try {
        return Boolean(isHomeChecker());
      } catch (e) {}
    }
    var home = document.getElementById("homeDashboard");
    return Boolean(home && !home.classList.contains("hidden"));
  }

  function isLayerAlive(layer) {
    if (!layer) return false;
    if (typeof layer.checkVisible === "function") {
      try {
        return Boolean(layer.checkVisible());
      } catch (e) {
        return false;
      }
    }
    if (layer.elementId) {
      var el = document.getElementById(layer.elementId);
      if (!el || !el.isConnected || el.classList.contains("hidden")) {
        return false;
      }
    }
    return true;
  }

  function pruneDeadLayers() {
    if (!layers.length) return;
    var next = [];
    for (var i = 0; i < layers.length; i++) {
      if (isLayerAlive(layers[i])) {
        next.push(layers[i]);
      }
    }
    layers = next;
  }

  function syncBrowserHistoryNow() {
    historySyncTimer = null;
    if (isNativeAndroid() || isPopping) return;
    if (typeof global.history === "undefined" || typeof global.history.pushState !== "function") return;
    try {
      pruneDeadLayers();
      var targetDepth = layers.length;
      if (historyDepth < targetDepth) {
        while (historyDepth < targetDepth) {
          global.history.pushState({ oneoraNavDepth: historyDepth + 1 }, "");
          historyDepth += 1;
        }
      } else if (historyDepth > targetDepth) {
        var diff = historyDepth - targetDepth;
        historyDepth = targetDepth;
        skipPopstateCount += 1;
        if (typeof global.history.go === "function") {
          global.history.go(-diff);
        }
      }
    } catch (e) {}
  }

  function scheduleBrowserHistorySync() {
    if (isNativeAndroid()) return;
    if (historySyncTimer) return;
    historySyncTimer = setTimeout(syncBrowserHistoryNow, 0);
  }

  function trNav(key, fallback) {
    try {
      if (global.OneoraI18n && typeof global.OneoraI18n.t === "function") {
        var res = global.OneoraI18n.t(key, fallback);
        if (res && res !== key) return res;
      }
    } catch (e) {}
    return fallback;
  }

  function showExitToast() {
    var titleTxt = trNav("pressBackExitTitle", "Press back again to exit");
    var msgTxt = trNav("pressBackExitMsg", "Tap back again within 2 seconds to exit ONEORA.");
    if (global.utils && typeof global.utils.showToast === "function") {
      global.utils.showToast(titleTxt, msgTxt, "info");
      return;
    }
    var existing = document.getElementById("oneoraExitBackToast");
    if (existing && existing.parentNode) existing.parentNode.removeChild(existing);
    var toast = document.createElement("div");
    toast.id = "oneoraExitBackToast";
    toast.textContent = titleTxt;
    toast.style.cssText =
      "position:fixed;left:50%;bottom:88px;transform:translateX(-50%);z-index:9999;" +
      "background:rgba(43,34,54,0.94);color:#FFF9F2;padding:10px 18px;border-radius:999px;" +
      "font-size:13px;font-weight:700;box-shadow:0 12px 28px rgba(0,0,0,0.28);pointer-events:none;";
    document.body.appendChild(toast);
    setTimeout(function () {
      if (toast && toast.parentNode) toast.parentNode.removeChild(toast);
    }, 1900);
  }

  function push(id, closeFn, opts) {
    if (!id || typeof closeFn !== "function") return;
    var options = opts || {};
    if (!options.allowDuplicate) {
      remove(id);
    }
    layers.push({
      id: String(id),
      kind: options.kind || "modal",
      closeFn: closeFn,
      elementId: options.elementId ? String(options.elementId) : "",
      checkVisible: typeof options.checkVisible === "function" ? options.checkVisible : null,
      ts: Date.now()
    });
    lastExitBackMs = 0;
    scheduleBrowserHistorySync();
  }

  function remove(id) {
    if (!id) return false;
    var key = String(id);
    var before = layers.length;
    layers = layers.filter(function (item) {
      return item.id !== key;
    });
    if (layers.length !== before) {
      scheduleBrowserHistorySync();
    }
    return layers.length !== before;
  }

  function clear(filterFn) {
    var before = layers.length;
    if (typeof filterFn !== "function") {
      layers = [];
      if (before > 0) scheduleBrowserHistorySync();
      return;
    }
    layers = layers.filter(function (item) {
      try {
        return !filterFn(item);
      } catch (e) {
        return true;
      }
    });
    if (layers.length !== before) {
      scheduleBrowserHistorySync();
    }
  }

  function has(id) {
    var key = String(id || "");
    for (var i = layers.length - 1; i >= 0; i--) {
      if (layers[i].id === key && isLayerAlive(layers[i])) return true;
    }
    return false;
  }

  function peek() {
    pruneDeadLayers();
    return layers.length ? layers[layers.length - 1] : null;
  }

  function size() {
    pruneDeadLayers();
    return layers.length;
  }

  function pop(popOpts) {
    if (isPopping) return false;
    isPopping = true;
    var opts = popOpts || {};
    try {
      while (layers.length > 0) {
        var top = layers.pop();
        if (!isLayerAlive(top)) continue;
        lastExitBackMs = 0;
        try {
          top.closeFn();
        } catch (err) {
          if (typeof console !== "undefined" && console.warn) {
            console.warn("[OneoraNav] closeFn error for", top.id, err);
          }
        }
        if (!opts.fromPopstate) {
          scheduleBrowserHistorySync();
        }
        return true;
      }
      return false;
    } finally {
      isPopping = false;
    }
  }

  function handleBack(backOpts) {
    var opts = backOpts || {};
    if (pop(opts)) {
      return true;
    }
    if (!isHomeScreen()) {
      lastExitBackMs = 0;
      if (typeof returnHomeFn === "function") {
        try {
          returnHomeFn();
          return true;
        } catch (e) {}
      }
      if (typeof global.openOneoraTool === "function") {
        global.openOneoraTool("homeDashboard", { transition: "back", _fromNavPop: true });
        return true;
      }
      return false;
    }
    // Empty stack on Home: double-tap Back to exit with a toast
    if (isNativeAndroid() && typeof global.AndroidBridge.exitApp !== "function") {
      return false;
    }
    var now = Date.now();
    if (lastExitBackMs > 0 && now - lastExitBackMs < DOUBLE_BACK_EXIT_MS) {
      lastExitBackMs = 0;
      if (isNativeAndroid() && typeof global.AndroidBridge.exitApp === "function") {
        try {
          global.AndroidBridge.exitApp();
          return true;
        } catch (e) {}
      }
      return false;
    }
    lastExitBackMs = now;
    fireHaptic("light");
    showExitToast();
    return true;
  }

  // Browser / PWA multi-depth History API support (skipped inside Android WebView where MainActivity handles back)
  if (!isNativeAndroid() && typeof global.addEventListener === "function") {
    global.addEventListener("popstate", function () {
      if (skipPopstateCount > 0) {
        skipPopstateCount -= 1;
        return;
      }
      if (historyDepth > 0) historyDepth -= 1;
      pruneDeadLayers();
      if (layers.length > 0 || !isHomeScreen()) {
        handleBack({ fromPopstate: true });
        scheduleBrowserHistorySync();
      }
    });
  }

  // Left-edge swipe-back gesture recognizer
  (function initEdgeSwipeBack() {
    var tracking = false;
    var activeSwipe = false;
    var startX = 0;
    var startY = 0;
    var currentDx = 0;
    var hintEl = null;

    function ensureHintEl() {
      if (hintEl && hintEl.isConnected) return hintEl;
      hintEl = document.createElement("div");
      hintEl.id = "oneoraEdgeBackHint";
      hintEl.setAttribute("aria-hidden", "true");
      hintEl.style.cssText =
        "position:fixed;left:8px;top:50%;width:42px;height:42px;border-radius:999px;" +
        "display:flex;align-items:center;justify-content:center;pointer-events:none;z-index:9990;" +
        "background:rgba(91,63,208,0.92);color:#fff;box-shadow:0 10px 24px rgba(32,20,56,0.32);" +
        "opacity:0;transform:translate3d(-52px,-50%,0) scale(0.8);transition:opacity 140ms ease,transform 160ms ease;";
      hintEl.innerHTML =
        '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>';
      if (document.body) document.body.appendChild(hintEl);
      return hintEl;
    }

    function hideHint() {
      if (!hintEl) return;
      hintEl.style.opacity = "0";
      hintEl.style.transform = "translate3d(-52px,-50%,0) scale(0.8)";
    }

    function shouldIgnoreTarget(target) {
      if (!target || !target.closest) return false;
      return Boolean(target.closest('[data-no-swipe-back], canvas, .cropper-container, input[type="range"], .no-drag'));
    }

    document.addEventListener("touchstart", function (ev) {
      if (!ev.touches || ev.touches.length !== 1) return;
      var t = ev.touches[0];
      if (t.clientX > SWIPE_EDGE_MAX_X || t.clientY < 44) return;
      pruneDeadLayers();
      if (!layers.length && isHomeScreen()) return;
      if (shouldIgnoreTarget(ev.target)) return;
      tracking = true;
      activeSwipe = false;
      startX = t.clientX;
      startY = t.clientY;
      currentDx = 0;
    }, { passive: true });

    document.addEventListener("touchmove", function (ev) {
      if (!tracking || !ev.touches || ev.touches.length !== 1) return;
      var t = ev.touches[0];
      var dx = t.clientX - startX;
      var dy = t.clientY - startY;
      if (!activeSwipe) {
        if (Math.abs(dy) > 22 && Math.abs(dy) > dx) {
          tracking = false;
          hideHint();
          return;
        }
        if (dx > 16 && dx > Math.abs(dy) * 1.4) {
          activeSwipe = true;
        } else {
          return;
        }
      }
      currentDx = Math.max(0, dx);
      var hint = ensureHintEl();
      if (hint) {
        var progress = Math.min(1, currentDx / SWIPE_MIN_DX);
        var tx = Math.round(-24 + progress * 34);
        hint.style.opacity = String(Math.min(1, progress * 1.1));
        hint.style.transform = "translate3d(" + tx + "px,-50%,0) scale(" + (0.85 + progress * 0.2).toFixed(2) + ")";
        hint.style.background = currentDx >= SWIPE_MIN_DX ? "rgba(15,118,110,0.96)" : "rgba(91,63,208,0.88)";
      }
    }, { passive: true });

    function onTouchEnd() {
      if (!tracking) return;
      var shouldPop = activeSwipe && currentDx >= SWIPE_MIN_DX;
      tracking = false;
      activeSwipe = false;
      currentDx = 0;
      hideHint();
      if (shouldPop) {
        fireHaptic("light");
        handleBack();
      }
    }

    document.addEventListener("touchend", onTouchEnd, { passive: true });
    document.addEventListener("touchcancel", onTouchEnd, { passive: true });
  })();

  // Declarative Back button delegation ([data-oneora-back])
  document.addEventListener("click", function (ev) {
    var btn = ev.target && ev.target.closest ? ev.target.closest("[data-oneora-back]") : null;
    if (!btn) return;
    fireHaptic("light");
    handleBack();
  });

  // Central Escape key handling for modals, sheets, viewers, results, and screens
  document.addEventListener("keydown", function (ev) {
    if (!ev || ev.key !== "Escape") return;
    var top = peek();
    var target = ev.target;
    var tag = target && target.tagName ? target.tagName.toUpperCase() : "";
    var isTyping = Boolean(
      target && (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target.isContentEditable)
    );
    if (top && top.kind !== "screen") {
      ev.preventDefault();
      handleBack();
      return;
    }
    if (!isTyping && (!isHomeScreen() || top)) {
      ev.preventDefault();
      handleBack();
    }
  });

  // Expose THE single central hardware back handler
  global.handleAndroidBackPress = handleBack;

  global.OneoraNav = {
    push: push,
    remove: remove,
    pop: pop,
    peek: peek,
    has: has,
    clear: clear,
    size: size,
    handleBack: handleBack,
    syncHistory: scheduleBrowserHistorySync,
    setHomeChecker: function (fn) {
      isHomeChecker = typeof fn === "function" ? fn : null;
    },
    setReturnHomeFn: function (fn) {
      returnHomeFn = typeof fn === "function" ? fn : null;
    }
  };
})(window);
