/* ==========================================================================
   ONEORA — Stage 4 Design Foundation, Motion, Performance & Home Controller
   - Auto-detects low-end devices (deviceMemory <= 3, hardwareConcurrency <= 4,
     no backdrop-filter, prefers-reduced-transparency) + "Reduce effects" toggle
   - Respects prefers-reduced-motion (disables 3D tilt, shine sweep, stagger)
   - Wires Settings toggles: "Haptic feedback" & "Reduce effects"
   - Smooth 480ms theme transition helper
   - Home 36px large title -> collapsing frosted centred header on scroll
   - Hero card subtle 3D tilt + shine sweep guard
   - Home count-up stats from real local usage data
   - Floating glass tab bar with ONE sliding glossy capsule + bouncing icon
   - Home pull-to-refresh gesture with haptic threshold feedback
   Target: ES2017, Android WebView compatible, 60 fps compositor-only animations
   ========================================================================== */
(function (global) {
  "use strict";

  var REDUCE_KEY = "oneora_reduce_effects_v1";

  function fireHaptic(kind) {
    if (typeof global.haptic === "function") {
      global.haptic(kind);
    }
  }

  /* ------------------------------------------------------------------------
     1. Device Capability Detection & "Reduce effects" / Reduced Motion
     ------------------------------------------------------------------------ */
  function detectBackdropSupport() {
    try {
      if (global.CSS && typeof global.CSS.supports === "function") {
        return global.CSS.supports("backdrop-filter", "blur(4px)") ||
          global.CSS.supports("-webkit-backdrop-filter", "blur(4px)");
      }
    } catch (e) {}
    return false;
  }

  function detectReducedTransparency() {
    try {
      return Boolean(global.matchMedia && global.matchMedia("(prefers-reduced-transparency: reduce)").matches);
    } catch (e) {
      return false;
    }
  }

  function detectReducedMotion() {
    try {
      return Boolean(global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches);
    } catch (e) {
      return false;
    }
  }

  function detectLowEndDevice() {
    var nav = global.navigator || {};
    var mem = typeof nav.deviceMemory === "number" ? nav.deviceMemory : null;
    var cores = typeof nav.hardwareConcurrency === "number" ? nav.hardwareConcurrency : null;
    var lowMem = mem !== null && mem <= 3;
    var lowCpu = cores !== null && cores <= 4;
    var noBlur = !detectBackdropSupport();
    var redTrans = detectReducedTransparency();
    return {
      isLowEnd: lowMem || lowCpu || noBlur || redTrans,
      lowMem: lowMem,
      lowCpu: lowCpu,
      noBlur: noBlur,
      redTrans: redTrans,
      mem: mem,
      cores: cores
    };
  }

  var deviceProfile = detectLowEndDevice();

  function getSavedReduceOverride() {
    try {
      var raw = global.localStorage && global.localStorage.getItem(REDUCE_KEY);
      if (raw === "1" || raw === "true") return true;
      if (raw === "0" || raw === "false") return false;
    } catch (e) {}
    return null;
  }

  function isEffectsReduced() {
    var saved = getSavedReduceOverride();
    if (saved !== null) return saved;
    return deviceProfile.isLowEnd;
  }

  function isMotionReduced() {
    return detectReducedMotion() || isEffectsReduced();
  }

  function applyPerformanceClasses() {
    var root = document.documentElement;
    var reducedEffects = isEffectsReduced();
    var reducedMotion = detectReducedMotion();
    root.classList.toggle("oneora-reduce-effects", reducedEffects);
    root.classList.toggle("oneora-reduced-motion", reducedMotion);
    var isNativeAndroid = Boolean(global.AndroidBridge) ||
      (global.location && global.location.hostname === "appassets.androidplatform.net");
    root.classList.toggle("oneora-native-android", isNativeAndroid);

    var toggle = document.getElementById("oneoraSettingReduceEffectsToggle");
    if (toggle && toggle.checked !== reducedEffects) {
      toggle.checked = reducedEffects;
    }
    var hint = document.getElementById("oneoraSettingReduceEffectsHint");
    if (hint) {
      var saved = getSavedReduceOverride();
      if (saved === null && deviceProfile.isLowEnd) {
        hint.textContent = "Auto-enabled for smooth 60 fps on this device (solid surfaces & shorter animations)";
      } else if (reducedEffects) {
        hint.textContent = "On · Solid surfaces, faster transitions, ambient orbs & tilt paused";
      } else {
        hint.textContent = "Off · Full frosted glass, glossy depth, 3D hero tilt & ambient motion";
      }
    }
  }

  function setReduceEffects(val) {
    var next = Boolean(val);
    try {
      if (global.localStorage) {
        global.localStorage.setItem(REDUCE_KEY, next ? "1" : "0");
      }
    } catch (e) {}
    applyPerformanceClasses();
    fireHaptic("select");
    return next;
  }

  // Apply immediately before first paint when possible
  try {
    applyPerformanceClasses();
  } catch (e) {}

  /* ------------------------------------------------------------------------
     2. Smooth 480ms Theme Toggle Cross-Fade
     ------------------------------------------------------------------------ */
  var themeTransitionTimer = null;
  function triggerThemeTransition() {
    if (isMotionReduced()) return;
    var root = document.documentElement;
    root.classList.add("oneora-theme-transition");
    if (themeTransitionTimer) clearTimeout(themeTransitionTimer);
    themeTransitionTimer = setTimeout(function () {
      root.classList.remove("oneora-theme-transition");
    }, 540);
  }

  /* ------------------------------------------------------------------------
     3. Floating Glass Tab Bar — ONE Sliding Glossy Capsule + Bouncing Icon
     ------------------------------------------------------------------------ */
  var capsuleEl = null;
  var navTabsEl = null;

  function ensureNavCapsule() {
    navTabsEl = document.getElementById("navTabs");
    if (!navTabsEl) return null;
    capsuleEl = document.getElementById("navSlidingCapsule");
    if (!capsuleEl) {
      capsuleEl = document.createElement("span");
      capsuleEl.id = "navSlidingCapsule";
      capsuleEl.className = "oneora-nav-capsule";
      capsuleEl.setAttribute("aria-hidden", "true");
      navTabsEl.style.position = "relative";
      navTabsEl.insertBefore(capsuleEl, navTabsEl.firstChild);
    }
    return capsuleEl;
  }

  function positionNavCapsule(animateBounce) {
    var cap = ensureNavCapsule();
    if (!cap || !navTabsEl) return;
    var activeBtn = navTabsEl.querySelector(".pb-nav-btn.pb-nav-active");
    if (!activeBtn) {
      cap.style.opacity = "0";
      return;
    }
    var listRect = navTabsEl.getBoundingClientRect();
    var btnRect = activeBtn.getBoundingClientRect();
    if (listRect.width <= 0 || btnRect.width <= 0) return;

    var dx = btnRect.left - listRect.left;
    var dy = btnRect.top - listRect.top;
    cap.style.width = Math.round(btnRect.width) + "px";
    cap.style.height = Math.round(btnRect.height) + "px";
    cap.style.opacity = "1";
    cap.style.transform = "translate3d(" + Math.round(dx) + "px, " + Math.round(dy) + "px, 0)";

    if (animateBounce && !isMotionReduced()) {
      var iconWrap = activeBtn.querySelector(".pb-nav-icon-wrap");
      if (iconWrap) {
        iconWrap.classList.remove("is-tab-bouncing");
        void iconWrap.offsetWidth;
        iconWrap.classList.add("is-tab-bouncing");
      }
    }
  }

  function initSlidingTabCapsule() {
    ensureNavCapsule();
    positionNavCapsule(false);

    if (navTabsEl) {
      navTabsEl.addEventListener("click", function (ev) {
        var btn = ev.target && ev.target.closest ? ev.target.closest(".pb-nav-btn") : null;
        if (!btn) return;
        fireHaptic("select");
        requestAnimationFrame(function () {
          positionNavCapsule(true);
        });
      });

      // Observe class changes on nav buttons (e.g. programmatic openOneoraTool)
      if (typeof MutationObserver !== "undefined") {
        var mo = new MutationObserver(function () {
          requestAnimationFrame(function () {
            positionNavCapsule(false);
          });
        });
        navTabsEl.querySelectorAll(".pb-nav-btn").forEach(function (btn) {
          mo.observe(btn, { attributes: true, attributeFilter: ["class"] });
        });
      }
    }

    var resizeTimer = null;
    global.addEventListener("resize", function () {
      if (resizeTimer) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        positionNavCapsule(false);
      }, 90);
    }, { passive: true });
  }

  /* ------------------------------------------------------------------------
     4. Home 36px Large Title -> Collapsing Centred Frosted Header on Scroll
     ------------------------------------------------------------------------ */
  function initCollapsingHomeHeader() {
    var header = document.querySelector(".oneora-header");
    var collapsedTitle = document.getElementById("headerCollapsedTitle");
    var homeSection = document.getElementById("homeDashboard");
    var largeHeaderBlock = document.getElementById("homeLargeTitleBlock");
    if (!header) return;

    var brandWordmark = document.getElementById("headerBrandWordmark");
    var rafPending = false;
    function updateScrollState() {
      rafPending = false;
      var y = global.scrollY || global.pageYOffset || 0;
      var homeVisible = homeSection && !homeSection.classList.contains("hidden");
      var isScrolled = y > 18;
      var isCollapsed = homeVisible && y > 54;

      header.classList.toggle("is-scrolled", isScrolled);
      header.classList.toggle("is-home-collapsed", isCollapsed);
      if (collapsedTitle) {
        collapsedTitle.classList.toggle("is-visible", isCollapsed);
        collapsedTitle.setAttribute("aria-hidden", isCollapsed ? "false" : "true");
      }
      if (brandWordmark) {
        brandWordmark.setAttribute("aria-hidden", isCollapsed ? "true" : "false");
      }
      if (largeHeaderBlock && homeVisible && !isMotionReduced()) {
        var progress = Math.min(1, Math.max(0, y / 76));
        largeHeaderBlock.style.opacity = String(1 - progress * 0.45);
        largeHeaderBlock.style.transform = "translate3d(0, " + Math.round(-progress * 6) + "px, 0)";
      } else if (largeHeaderBlock) {
        largeHeaderBlock.style.opacity = "";
        largeHeaderBlock.style.transform = "";
      }
    }

    global.addEventListener("scroll", function () {
      if (!rafPending) {
        rafPending = true;
        requestAnimationFrame(updateScrollState);
      }
    }, { passive: true });

    document.addEventListener("oneora:sectionchange", function () {
      requestAnimationFrame(updateScrollState);
    });

    updateScrollState();
  }

  /* ------------------------------------------------------------------------
     5. Hero Card Subtle 3D Tilt (Compositor Transform Only)
     ------------------------------------------------------------------------ */
  function initHero3DTilt() {
    var hero = document.getElementById("homeHeroScanCard");
    if (!hero) return;
    var rafId = 0;

    function resetTilt() {
      if (rafId) cancelAnimationFrame(rafId);
      hero.style.transform = "";
      hero.classList.remove("is-tilting");
    }

    hero.addEventListener("pointermove", function (ev) {
      if (isMotionReduced()) return;
      if (ev.pointerType === "touch") return;
      var rect = hero.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      var nx = (ev.clientX - rect.left) / rect.width - 0.5;
      var ny = (ev.clientY - rect.top) / rect.height - 0.5;
      var rotY = Math.max(-5, Math.min(5, nx * 9));
      var rotX = Math.max(-4, Math.min(4, -ny * 7));

      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(function () {
        hero.classList.add("is-tilting");
        hero.style.transform = "perspective(960px) rotateX(" + rotX.toFixed(2) + "deg) rotateY(" + rotY.toFixed(2) + "deg) translate3d(0, -2px, 0)";
      });
    }, { passive: true });

    hero.addEventListener("pointerleave", resetTilt, { passive: true });
    hero.addEventListener("pointercancel", resetTilt, { passive: true });
  }

  /* ------------------------------------------------------------------------
     6. Home Count-Up Stats (Real Local Data — Zero Fake Telemetry)
     ------------------------------------------------------------------------ */
  function readRealHomeStats() {
    var filesProcessed = 0;
    var daysStreak = 1;
    var vaultSaved = 0;
    try {
      var taskCount = parseInt(global.localStorage.getItem("oneora_profile_task_count") || "0", 10) || 0;
      var procCount = parseInt(global.localStorage.getItem("oneora_processed_count") || "0", 10) || 0;
      var recents = JSON.parse(global.localStorage.getItem("oneora_recent_docs_v2") || "[]");
      var recentLen = Array.isArray(recents) ? recents.length : 0;
      filesProcessed = Math.max(taskCount, procCount, recentLen);

      var days = JSON.parse(global.localStorage.getItem("oneora_profile_usage_days") || "[]");
      if (Array.isArray(days) && days.length > 0) {
        daysStreak = Math.max(1, days.length);
      }

      var vaultMeta = JSON.parse(global.localStorage.getItem("oneora_vault_docs_v2") || "[]");
      if (Array.isArray(vaultMeta)) vaultSaved = vaultMeta.length;
    } catch (e) {}
    return {
      toolsTotal: 85,
      filesProcessed: filesProcessed,
      daysUsed: daysStreak,
      vaultSaved: vaultSaved
    };
  }

  function animateCountUp(el, target, suffix) {
    if (!el) return;
    var endVal = Math.max(0, Number(target) || 0);
    var suf = suffix || "";
    if (isMotionReduced() || endVal === 0) {
      el.textContent = String(endVal) + suf;
      return;
    }
    var duration = 680;
    var startAt = performance.now();
    function step(now) {
      var t = Math.min(1, (now - startAt) / duration);
      var eased = 1 - Math.pow(1 - t, 3);
      var current = Math.round(eased * endVal);
      el.textContent = String(current) + suf;
      if (t < 1) {
        requestAnimationFrame(step);
      } else {
        el.textContent = String(endVal) + suf;
      }
    }
    requestAnimationFrame(step);
  }

  function refreshHomeCountUpStats(animate) {
    var stats = readRealHomeStats();
    var strip = document.getElementById("homeStatsStrip");
    if (strip) {
      var hasActivity = stats.filesProcessed >= 1;
      strip.classList.toggle("hidden", !hasActivity);
      if (!hasActivity) return;
    }

    var elTools = document.getElementById("homeStatToolsCount");
    var elFiles = document.getElementById("homeStatFilesCount");
    var elDays = document.getElementById("homeStatDaysCount");

    if (animate) {
      animateCountUp(elTools, stats.toolsTotal, "+");
      animateCountUp(elFiles, stats.filesProcessed, "");
      animateCountUp(elDays, stats.daysUsed, "d");
    } else {
      if (elTools) elTools.textContent = stats.toolsTotal + "+";
      if (elFiles) elFiles.textContent = String(stats.filesProcessed);
      if (elDays) elDays.textContent = stats.daysUsed + "d";
    }
  }

  /* ------------------------------------------------------------------------
     7. Home Pull-to-Refresh Gesture (Passive Touch + Haptic Threshold)
     ------------------------------------------------------------------------ */
  function initHomePullToRefresh() {
    var home = document.getElementById("homeDashboard");
    var indicator = document.getElementById("homePullRefreshPill");
    if (!home || !indicator) return;

    var startY = 0;
    var pulling = false;
    var thresholdHit = false;
    var THRESHOLD = 66;

    home.addEventListener("touchstart", function (ev) {
      if ((global.scrollY || 0) > 2 || !ev.touches || ev.touches.length !== 1) return;
      startY = ev.touches[0].clientY;
      pulling = true;
      thresholdHit = false;
    }, { passive: true });

    home.addEventListener("touchmove", function (ev) {
      if (!pulling || !ev.touches || ev.touches.length !== 1) return;
      var dy = ev.touches[0].clientY - startY;
      if (dy <= 6) {
        indicator.classList.remove("is-pulling", "is-ready");
        return;
      }
      var clamped = Math.min(90, dy * 0.55);
      indicator.classList.add("is-pulling");
      indicator.style.transform = "translate3d(-50%, " + Math.round(clamped) + "px, 0)";
      if (dy >= THRESHOLD && !thresholdHit) {
        thresholdHit = true;
        indicator.classList.add("is-ready");
        indicator.textContent = "Release to refresh";
        fireHaptic("medium");
      } else if (dy < THRESHOLD) {
        indicator.classList.remove("is-ready");
        indicator.textContent = "Pull to refresh";
      }
    }, { passive: true });

    function endPull() {
      if (!pulling) return;
      pulling = false;
      if (thresholdHit) {
        indicator.textContent = "Updated";
        fireHaptic("success");
        refreshHomeCountUpStats(true);
        document.dispatchEvent(new CustomEvent("oneora:homerefresh"));
      }
      setTimeout(function () {
        indicator.classList.remove("is-pulling", "is-ready");
        indicator.style.transform = "";
        indicator.textContent = "Pull to refresh";
      }, thresholdHit ? 420 : 120);
    }

    home.addEventListener("touchend", endPull, { passive: true });
    home.addEventListener("touchcancel", endPull, { passive: true });
  }

  /* ------------------------------------------------------------------------
     8. Wire Settings Toggles ("Haptic feedback" & "Reduce effects")
     ------------------------------------------------------------------------ */
  function initSettingsToggles() {
    var hapticToggle = document.getElementById("oneoraSettingHapticsToggle");
    if (hapticToggle) {
      hapticToggle.checked = global.OneoraHaptics ? global.OneoraHaptics.isEnabled() : true;
      hapticToggle.addEventListener("change", function () {
        var on = Boolean(hapticToggle.checked);
        if (global.OneoraHaptics) global.OneoraHaptics.setEnabled(on);
        if (on) fireHaptic("select");
      });
    }

    var reduceToggle = document.getElementById("oneoraSettingReduceEffectsToggle");
    if (reduceToggle) {
      reduceToggle.checked = isEffectsReduced();
      reduceToggle.addEventListener("change", function () {
        setReduceEffects(reduceToggle.checked);
      });
    }

    // Listen to OS reduced-motion / reduced-transparency changes live
    try {
      if (global.matchMedia) {
        var mqMotion = global.matchMedia("(prefers-reduced-motion: reduce)");
        var mqTrans = global.matchMedia("(prefers-reduced-transparency: reduce)");
        var onMediaChange = function () {
          deviceProfile = detectLowEndDevice();
          applyPerformanceClasses();
        };
        if (typeof mqMotion.addEventListener === "function") {
          mqMotion.addEventListener("change", onMediaChange);
          mqTrans.addEventListener("change", onMediaChange);
        }
      }
    } catch (e) {}

    applyPerformanceClasses();
  }

  /* ------------------------------------------------------------------------
     9. Stage 7: Remaining Screens Motion, Staggered Entrances, Dark Mode
        Transition & Delegated Haptics (Reader, Vault, Money, AI, Profile,
        Settings & All Tool Lists)
     ------------------------------------------------------------------------ */
  function animateSectionEntrance(sectionId) {
    if (!sectionId || sectionId === "dashboardTab" || isMotionReduced()) return;
    var sec = document.getElementById(sectionId);
    if (!sec) return;

    var selector = [
      ".pastel-stage3-card",
      ".pastel-kpi-tile",
      ".oneora-profile-row",
      ".pastel-hero-card",
      ".oneora-cat-card",
      ".oneora-tool-card",
      "[data-open-tool]",
      "#vaultFilesList > div",
      "#recentFilesList > div"
    ].join(", ");

    var nodes = sec.querySelectorAll(selector);
    if (!nodes || !nodes.length) return;

    var count = 0;
    for (var i = 0; i < nodes.length && count < 8; i++) {
      var el = nodes[i];
      if (!el || el.offsetParent === null) continue;
      // Avoid animating nested child if ancestor is already queued
      if (el.parentElement && el.parentElement.closest && el.parentElement.closest(".oneora-stagger-in")) {
        continue;
      }
      el.classList.remove("oneora-stagger-in");
      el.style.setProperty("--stagger-idx", String(count));
      void el.offsetWidth;
      el.classList.add("oneora-stagger-in");
      count++;
      (function (targetEl, delayMs) {
        setTimeout(function () {
          targetEl.classList.remove("oneora-stagger-in");
          targetEl.style.removeProperty("--stagger-idx");
        }, delayMs + 520);
      })(el, count * 60);
    }
  }

  function animateProfileStatsCountUp() {
    var ids = ["oneoraStatFilesProcessed", "oneoraStatDaysUsed"];
    ids.forEach(function (id) {
      var el = document.getElementById(id);
      if (!el) return;
      var raw = String(el.textContent || "").replace(/[^0-9]/g, "");
      var target = parseInt(raw, 10);
      if (isNaN(target) || target <= 0) return;
      animateCountUp(el, target, "");
    });
  }

  var activeSectionForBattery = "dashboardTab";
  function syncAmbientBatteryPause() {
    var root = document.documentElement;
    var hidden = Boolean(document.hidden);
    var offHome = activeSectionForBattery !== "dashboardTab" && activeSectionForBattery !== "homeDashboard";
    root.classList.toggle("oneora-bg-paused", hidden || offHome);
  }

  function initRemainingScreensMotionAndHaptics() {
    // 0. Battery Saver: pause infinite ambient orbs & hero shine when backgrounded or off Home
    document.addEventListener("visibilitychange", syncAmbientBatteryPause);
    syncAmbientBatteryPause();

    // 1. Staggered entrance on every screen change + Profile stats count-up + battery pause sync
    document.addEventListener("oneora:sectionchange", function (ev) {
      var secId = ev && ev.detail ? ev.detail.sectionId : "";
      if (!secId) return;
      activeSectionForBattery = secId;
      syncAmbientBatteryPause();
      requestAnimationFrame(function () {
        animateSectionEntrance(secId);
        if (secId === "homeDashboard") {
          refreshHomeCountUpStats(false);
        } else if (secId === "profileSettingsTab") {
          setTimeout(animateProfileStatsCountUp, 80);
        }
      });
    });

    // 2. Smooth 480ms dark-mode cross-fade + haptics on Theme, Language, Font, Persona & Tool Lists
    document.addEventListener("click", function (ev) {
      var target = ev.target && ev.target.closest ? ev.target.closest(
        "[data-theme-mode], #themeToggle, #headerThemeToggle, [data-set-lang], [data-font-scale], [data-set-persona], .pastel-pill-tab, .pb-doc-format-btn, .oneora-profile-row, .oneora-fb-chip, [data-extra-tab], [data-info-doc]"
      ) : null;
      if (!target) return;

      if (target.matches("[data-theme-mode], #themeToggle, #headerThemeToggle")) {
        triggerThemeTransition();
        fireHaptic("select");
        return;
      }
      if (target.matches("[data-set-lang], [data-font-scale], [data-set-persona], .pastel-pill-tab, .pb-doc-format-btn, .oneora-fb-chip, [data-extra-tab]")) {
        fireHaptic("select");
        return;
      }
      if (target.matches(".oneora-profile-row, [data-info-doc]")) {
        fireHaptic("light");
      }
    }, true);
  }

  /* ------------------------------------------------------------------------
     9B. Reusable Segmented Tabs Controller (Sliding Pill + Haptics + Persistence)
     ------------------------------------------------------------------------ */
  var segTabContainers = [];
  var segResizeObserver = null;

  function ensureSegResizeObserver() {
    if (segResizeObserver || typeof ResizeObserver !== "function") return;
    segResizeObserver = new ResizeObserver(function (entries) {
      for (var i = 0; i < entries.length; i++) {
        syncSegPill(entries[i].target, true);
      }
    });
  }

  function escapeSegHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function getSavedSegTab(storageKey, validIds, fallback) {
    if (storageKey) {
      try {
        var saved = localStorage.getItem(storageKey);
        if (saved && (!Array.isArray(validIds) || !validIds.length || validIds.indexOf(saved) !== -1)) {
          return saved;
        }
      } catch (e) {}
    }
    return fallback || (Array.isArray(validIds) && validIds[0]) || "";
  }

  function saveSegTab(storageKey, tabId) {
    if (!storageKey || !tabId) return;
    try {
      localStorage.setItem(storageKey, String(tabId));
    } catch (e) {}
  }

  function syncSegPill(containerEl, immediate) {
    if (!containerEl) return;
    var pill = containerEl.querySelector(".oneora-seg-tabs-pill");
    var activeBtn = containerEl.querySelector(".oneora-seg-tab-btn.is-active");
    if (!pill || !activeBtn) return;

    var w = activeBtn.offsetWidth;
    var x = activeBtn.offsetLeft;
    if (!w) return;

    if (immediate) {
      pill.style.transition = "none";
    }
    pill.style.width = w + "px";
    pill.style.transform = "translate3d(" + x + "px, 0, 0)";
    pill.style.opacity = "1";
    containerEl.classList.add("has-pill-ready");

    if (immediate) {
      void pill.offsetWidth;
      pill.style.transition = "";
    }

    // Smoothly keep active tab inside scrollable horizontal strip
    if (containerEl.scrollWidth > containerEl.clientWidth + 4) {
      var targetLeft = Math.max(0, x - (containerEl.clientWidth - w) / 2);
      if (Math.abs(containerEl.scrollLeft - targetLeft) > 8) {
        try {
          containerEl.scrollTo({
            left: targetLeft,
            behavior: immediate || isMotionReduced() ? "auto" : "smooth"
          });
        } catch (e) {
          containerEl.scrollLeft = targetLeft;
        }
      }
    }
  }

  function syncAllVisibleSegPills() {
    for (var i = segTabContainers.length - 1; i >= 0; i--) {
      var el = segTabContainers[i];
      if (!el || !el.isConnected) {
        segTabContainers.splice(i, 1);
        continue;
      }
      if (el.offsetWidth > 0) {
        syncSegPill(el, true);
      }
    }
  }

  function registerSegContainer(containerEl) {
    if (!containerEl) return;
    if (segTabContainers.indexOf(containerEl) === -1) {
      segTabContainers.push(containerEl);
      ensureSegResizeObserver();
      if (segResizeObserver) segResizeObserver.observe(containerEl);
    }
    requestAnimationFrame(function () {
      syncSegPill(containerEl, true);
    });
  }

  function renderSegTabsHtml(opts) {
    opts = opts || {};
    var tabs = Array.isArray(opts.tabs) ? opts.tabs : [];
    var attrName = opts.attrName || "data-seg-tab";
    var activeTab = opts.activeTab || (tabs[0] && tabs[0].id) || "";
    var storageAttr = opts.storageKey ? ' data-seg-storage="' + escapeSegHtml(opts.storageKey) + '"' : "";
    var groupAttr = opts.groupId ? ' data-seg-group="' + escapeSegHtml(opts.groupId) + '"' : "";
    var cls = "oneora-seg-tabs" + (opts.equal ? " is-equal" : "") + (opts.className ? " " + opts.className : "");

    var html = '<div class="' + cls + '" role="tablist"' + groupAttr + storageAttr + '>';
    html += '<span class="oneora-seg-tabs-pill" aria-hidden="true"></span>';
    for (var i = 0; i < tabs.length; i++) {
      var t = tabs[i];
      var isAct = t.id === activeTab;
      var extra = opts.extraAttr ? " " + opts.extraAttr(t) : "";
      html +=
        '<button type="button" role="tab" aria-selected="' + (isAct ? "true" : "false") + '" ' +
        attrName + '="' + escapeSegHtml(t.id) + '"' + extra +
        ' class="oneora-seg-tab-btn' + (isAct ? " is-active" : "") + '">' +
        escapeSegHtml(t.label) +
        "</button>";
    }
    html += "</div>";
    return html;
  }

  function bindSegTabs(containerEl, opts) {
    if (!containerEl) return;
    opts = opts || {};
    var attrName = opts.attrName || "data-seg-tab";
    var storageKey = opts.storageKey || containerEl.getAttribute("data-seg-storage") || "";
    var buttons = containerEl.querySelectorAll(".oneora-seg-tab-btn");

    registerSegContainer(containerEl);

    if (opts.activeTab) {
      for (var i = 0; i < buttons.length; i++) {
        var b = buttons[i];
        var act = b.getAttribute(attrName) === opts.activeTab;
        b.classList.toggle("is-active", act);
        b.setAttribute("aria-selected", act ? "true" : "false");
      }
      requestAnimationFrame(function () {
        syncSegPill(containerEl, Boolean(opts.immediate));
      });
    }

    containerEl.onclick = function (ev) {
      var btn = ev.target && ev.target.closest ? ev.target.closest(".oneora-seg-tab-btn") : null;
      if (!btn || !containerEl.contains(btn)) return;
      var nextId = btn.getAttribute(attrName) || "";
      if (!nextId) return;

      fireHaptic("select");
      if (storageKey) saveSegTab(storageKey, nextId);

      var all = containerEl.querySelectorAll(".oneora-seg-tab-btn");
      for (var j = 0; j < all.length; j++) {
        var matched = all[j] === btn;
        all[j].classList.toggle("is-active", matched);
        all[j].setAttribute("aria-selected", matched ? "true" : "false");
      }
      syncSegPill(containerEl, false);
      if (typeof opts.onChange === "function") {
        opts.onChange(nextId, btn);
      }
    };
  }

  function enhanceStaticSegTabs(rootEl, opts) {
    if (!rootEl) return null;
    opts = opts || {};
    var bar = opts.barEl || rootEl.querySelector(".oneora-seg-tabs");
    if (!bar) return null;

    var attrName = opts.attrName || "data-seg-tab";
    var panelAttr = opts.panelAttr || "data-seg-panel";
    var panelSelector = opts.panelSelector || "[" + panelAttr + "]";
    var storageKey = opts.storageKey || bar.getAttribute("data-seg-storage") || "";

    var buttons = bar.querySelectorAll(".oneora-seg-tab-btn");
    var validIds = [];
    for (var i = 0; i < buttons.length; i++) {
      var id = buttons[i].getAttribute(attrName);
      if (id) validIds.push(id);
    }

    var panels = rootEl.querySelectorAll(panelSelector);
    function panelMatches(panelEl, tabId) {
      var raw = panelEl.getAttribute(panelAttr) || panelEl.id || "";
      var tokens = raw.split(/\s+/);
      return tokens.indexOf(tabId) !== -1;
    }

    function applyTab(nextId, fromUser) {
      if (validIds.indexOf(nextId) === -1) nextId = validIds[0] || "";
      if (!nextId) return;
      if (storageKey) saveSegTab(storageKey, nextId);

      for (var j = 0; j < buttons.length; j++) {
        var b = buttons[j];
        var matched = b.getAttribute(attrName) === nextId;
        b.classList.toggle("is-active", matched);
        b.setAttribute("aria-selected", matched ? "true" : "false");
      }
      for (var k = 0; k < panels.length; k++) {
        var p = panels[k];
        var show = panelMatches(p, nextId);
        p.classList.toggle("hidden", !show);
      }

      if (fromUser) {
        fireHaptic("select");
        syncSegPill(bar, false);
      } else {
        requestAnimationFrame(function () {
          syncSegPill(bar, true);
        });
      }

      if (typeof opts.onChange === "function") {
        opts.onChange(nextId, fromUser);
      }
    }

    var initial = opts.forceTab
      ? opts.forceTab
      : getSavedSegTab(storageKey, validIds, opts.defaultTab || validIds[0] || "");

    registerSegContainer(bar);
    applyTab(initial, false);

    bar.onclick = function (ev) {
      var btn = ev.target && ev.target.closest ? ev.target.closest(".oneora-seg-tab-btn") : null;
      if (!btn || !bar.contains(btn)) return;
      var nextId = btn.getAttribute(attrName) || "";
      if (!nextId) return;
      applyTab(nextId, true);
    };

    var api = {
      setTab: function (tabId, skipHaptic) {
        applyTab(tabId, !skipHaptic);
      },
      getActiveTab: function () {
        var act = bar.querySelector(".oneora-seg-tab-btn.is-active");
        return act ? (act.getAttribute(attrName) || "") : "";
      },
      syncPill: function (immediate) {
        syncSegPill(bar, Boolean(immediate));
      }
    };
    rootEl.__oneoraSegApi = api;
    return api;
  }

  global.OneoraSegTabs = {
    getSavedTab: getSavedSegTab,
    saveTab: saveSegTab,
    renderHtml: renderSegTabsHtml,
    bind: bindSegTabs,
    enhanceStatic: enhanceStaticSegTabs,
    syncPill: syncSegPill,
    syncAllVisible: syncAllVisibleSegPills
  };

  /* ------------------------------------------------------------------------
     10. Expose Public Controller & Boot on DOMContentLoaded
     ------------------------------------------------------------------------ */
  global.OneoraMotion = {
    deviceProfile: deviceProfile,
    isEffectsReduced: isEffectsReduced,
    isMotionReduced: isMotionReduced,
    setReduceEffects: setReduceEffects,
    applyPerformanceClasses: applyPerformanceClasses,
    triggerThemeTransition: triggerThemeTransition,
    positionNavCapsule: positionNavCapsule,
    refreshHomeCountUpStats: refreshHomeCountUpStats,
    animateSectionEntrance: animateSectionEntrance
  };

  function boot() {
    applyPerformanceClasses();
    initSettingsToggles();
    initSlidingTabCapsule();
    initCollapsingHomeHeader();
    initHero3DTilt();
    refreshHomeCountUpStats(true);
    initHomePullToRefresh();
    initRemainingScreensMotionAndHaptics();

    document.addEventListener("oneora:sectionchange", function () {
      requestAnimationFrame(syncAllVisibleSegPills);
      setTimeout(syncAllVisibleSegPills, 180);
    });
    window.addEventListener("resize", syncAllVisibleSegPills);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(syncAllVisibleSegPills).catch(function () {});
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})(typeof window !== "undefined" ? window : this);
