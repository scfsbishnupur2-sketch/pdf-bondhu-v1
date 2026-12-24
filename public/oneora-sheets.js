/* ==========================================================================
   ONEORA — Stage 5 Spring Bottom Sheet Engine (ES2017 · Android WebView Safe)
   - Spring open (550ms cubic-bezier(.2,.9,.2,1)) + backdrop opacity fade
   - Drag-to-dismiss with release velocity (vy > 0.55 px/ms) & distance threshold
   - Rubber-band upward resistance & live backdrop opacity dimming while dragging
   - Haptics on open ("medium"), threshold cross ("select"), dismiss ("light")
   - Respects prefers-reduced-motion & html.oneora-reduce-effects
   - Never throws, never blocks input during animations
   ========================================================================== */
(function (global) {
  "use strict";

  var VELOCITY_DISMISS_PX_PER_MS = 0.55;
  var MIN_DRAG_START_PX = 6;
  var CLOSE_ANIM_MS = 260;

  var KNOWN_SHEET_IDS = [
    "pastelToolSheet",
    "pastelResultModal",
    "vaultExpirySheet",
    "vaultPdfMetaModal",
    "urDisplaySheet",
    "oneoraRateSheet",
    "oneoraReviewPromptModal",
    "oneoraChangelogSheet",
    "scanOptionsSheet",
    "scanModesSheet",
    "scanExtractTextSheet",
    "scanPipelineDebugModal",
    "oneoraDiagnosticsModal",
    "myFilesActionSheet",
    "adjustDrawer"
  ];

  function registerSheetWithNav(sheetEl, options) {
    if (!sheetEl || !sheetEl.id || !global.OneoraNav || typeof global.OneoraNav.push !== "function") return;
    var navId = "sheet:" + sheetEl.id;
    global.OneoraNav.push(navId, function () {
      var opts = options || {};
      closeSheet(sheetEl, function () {
        if (typeof opts.onClose === "function") opts.onClose();
        else triggerDefaultClose(sheetEl);
      });
    }, { kind: "sheet", elementId: sheetEl.id });
  }

  function unregisterSheetFromNav(sheetEl) {
    if (!sheetEl || !sheetEl.id || !global.OneoraNav || typeof global.OneoraNav.remove !== "function") return;
    global.OneoraNav.remove("sheet:" + sheetEl.id);
  }

  function fireHaptic(kind) {
    try {
      if (typeof global.haptic === "function") global.haptic(kind);
    } catch (e) {}
  }

  function isReduced() {
    try {
      var root = document.documentElement;
      if (root && (root.classList.contains("oneora-reduce-effects") || root.classList.contains("oneora-reduced-motion"))) {
        return true;
      }
      if (global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        return true;
      }
    } catch (e) {}
    return false;
  }

  function findPanel(sheetEl) {
    if (!sheetEl) return null;
    var panel = sheetEl.querySelector(".pastel-sheet-panel, .oneora-scan-sheet, [data-sheet-panel]");
    if (panel) return panel;
    // Fallback: pick the last non-backdrop child box (many sheets have a backdrop div + content div)
    var children = sheetEl.children;
    for (var i = children.length - 1; i >= 0; i--) {
      var child = children[i];
      if (!child || child.tagName === "SCRIPT" || child.tagName === "STYLE") continue;
      if (child.getAttribute("data-sheet-backdrop") === "1") continue;
      var cls = String(child.className || "");
      if (cls.indexOf("inset-0") !== -1 && cls.indexOf("relative") === -1) continue;
      return child;
    }
    return sheetEl.firstElementChild;
  }

  function findBackdropLayer(sheetEl, panelEl) {
    if (!sheetEl) return null;
    var explicit = sheetEl.querySelector("[data-sheet-backdrop]");
    if (explicit) return explicit;
    var children = sheetEl.children;
    for (var i = 0; i < children.length; i++) {
      var child = children[i];
      if (child !== panelEl && String(child.className || "").indexOf("inset-0") !== -1) {
        return child;
      }
    }
    return sheetEl;
  }

  function clearInlineStyles(sheetEl, panelEl, backdropEl) {
    if (panelEl) {
      panelEl.style.transform = "";
      panelEl.style.transition = "";
      panelEl.style.willChange = "";
    }
    if (backdropEl) {
      backdropEl.style.opacity = "";
      backdropEl.style.transition = "";
    }
    if (sheetEl) {
      sheetEl.classList.remove("oneora-sheet-dragging", "oneora-sheet-closing", "oneora-sheet-open");
    }
  }

  function openSheet(sheetEl, options) {
    if (!sheetEl) return;
    attachSheet(sheetEl, options);
    var opts = options || {};
    var panel = findPanel(sheetEl);
    var backdrop = findBackdropLayer(sheetEl, panel);

    if (sheetEl._oneoraCloseTimer) {
      clearTimeout(sheetEl._oneoraCloseTimer);
      sheetEl._oneoraCloseTimer = null;
    }

    clearInlineStyles(sheetEl, panel, backdrop);
    sheetEl.style.visibility = "";
    sheetEl.style.pointerEvents = "";
    sheetEl.removeAttribute("aria-hidden");
    sheetEl.classList.remove("hidden");
    sheetEl.classList.add("flex", "oneora-sheet-managed");
    registerSheetWithNav(sheetEl, opts);

    if (!opts.silent) {
      fireHaptic(opts.haptic || "medium");
    }

    if (isReduced() || !panel) {
      sheetEl.classList.add("oneora-sheet-open");
      return;
    }

    // Prepare compositor-only spring entrance
    panel.style.willChange = "transform, opacity";
    panel.style.transition = "none";
    panel.style.transform = "translate3d(0, 100%, 0)";
    if (backdrop === sheetEl) {
      sheetEl.style.transition = "none";
      sheetEl.style.opacity = "0";
    } else if (backdrop) {
      backdrop.style.transition = "none";
      backdrop.style.opacity = "0";
    }

    // Force layout flush once, then spring to resting position
    void panel.offsetHeight;

    requestAnimationFrame(function () {
      sheetEl.classList.add("oneora-sheet-open");
      panel.style.transition = "transform var(--dur-sheet, 550ms) var(--ease-spring, cubic-bezier(0.2, 0.9, 0.2, 1))";
      panel.style.transform = "translate3d(0, 0, 0)";
      if (backdrop) {
        backdrop.style.transition = "opacity 300ms ease";
        backdrop.style.opacity = "1";
      }
      setTimeout(function () {
        if (!sheetEl.classList.contains("oneora-sheet-dragging") && !sheetEl.classList.contains("oneora-sheet-closing")) {
          panel.style.willChange = "";
          panel.style.transition = "";
          panel.style.transform = "";
          if (backdrop) {
            backdrop.style.transition = "";
            backdrop.style.opacity = "";
          }
        }
      }, 580);
    });
  }

  function triggerDefaultClose(sheetEl) {
    if (!sheetEl) return;
    if (typeof sheetEl._oneoraCustomClose === "function") {
      sheetEl._oneoraCustomClose();
      return;
    }
    var closeBtn = sheetEl.querySelector(
      "[data-sheet-close], #pastelSheetCloseBtn, #pastelResultCloseBtn, #vaultExpirySheetCloseBtn, #oneoraRateSheetCloseBtn, [aria-label^='Close']"
    );
    if (closeBtn && !closeBtn.disabled && closeBtn.getAttribute("data-sheet-no-auto") !== "1") {
      // Avoid infinite loop if the close button calls OneoraSheets.close
      if (!sheetEl._oneoraInCloseCall) {
        closeBtn.click();
        if (sheetEl.classList.contains("hidden")) return;
      }
    }
    sheetEl.classList.add("hidden");
    sheetEl.classList.remove("flex");
  }

  function closeSheet(sheetEl, onAfterClose, options) {
    if (!sheetEl) {
      if (typeof onAfterClose === "function") onAfterClose();
      return;
    }
    unregisterSheetFromNav(sheetEl);
    var opts = options || {};
    var panel = findPanel(sheetEl);
    var backdrop = findBackdropLayer(sheetEl, panel);

    if (sheetEl.classList.contains("hidden")) {
      if (typeof onAfterClose === "function") onAfterClose();
      return;
    }

    if (sheetEl._oneoraCloseTimer) {
      clearTimeout(sheetEl._oneoraCloseTimer);
      sheetEl._oneoraCloseTimer = null;
    }

    if (!opts.silent) {
      fireHaptic("light");
    }

    if (isReduced() || !panel) {
      clearInlineStyles(sheetEl, panel, backdrop);
      sheetEl.classList.add("hidden");
      sheetEl.classList.remove("flex");
      sheetEl.style.visibility = "hidden";
      sheetEl.style.pointerEvents = "none";
      sheetEl.setAttribute("aria-hidden", "true");
      if (typeof onAfterClose === "function") onAfterClose();
      return;
    }

    sheetEl.classList.add("oneora-sheet-closing");
    panel.style.willChange = "transform";
    var dur = opts.fast ? 200 : CLOSE_ANIM_MS;
    panel.style.transition = "transform " + dur + "ms cubic-bezier(0.32, 0.72, 0, 1)";
    panel.style.transform = "translate3d(0, 105%, 0)";

    if (backdrop) {
      backdrop.style.transition = "opacity " + dur + "ms ease";
      backdrop.style.opacity = "0";
    }

    sheetEl._oneoraCloseTimer = setTimeout(function () {
      sheetEl._oneoraCloseTimer = null;
      sheetEl._oneoraInCloseCall = true;
      try {
        clearInlineStyles(sheetEl, panel, backdrop);
        sheetEl.classList.add("hidden");
        sheetEl.classList.remove("flex");
        sheetEl.style.visibility = "hidden";
        sheetEl.style.pointerEvents = "none";
        sheetEl.setAttribute("aria-hidden", "true");
        if (typeof onAfterClose === "function") onAfterClose();
      } finally {
        sheetEl._oneoraInCloseCall = false;
      }
    }, dur + 20);
  }

  function isInteractiveControl(el) {
    if (!el || !el.closest) return false;
    return Boolean(el.closest("input, textarea, select, [contenteditable='true'], .oneora-no-sheet-drag"));
  }

  function attachDragToDismiss(sheetEl, options) {
    var panel = findPanel(sheetEl);
    if (!panel || panel.dataset.oneoraDragBound === "1") return;
    panel.dataset.oneoraDragBound = "1";
    var backdrop = findBackdropLayer(sheetEl, panel);

    var tracking = false;
    var dragging = false;
    var startY = 0;
    var startX = 0;
    var currentDy = 0;
    var panelHeight = 360;
    var thresholdCrossed = false;
    var samples = [];

    function pushSample(y) {
      var now = Date.now();
      samples.push({ y: y, t: now });
      while (samples.length > 6 || (samples.length > 2 && now - samples[0].t > 95)) {
        samples.shift();
      }
    }

    function computeVelocity() {
      if (samples.length < 2) return 0;
      var first = samples[0];
      var last = samples[samples.length - 1];
      var dt = Math.max(1, last.t - first.t);
      return (last.y - first.y) / dt; // px/ms (+ = downward)
    }

    function canStartFromTarget(target) {
      if (isInteractiveControl(target)) return false;
      var isHandle = target && target.closest && target.closest(".oneora-sheet-handle, [data-sheet-handle]");
      if (isHandle) return true;
      // Allow dragging from top area or anywhere when panel is scrolled to top
      if (panel.scrollTop > 2) return false;
      // Check if an inner scrollable child is scrolled down
      var cur = target;
      while (cur && cur !== panel) {
        if (cur.scrollTop && cur.scrollTop > 2) return false;
        cur = cur.parentElement;
      }
      return true;
    }

    function onStart(clientX, clientY, target) {
      if (sheetEl.classList.contains("hidden") || sheetEl.classList.contains("oneora-sheet-closing")) return;
      if (!canStartFromTarget(target)) return;
      tracking = true;
      dragging = false;
      startX = clientX;
      startY = clientY;
      currentDy = 0;
      thresholdCrossed = false;
      panelHeight = Math.max(220, panel.getBoundingClientRect().height || 360);
      samples = [{ y: clientY, t: Date.now() }];
    }

    function onMove(clientX, clientY, cancelableEvent) {
      if (!tracking) return;
      var dx = clientX - startX;
      var dy = clientY - startY;

      if (!dragging) {
        if (Math.abs(dy) < MIN_DRAG_START_PX && Math.abs(dx) < MIN_DRAG_START_PX) return;
        // Horizontal gesture or upward scroll inside content -> release drag lock
        if (Math.abs(dx) > Math.abs(dy) * 1.15) {
          tracking = false;
          return;
        }
        if (dy < 0 && panel.scrollHeight > panel.clientHeight + 4) {
          tracking = false;
          return;
        }
        dragging = true;
        sheetEl.classList.add("oneora-sheet-dragging");
        panel.style.willChange = "transform";
        panel.style.transition = "none";
        if (backdrop) backdrop.style.transition = "none";
      }

      if (cancelableEvent && cancelableEvent.cancelable && dy > 0) {
        cancelableEvent.preventDefault();
      }

      pushSample(clientY);
      // 1:1 downward pull; soft rubber-band upward pull
      var visualDy = dy >= 0 ? dy : dy * 0.18;
      currentDy = visualDy;
      panel.style.transform = "translate3d(0, " + visualDy.toFixed(1) + "px, 0)";

      if (backdrop && dy >= 0) {
        var progress = Math.min(1, dy / (panelHeight * 1.1));
        backdrop.style.opacity = String(Math.max(0.45, 1 - progress * 0.55).toFixed(3));
      }

      var threshold = Math.min(136, panelHeight * 0.34);
      if (!thresholdCrossed && dy > threshold) {
        thresholdCrossed = true;
        fireHaptic("select");
      } else if (thresholdCrossed && dy < threshold * 0.75) {
        thresholdCrossed = false;
      }
    }

    function onEnd() {
      if (!tracking) return;
      tracking = false;
      if (!dragging) return;
      dragging = false;
      sheetEl.classList.remove("oneora-sheet-dragging");

      var velocity = computeVelocity();
      var threshold = Math.min(136, panelHeight * 0.34);
      var shouldDismiss = currentDy > threshold || (velocity > VELOCITY_DISMISS_PX_PER_MS && currentDy > 28);

      if (shouldDismiss) {
        var fast = velocity > 0.9;
        closeSheet(sheetEl, function () {
          if (options && typeof options.onClose === "function") {
            options.onClose();
          } else {
            triggerDefaultClose(sheetEl);
          }
        }, { fast: fast });
      } else {
        // Spring back cleanly
        panel.style.transition = "transform 420ms var(--ease-spring, cubic-bezier(0.2, 0.9, 0.2, 1))";
        panel.style.transform = "translate3d(0, 0, 0)";
        if (backdrop) {
          backdrop.style.transition = "opacity 280ms ease";
          backdrop.style.opacity = "1";
        }
        setTimeout(function () {
          if (!dragging && !sheetEl.classList.contains("oneora-sheet-closing")) {
            panel.style.transition = "";
            panel.style.transform = "";
            panel.style.willChange = "";
            if (backdrop) {
              backdrop.style.transition = "";
              backdrop.style.opacity = "";
            }
          }
        }, 440);
      }
    }

    // Touch events (passive start/end, non-passive move only when dragging down)
    panel.addEventListener("touchstart", function (e) {
      if (!e.touches || e.touches.length !== 1) return;
      onStart(e.touches[0].clientX, e.touches[0].clientY, e.target);
    }, { passive: true });

    panel.addEventListener("touchmove", function (e) {
      if (!tracking || !e.touches || e.touches.length !== 1) return;
      onMove(e.touches[0].clientX, e.touches[0].clientY, e);
    }, { passive: false });

    panel.addEventListener("touchend", onEnd, { passive: true });
    panel.addEventListener("touchcancel", onEnd, { passive: true });

    // Mouse drag support on desktop/trackpad (only from handle pill so text selection stays natural)
    var mouseDown = false;
    panel.addEventListener("mousedown", function (e) {
      if (e.button !== 0) return;
      var handle = e.target && e.target.closest && e.target.closest(".oneora-sheet-handle, [data-sheet-handle]");
      if (!handle) return;
      mouseDown = true;
      onStart(e.clientX, e.clientY, e.target);
    });
    global.addEventListener("mousemove", function (e) {
      if (!mouseDown) return;
      onMove(e.clientX, e.clientY, e);
    });
    global.addEventListener("mouseup", function () {
      if (!mouseDown) return;
      mouseDown = false;
      onEnd();
    });
  }

  function attachSheet(sheetEl, options) {
    if (!sheetEl) return;
    if (options && typeof options.onClose === "function") {
      sheetEl._oneoraCustomClose = options.onClose;
    }
    if (sheetEl.dataset.oneoraSheetAttached === "1") return;
    sheetEl.dataset.oneoraSheetAttached = "1";
    sheetEl.classList.add("oneora-sheet-managed");

    attachDragToDismiss(sheetEl, options || {});

    // Watch external hidden -> visible toggles so every legacy sheet gets spring open + haptics too
    if (typeof MutationObserver !== "undefined") {
      var wasHidden = sheetEl.classList.contains("hidden");
      var obs = new MutationObserver(function () {
        var isHidden = sheetEl.classList.contains("hidden");
        if (wasHidden && !isHidden && !sheetEl.classList.contains("oneora-sheet-open") && !sheetEl.classList.contains("oneora-sheet-closing")) {
          sheetEl.style.visibility = "";
          sheetEl.style.pointerEvents = "";
          sheetEl.removeAttribute("aria-hidden");
          var panel = findPanel(sheetEl);
          var backdrop = findBackdropLayer(sheetEl, panel);
          registerSheetWithNav(sheetEl, options || {});
          fireHaptic("medium");
          if (!isReduced() && panel) {
            panel.style.willChange = "transform";
            panel.style.transition = "none";
            panel.style.transform = "translate3d(0, 100%, 0)";
            if (backdrop) {
              backdrop.style.transition = "none";
              backdrop.style.opacity = "0";
            }
            void panel.offsetHeight;
            requestAnimationFrame(function () {
              sheetEl.classList.add("oneora-sheet-open");
              panel.style.transition = "transform var(--dur-sheet, 550ms) var(--ease-spring, cubic-bezier(0.2, 0.9, 0.2, 1))";
              panel.style.transform = "translate3d(0, 0, 0)";
              if (backdrop) {
                backdrop.style.transition = "opacity 300ms ease";
                backdrop.style.opacity = "1";
              }
              setTimeout(function () {
                if (!sheetEl.classList.contains("oneora-sheet-dragging") && !sheetEl.classList.contains("oneora-sheet-closing")) {
                  panel.style.willChange = "";
                  panel.style.transition = "";
                  panel.style.transform = "";
                  if (backdrop) {
                    backdrop.style.transition = "";
                    backdrop.style.opacity = "";
                  }
                }
              }, 580);
            });
          } else {
            sheetEl.classList.add("oneora-sheet-open");
          }
        } else if (!wasHidden && isHidden) {
          sheetEl.classList.remove("oneora-sheet-open", "oneora-sheet-dragging", "oneora-sheet-closing");
          unregisterSheetFromNav(sheetEl);
        }
        wasHidden = isHidden;
      });
      obs.observe(sheetEl, { attributes: true, attributeFilter: ["class"] });
    }
  }

  function attachAll() {
    for (var i = 0; i < KNOWN_SHEET_IDS.length; i++) {
      var el = document.getElementById(KNOWN_SHEET_IDS[i]);
      if (el) attachSheet(el);
    }
    var marked = document.querySelectorAll(".pastel-sheet-backdrop, [data-oneora-sheet]");
    for (var j = 0; j < marked.length; j++) {
      attachSheet(marked[j]);
    }
  }

  global.OneoraSheets = {
    open: openSheet,
    close: closeSheet,
    attach: attachSheet,
    attachAll: attachAll
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", attachAll);
  } else {
    attachAll();
  }
})(window);
