/* ==========================================================================
   ONEORA — Step 9 Reusable Ad Slot, Consent Banner (CMP) & Remove Ads Screen
   Strict ES2017 · Offline-First · Zero Ad Scripts Loaded Before Consent
   Allowed Placements ONLY: Home bottom, Category list bottom, Result modal bottom
   NEVER near tool buttons · NEVER in camera/scanner/sensors/vault · NEVER covering content
   ========================================================================== */
(function (global) {
  "use strict";

  var CMP_KEY = "oneora_cmp_consent_v1";
  var ALLOWED_SLOTS = { home: true, category: true, result: true, landing: true, tool: true };
  var WEB_ALLOWED_SLOTS = { landing: true, tool: true, result: true };
  var NATIVE_ALLOWED_SLOTS = { home: true, category: true, result: true };
  var BLOCKED_SECTIONS = {
    pdfScanner: true,
    oneoraCamToolsTool: true,
    oneoraSensorsTool: true,
    oneoraMeasureTool: true,
    documentCenter: true,
    oneoraGamesTool: true,
    oneoraHealthTool: true,
    pdfSign: true,
    pdfRedact: true,
    pdfProtect: true
  };

  var activeSectionId = "homeDashboard";
  var isResultModalOpen = false;
  var adSenseScriptLoaded = false;
  var observer = null;

  function tr(key, fallback) {
    try {
      if (global.OneoraI18n && typeof global.OneoraI18n.t === "function") {
        var val = global.OneoraI18n.t(key, fallback);
        if (val && val !== key) return val;
      }
    } catch (e) {}
    return fallback;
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
    if (global.utils && typeof global.utils.showToast === "function") {
      global.utils.showToast(title, msg, type || "info");
    }
  }

  function getAdsConfig() {
    if (global.OneoraConfig && global.OneoraConfig.ADS) {
      return global.OneoraConfig.ADS;
    }
    return {
      enabled: false,
      isAdsEnabled: function () { return false; },
      adSenseClientId: "",
      adSenseSlots: { landing: "", tool: "", result: "", home: "", category: "" },
      adMobSlots: { home: "", category: "", result: "" }
    };
  }

  function isAdsEnabled() {
    var cfg = getAdsConfig();
    var enabled = typeof cfg.isAdsEnabled === "function" ? cfg.isAdsEnabled() : Boolean(cfg.enabled);
    if (!enabled) return false;
    try {
      if (typeof global.hasFeature === "function" && global.hasFeature("no_ads")) {
        return false;
      }
      if (global.OneoraMonetization && typeof global.OneoraMonetization.hasFeature === "function" && global.OneoraMonetization.hasFeature("no_ads")) {
        return false;
      }
    } catch (e) {}
    return true;
  }

  function isNativeApp() {
    try {
      return Boolean(global.OneoraNative && typeof global.OneoraNative.isNative === "function" && global.OneoraNative.isNative());
    } catch (e) {
      return false;
    }
  }

  function getConsent() {
    try {
      var raw = global.localStorage && global.localStorage.getItem(CMP_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed.status === "string") {
          return {
            status: parsed.status,
            personalized: parsed.status === "accepted",
            updatedAt: parsed.updatedAt || null
          };
        }
      }
    } catch (e) {}
    return { status: "unset", personalized: false, updatedAt: null };
  }

  function saveConsent(status) {
    var allowedStatuses = { accepted: true, non_personalized: true, rejected: true, unset: true };
    var safeStatus = allowedStatuses[status] ? status : "rejected";
    var record = {
      status: safeStatus,
      personalized: safeStatus === "accepted",
      updatedAt: new Date().toISOString()
    };
    try {
      if (global.localStorage) {
        global.localStorage.setItem(CMP_KEY, JSON.stringify(record));
      }
      if (global.OneoraDB && typeof global.OneoraDB.syncKeyToIndexedDb === "function") {
        global.OneoraDB.syncKeyToIndexedDb(CMP_KEY);
      }
    } catch (e) {}

    // Keep monetization & AdMob consent records strictly in sync
    try {
      if (global.OneoraMonetization && typeof global.OneoraMonetization.saveConsent === "function") {
        global.OneoraMonetization.saveConsent({ personalizedAdsAllowed: record.personalized });
      }
      if (global.OneoraNative && typeof global.OneoraNative.updateAdConsent === "function") {
        global.OneoraNative.updateAdConsent(record.personalized);
      }
    } catch (e2) {}

    hideCmpBanner();
    refreshAllSlots();
    document.dispatchEvent(new CustomEvent("oneora:cmpchange", { detail: record }));
    return record;
  }

  function hasConsentedToLoadAds() {
    var c = getConsent();
    return c.status === "accepted" || c.status === "non_personalized";
  }

  function canRenderSlot(slotKey) {
    if (!ALLOWED_SLOTS[slotKey]) {
      return { allowed: false, reason: "disallowed_placement" };
    }
    if (!isAdsEnabled()) {
      return { allowed: false, reason: "ads_disabled_in_config" };
    }
    var nativeApp = isNativeApp();
    if (nativeApp) {
      if (!NATIVE_ALLOWED_SLOTS[slotKey]) {
        return { allowed: false, reason: "native_slot_disallowed" };
      }
      if (BLOCKED_SECTIONS[activeSectionId]) {
        return { allowed: false, reason: "blocked_camera_scanner_or_vault" };
      }
      if (slotKey === "home" && activeSectionId !== "homeDashboard") {
        return { allowed: false, reason: "home_not_active" };
      }
      if (slotKey === "category" && activeSectionId !== "pastelCategoryScreen") {
        return { allowed: false, reason: "category_not_active" };
      }
      if (slotKey === "result" && !isResultModalOpen) {
        return { allowed: false, reason: "result_modal_closed" };
      }
    } else {
      // Web AdSense policy: ONLY on landing, SEO tool pages, and result pages (never over buttons or inside tool screens)
      if (!WEB_ALLOWED_SLOTS[slotKey]) {
        return { allowed: false, reason: "web_ads_restricted_to_landing_tool_result" };
      }
      if (slotKey === "result") {
        if (BLOCKED_SECTIONS[activeSectionId]) {
          return { allowed: false, reason: "blocked_camera_scanner_or_vault" };
        }
        if (!isResultModalOpen) {
          return { allowed: false, reason: "result_modal_closed" };
        }
      }
    }
    if (!global.navigator || !global.navigator.onLine) {
      return { allowed: false, reason: "offline" };
    }
    if (!hasConsentedToLoadAds()) {
      return { allowed: false, reason: "awaiting_cmp_consent" };
    }
    return { allowed: true, reason: "eligible", personalized: getConsent().personalized };
  }

  function ensureStandaloneAdStyles() {
    if (document.getElementById("oneoraStandaloneAdStyles") || document.querySelector('link[href*="oneora-design-system.css"]')) {
      return;
    }
    var style = document.createElement("style");
    style.id = "oneoraStandaloneAdStyles";
    style.textContent =
      ".oneora-ad-slot.hidden,.oneora-cmp-banner.hidden{display:none!important;}" +
      ".oneora-ad-slot{margin:24px auto;max-width:960px;clear:both;}" +
      ".oneora-ad-shell{border-radius:16px;border:1px solid rgba(116,87,232,0.18);background:rgba(116,87,232,0.04);padding:12px 14px;overflow:hidden;}" +
      ".oneora-ad-meta{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:11px;font-weight:700;opacity:0.8;margin-bottom:8px;}" +
      ".oneora-ad-badge{display:inline-block;padding:2px 8px;border-radius:999px;background:rgba(116,87,232,0.14);color:#5B3FD0;font-size:10px;text-transform:uppercase;letter-spacing:0.06em;}" +
      ".oneora-ad-remove-link{background:none;border:none;color:#5B3FD0;font-weight:700;font-size:11px;cursor:pointer;text-decoration:underline;padding:4px;}" +
      ".oneora-ad-placeholder-body{padding:14px 10px;text-align:center;font-size:12px;opacity:0.8;}" +
      ".oneora-ad-placeholder-title{font-weight:800;margin-bottom:4px;}" +
      ".oneora-cmp-banner{position:fixed;left:16px;right:16px;bottom:16px;z-index:95;display:flex;justify-content:center;pointer-events:none;}" +
      ".oneora-cmp-card{pointer-events:auto;width:100%;max-width:560px;background:#FFFFFF;color:#171B2C;border:1px solid #E5E7EB;border-radius:20px;padding:18px;box-shadow:0 20px 50px rgba(16,21,42,0.22);font-family:inherit;}" +
      "html.dark .oneora-cmp-card{background:#191F33;color:#F5F6FC;border-color:rgba(255,255,255,0.12);}" +
      ".oneora-cmp-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin-bottom:8px;}" +
      ".oneora-cmp-eyebrow{font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:0.06em;color:#5B3FD0;margin:0 0 2px;}" +
      ".oneora-cmp-title{font-size:16px;font-weight:800;margin:0;}" +
      ".oneora-cmp-close{width:34px;height:34px;border-radius:10px;border:1px solid rgba(0,0,0,0.12);background:transparent;color:inherit;cursor:pointer;font-weight:800;}" +
      ".oneora-cmp-body,.oneora-cmp-status{font-size:12.5px;line-height:1.55;margin:0 0 10px;opacity:0.88;}" +
      ".oneora-cmp-actions{display:flex;flex-wrap:wrap;gap:8px;}" +
      ".oneora-cmp-btn-primary,.oneora-cmp-btn-secondary,.oneora-cmp-btn-ghost{min-height:40px;padding:0 14px;border-radius:10px;font-size:12px;font-weight:700;cursor:pointer;border:1px solid transparent;}" +
      ".oneora-cmp-btn-primary{background:#5B3FD0;color:#FFFFFF;}" +
      ".oneora-cmp-btn-secondary{background:rgba(91,63,208,0.12);color:#5B3FD0;border-color:rgba(91,63,208,0.25);}" +
      ".oneora-cmp-btn-ghost{background:transparent;color:inherit;border-color:rgba(128,128,128,0.35);}";
    document.head.appendChild(style);
  }

  function ensureAdSenseScriptLoaded(clientId) {
    if (adSenseScriptLoaded || !clientId || !/^ca-pub-\d{8,}$/.test(clientId)) return false;
    if (!isAdsEnabled() || !hasConsentedToLoadAds()) return false;
    if (document.querySelector('script[data-oneora-adsense="1"]')) {
      adSenseScriptLoaded = true;
      return true;
    }
    try {
      var s = document.createElement("script");
      s.async = true;
      s.src = "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=" + encodeURIComponent(clientId);
      s.crossOrigin = "anonymous";
      s.setAttribute("data-oneora-adsense", "1");
      document.head.appendChild(s);
      adSenseScriptLoaded = true;
      return true;
    } catch (e) {
      return false;
    }
  }

  function collapseSlot(el) {
    if (!el) return;
    el.classList.add("hidden");
    el.removeAttribute("data-ad-hydrated");
    el.innerHTML = "";
  }

  function hydrateSlot(el) {
    if (!el) return;
    var slotKey = el.getAttribute("data-oneora-ad-slot") || "";
    var verdict = canRenderSlot(slotKey);
    if (!verdict.allowed) {
      collapseSlot(el);
      return;
    }

    el.classList.remove("hidden");

    // Native Android App: route through window.OneoraNative AdMob hook
    if (isNativeApp()) {
      if (global.OneoraNative && typeof global.OneoraNative.showBannerAd === "function") {
        global.OneoraNative.showBannerAd(slotKey, verdict.personalized);
      }
      el.setAttribute("data-ad-hydrated", "native");
      el.innerHTML =
        '<div class="oneora-ad-shell" role="region" aria-label="' + esc(tr("adLabel", "Sponsored")) + '">' +
          '<div class="oneora-ad-meta">' +
            '<span class="oneora-ad-badge">' + esc(tr("adLabel", "Ad")) + '</span>' +
            '<span class="oneora-ad-zone">Native AdMob · ' + esc(slotKey) + '</span>' +
            '<button type="button" class="oneora-ad-remove-link" data-open-remove-ads="1">' + esc(tr("removeAdsShort", "Remove Ads")) + '</button>' +
          '</div>' +
        '</div>';
      wireSlotButtons(el);
      return;
    }

    // Web: AdSense-ready lazy container (only injects AdSense if real publisher ID + slot ID exist)
    var cfg = getAdsConfig();
    var clientId = cfg.adSenseClientId || "";
    var slotId = (cfg.adSenseSlots && cfg.adSenseSlots[slotKey]) || "";
    var hasLiveIds = Boolean(/^ca-pub-\d{8,}$/.test(clientId) && /^\d{6,}$/.test(slotId));

    el.setAttribute("data-ad-hydrated", hasLiveIds ? "adsense" : "placeholder");

    if (hasLiveIds && ensureAdSenseScriptLoaded(clientId)) {
      el.innerHTML =
        '<div class="oneora-ad-shell" role="region" aria-label="' + esc(tr("adLabel", "Sponsored")) + '">' +
          '<div class="oneora-ad-meta">' +
            '<span class="oneora-ad-badge">' + esc(tr("adLabel", "Ad")) + '</span>' +
            '<button type="button" class="oneora-ad-remove-link" data-open-remove-ads="1">' + esc(tr("removeAdsShort", "Remove Ads")) + '</button>' +
          '</div>' +
          '<ins class="adsbygoogle" style="display:block" data-ad-client="' + esc(clientId) + '" data-ad-slot="' + esc(slotId) + '" data-ad-format="auto" data-full-width-responsive="true"' + (verdict.personalized ? "" : ' data-npa="1"') + '></ins>' +
        '</div>';
      try {
        (global.adsbygoogle = global.adsbygoogle || []).push({});
      } catch (e) {}
      wireSlotButtons(el);
      return;
    }

    // Clean, honest AdSense-ready placeholder card when adsEnabled=true without live publisher IDs yet
    el.innerHTML =
      '<div class="oneora-ad-shell" role="region" aria-label="' + esc(tr("adLabel", "Sponsored")) + '">' +
        '<div class="oneora-ad-meta">' +
          '<span class="oneora-ad-badge">' + esc(tr("adLabel", "Ad")) + '</span>' +
          '<span class="oneora-ad-zone">' + esc(verdict.personalized ? "AdSense Ready · Personalized" : "AdSense Ready · Non-Personalized") + '</span>' +
          '<button type="button" class="oneora-ad-remove-link" data-open-remove-ads="1">' + esc(tr("removeAdsShort", "Remove Ads")) + '</button>' +
        '</div>' +
        '<div class="oneora-ad-placeholder-body">' +
          '<p class="oneora-ad-placeholder-title">AdSense Slot (' + esc(slotKey) + ')</p>' +
          '<p class="oneora-ad-placeholder-sub">Lazy-loaded · Never placed inside tools, scanner, camera, or Vault.</p>' +
        '</div>' +
      '</div>';
    wireSlotButtons(el);
  }

  function wireSlotButtons(root) {
    if (!root) return;
    var btns = root.querySelectorAll("[data-open-remove-ads]");
    for (var i = 0; i < btns.length; i++) {
      btns[i].addEventListener("click", function () {
        openRemoveAdsModal();
      });
    }
  }

  function setupLazyObserver() {
    if (observer) {
      try { observer.disconnect(); } catch (e) {}
      observer = null;
    }
    var slots = document.querySelectorAll("[data-oneora-ad-slot]");
    if (!slots.length) return;

    if (typeof global.IntersectionObserver === "function") {
      observer = new global.IntersectionObserver(function (entries) {
        for (var i = 0; i < entries.length; i++) {
          if (entries[i].isIntersecting) {
            hydrateSlot(entries[i].target);
            if (observer) observer.unobserve(entries[i].target);
          }
        }
      }, { rootMargin: "120px 0px" });
    }

    for (var j = 0; j < slots.length; j++) {
      var el = slots[j];
      var slotKey = el.getAttribute("data-oneora-ad-slot") || "";
      var verdict = canRenderSlot(slotKey);
      if (!verdict.allowed) {
        collapseSlot(el);
      } else if (observer && slotKey !== "result") {
        el.classList.remove("hidden");
        observer.observe(el);
      } else {
        hydrateSlot(el);
      }
    }
  }

  function refreshAllSlots() {
    // Always hide native AdMob banners whenever entering a tool, camera, scanner, or blocked screen
    if (isNativeApp()) {
      var homeOk = canRenderSlot("home").allowed;
      var catOk = canRenderSlot("category").allowed;
      var resOk = canRenderSlot("result").allowed;
      if (!homeOk && !catOk && !resOk) {
        if (global.OneoraNative && typeof global.OneoraNative.hideBannerAd === "function") {
          global.OneoraNative.hideBannerAd();
        }
      }
    }
    setupLazyObserver();
  }

  /* ------------------------------------------------------------------------
     Consent Management Platform (CMP) Banner — Blocks all ad scripts until chosen
     ------------------------------------------------------------------------ */
  function ensureCmpBanner() {
    var existing = document.getElementById("oneoraCmpBanner");
    if (existing) return existing;
    var el = document.createElement("div");
    el.id = "oneoraCmpBanner";
    el.className = "oneora-cmp-banner hidden no-print";
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-modal", "false");
    el.setAttribute("aria-labelledby", "oneoraCmpTitle");
    document.body.appendChild(el);
    return el;
  }

  function openConsentBanner() {
    var banner = ensureCmpBanner();
    var c = getConsent();
    var live = isAdsEnabled();
    var statusLabel =
      c.status === "accepted"
        ? "Personalized ads allowed"
        : c.status === "non_personalized"
          ? "Non-personalized ads only"
          : c.status === "rejected"
            ? "Ads declined"
            : "Not chosen yet";

    banner.innerHTML =
      '<div class="oneora-cmp-card">' +
        '<div class="oneora-cmp-head">' +
          '<div>' +
            '<p class="oneora-cmp-eyebrow">Privacy &amp; Ad Consent (CMP)</p>' +
            '<h3 id="oneoraCmpTitle" class="oneora-cmp-title">' + esc(tr("cmpBannerTitle", "Your privacy comes first in ONEORA")) + '</h3>' +
          '</div>' +
          '<button type="button" id="oneoraCmpCloseBtn" class="oneora-cmp-close" aria-label="Close consent banner">✕</button>' +
        '</div>' +
        '<p class="oneora-cmp-body">' +
          'ONEORA processes your PDFs, images, notes, expenses, and Vault 100% locally. ' +
          (live
            ? 'No ad scripts load until you choose below. On the website, ads only appear on landing, tool guide, and result pages — never over buttons, camera, scanner, or Vault.'
            : 'Live ads are currently OFF (Free-First Launch). You can set your preference now for if ads are ever enabled later.') +
        '</p>' +
        '<p class="oneora-cmp-status">Current choice: <strong>' + esc(statusLabel) + '</strong> · <a href="/privacy.html" target="_blank" rel="noopener">Privacy Policy</a></p>' +
        '<div class="oneora-cmp-actions">' +
          '<button type="button" id="oneoraCmpAcceptBtn" class="oneora-cmp-btn-primary">' + esc(tr("cmpAccept", "Accept Ads")) + '</button>' +
          '<button type="button" id="oneoraCmpNonPersBtn" class="oneora-cmp-btn-secondary">' + esc(tr("cmpNonPersonalized", "Non-Personalized Only")) + '</button>' +
          '<button type="button" id="oneoraCmpRejectBtn" class="oneora-cmp-btn-ghost">' + esc(tr("cmpDecline", "Decline")) + '</button>' +
        '</div>' +
      '</div>';

    banner.classList.remove("hidden");

    var closeBtn = banner.querySelector("#oneoraCmpCloseBtn");
    var acceptBtn = banner.querySelector("#oneoraCmpAcceptBtn");
    var nonPersBtn = banner.querySelector("#oneoraCmpNonPersBtn");
    var rejectBtn = banner.querySelector("#oneoraCmpRejectBtn");

    if (closeBtn) closeBtn.addEventListener("click", hideCmpBanner);
    if (acceptBtn) {
      acceptBtn.addEventListener("click", function () {
        saveConsent("accepted");
        toast("Consent Saved", "Ad preference saved (personalized allowed when ads are enabled).", "success");
      });
    }
    if (nonPersBtn) {
      nonPersBtn.addEventListener("click", function () {
        saveConsent("non_personalized");
        toast("Consent Saved", "Only non-personalized ads will ever be requested.", "success");
      });
    }
    if (rejectBtn) {
      rejectBtn.addEventListener("click", function () {
        saveConsent("rejected");
        toast("Ads Declined", "Ad scripts remain blocked on this device.", "info");
      });
    }
  }

  function hideCmpBanner() {
    var banner = document.getElementById("oneoraCmpBanner");
    if (banner) banner.classList.add("hidden");
  }

  /* ------------------------------------------------------------------------
     Remove Ads Placeholder Screen (Future ONEORA PLUS Ad-Free Upgrade)
     ------------------------------------------------------------------------ */
  function ensureRemoveAdsModal() {
    var existing = document.getElementById("oneoraRemoveAdsModal");
    if (existing) return existing;
    var el = document.createElement("div");
    el.id = "oneoraRemoveAdsModal";
    el.className = "hidden fixed inset-0 z-[96] pastel-sheet-backdrop items-end sm:items-center justify-center p-0 sm:p-4 no-print";
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-modal", "true");
    el.setAttribute("aria-labelledby", "oneoraRemoveAdsTitle");
    el.addEventListener("click", function (e) {
      if (e.target === el) closeRemoveAdsModal();
    });
    document.body.appendChild(el);
    return el;
  }

  function openRemoveAdsModal() {
    var modal = ensureRemoveAdsModal();
    var live = isAdsEnabled();
    var c = getConsent();
    var consentText =
      c.status === "accepted"
        ? "Personalized ads consented"
        : c.status === "non_personalized"
          ? "Non-personalized ads only"
          : c.status === "rejected"
            ? "Ad scripts blocked"
            : "Not set (scripts blocked)";

    modal.innerHTML =
      '<div class="pastel-sheet-panel w-full sm:max-w-md px-5 pt-4 pb-6 space-y-4">' +
        '<div class="flex items-center justify-between">' +
          '<span class="inline-flex items-center px-3 py-1 rounded-full text-[11px] font-extrabold bg-[#E4D9FF] dark:bg-[#2D2347] text-[#3E26A0] dark:text-[#D7C9FF]">' +
            (live ? "Ad-Free Upgrade · Coming Soon" : "Free-First Launch · Zero Ads Active") +
          '</span>' +
          '<button type="button" id="oneoraRemoveAdsCloseBtn" aria-label="Close Remove Ads" class="pastel-back-circle !w-11 !h-11 text-sm font-extrabold">✕</button>' +
        '</div>' +

        '<div class="space-y-1.5">' +
          '<h3 id="oneoraRemoveAdsTitle" class="text-xl font-extrabold text-[#2B2236] dark:text-[#F5EEFF] tracking-tight">' + esc(tr("removeAdsTitle", "Remove Ads with ONEORA PLUS")) + '</h3>' +
          '<p class="text-xs sm:text-sm font-medium text-[#5C506B] dark:text-[#C5B9DA] leading-relaxed">' +
            (live
              ? 'Upgrade to ONEORA PLUS (planned) to remove banner ads on Home, category lists, and result screens while supporting offline-first development.'
              : 'Good news: ONEORA is currently in Free-First Launch mode with live ads turned OFF. This Remove Ads screen is ready for future ONEORA PLUS upgrades — no payment is collected right now.') +
          '</p>' +
        '</div>' +

        '<div class="rounded-2xl p-4 bg-[#FFF7EE] dark:bg-[#17131F] border border-[var(--oneora-border)] space-y-2 text-xs text-[#2B2236] dark:text-[#F5EEFF]">' +
          '<div class="flex items-start gap-2"><span class="text-[#0F5137] dark:text-[#86EFAC] font-extrabold">✓</span><span>Zero ads across Home, category lists, and result screens</span></div>' +
          '<div class="flex items-start gap-2"><span class="text-[#0F5137] dark:text-[#86EFAC] font-extrabold">✓</span><span>Core offline PDF, Image, Office, Measure, Sensors, Games &amp; Vault stay free forever</span></div>' +
          '<div class="flex items-start gap-2"><span class="text-[#0F5137] dark:text-[#86EFAC] font-extrabold">✓</span><span>Private files, scans, and finance records are never shared with ad networks</span></div>' +
        '</div>' +

        '<div class="rounded-2xl p-3.5 bg-[#F6F3FC] dark:bg-[#221C2E] border border-[var(--oneora-border)] flex items-center justify-between gap-3 text-xs">' +
          '<div class="min-w-0">' +
            '<p class="font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">CMP Consent Status</p>' +
            '<p class="text-[11px] font-medium text-[#5C506B] dark:text-[#C5B9DA]">' + esc(consentText) + '</p>' +
          '</div>' +
          '<button type="button" id="oneoraRemoveAdsCmpBtn" class="px-3.5 py-2 rounded-full bg-white dark:bg-[#17131F] border border-[var(--oneora-border)] text-xs font-extrabold text-[#5B3FD0] dark:text-[#CBBBFF] min-h-[44px] whitespace-nowrap">Manage CMP</button>' +
        '</div>' +

        '<div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-1">' +
          '<button type="button" id="oneoraRemoveAdsPlansBtn" class="flex-1 py-3 px-4 rounded-full bg-[#5B3FD0] hover:bg-[#4A30B8] text-white text-xs font-extrabold min-h-[44px] shadow-sm transition">Preview ONEORA PLUS</button>' +
          '<button type="button" id="oneoraRemoveAdsDoneBtn" class="py-3 px-5 rounded-full bg-white dark:bg-[#221C2E] border border-[var(--oneora-border)] text-[#2B2236] dark:text-[#F5EEFF] text-xs font-extrabold min-h-[44px]">Close</button>' +
        '</div>' +
      '</div>';

    modal.classList.remove("hidden");
    modal.classList.add("flex");
    if (global.OneoraNav) {
      global.OneoraNav.push("modal:oneoraRemoveAdsModal", closeRemoveAdsModal, { kind: "modal", elementId: "oneoraRemoveAdsModal" });
    }

    var closeBtn = modal.querySelector("#oneoraRemoveAdsCloseBtn");
    var doneBtn = modal.querySelector("#oneoraRemoveAdsDoneBtn");
    var cmpBtn = modal.querySelector("#oneoraRemoveAdsCmpBtn");
    var plansBtn = modal.querySelector("#oneoraRemoveAdsPlansBtn");

    if (closeBtn) closeBtn.addEventListener("click", closeRemoveAdsModal);
    if (doneBtn) doneBtn.addEventListener("click", closeRemoveAdsModal);
    if (cmpBtn) {
      cmpBtn.addEventListener("click", function () {
        closeRemoveAdsModal();
        openConsentBanner();
      });
    }
    if (plansBtn) {
      plansBtn.addEventListener("click", function () {
        closeRemoveAdsModal();
        if (global.OneoraMonetization && typeof global.OneoraMonetization.openMembershipModal === "function") {
          global.OneoraMonetization.openMembershipModal();
        }
      });
    }
  }

  function closeRemoveAdsModal() {
    if (global.OneoraNav) global.OneoraNav.remove("modal:oneoraRemoveAdsModal");
    var modal = document.getElementById("oneoraRemoveAdsModal");
    if (!modal) return;
    modal.classList.add("hidden");
    modal.classList.remove("flex");
  }

  function init() {
    ensureStandaloneAdStyles();

    document.addEventListener("oneora:sectionchange", function (e) {
      activeSectionId = (e && e.detail && e.detail.sectionId) || "homeDashboard";
      refreshAllSlots();
    });

    document.addEventListener("oneora:resultopen", function () {
      isResultModalOpen = true;
      refreshAllSlots();
    });

    document.addEventListener("oneora:resultclose", function () {
      isResultModalOpen = false;
      refreshAllSlots();
    });

    document.addEventListener("oneora:entitlementchange", function () {
      refreshAllSlots();
      if (isAdsEnabled() && getConsent().status === "unset") {
        openConsentBanner();
      }
    });

    global.addEventListener("online", refreshAllSlots);
    global.addEventListener("offline", refreshAllSlots);

    var removeAdsBtn = document.getElementById("openRemoveAdsBtn");
    if (removeAdsBtn) {
      removeAdsBtn.addEventListener("click", openRemoveAdsModal);
    }
    var cmpSettingsBtn = document.getElementById("openCmpConsentBtn");
    if (cmpSettingsBtn) {
      cmpSettingsBtn.addEventListener("click", openConsentBanner);
    }

    // Only auto-show CMP banner when adsEnabled is actually turned ON and user hasn't decided yet
    if (isAdsEnabled() && getConsent().status === "unset") {
      setTimeout(openConsentBanner, 650);
    }

    refreshAllSlots();

    // Handle deep link ?open=remove-ads or ?open=cmp
    try {
      var params = new URLSearchParams(global.location.search);
      var openParam = params.get("open");
      if (openParam === "remove-ads") setTimeout(openRemoveAdsModal, 350);
      if (openParam === "cmp") setTimeout(openConsentBanner, 350);
    } catch (e) {}
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  global.OneoraAds = {
    isAdsEnabled: isAdsEnabled,
    getConsent: getConsent,
    saveConsent: saveConsent,
    canRenderSlot: canRenderSlot,
    refreshAllSlots: refreshAllSlots,
    openConsentBanner: openConsentBanner,
    hideCmpBanner: hideCmpBanner,
    openRemoveAdsModal: openRemoveAdsModal,
    closeRemoveAdsModal: closeRemoveAdsModal,
    ALLOWED_SLOTS: ["landing", "tool", "result", "home", "category"],
    WEB_ALLOWED_SLOTS: ["landing", "tool", "result"],
    NATIVE_ALLOWED_SLOTS: ["home", "category", "result"]
  };
})(window);
