/* ==========================================================================
   ONEORA — Premium Plans (Free · Plus ₹49 · Pro ₹99 · Max ₹149),
   Play Billing Ready Adapter, Server-Verified Feature Gating & Privacy Controls
   ========================================================================== */
(function (global) {
  "use strict";

  var CONSENT_STORAGE_KEY = "oneora_privacy_consent_v1";
  var NOTIFY_INTEREST_KEY = "oneora_premium_notify_v1";
  var CRITICAL_ZONES = new Set(["pdf_edit", "file_save", "digital_sign", "payment", "vault", "onboarding"]);

  var CORE_FREE_KEYS = new Set([
    "core_tools",
    "gps_camera_core",
    "calculators_notes",
    "coreOfflinePdf",
    "coreImageTools",
    "coreOfficeReader",
    "digitalSignature",
    "plannerAndNotes",
    "reminders",
    "expenseTracking",
    "localVault",
    "dailyUtilities",
    "smartHub"
  ]);

  var TIER_RANK = { free: 0, plus: 1, pro: 2, max: 3 };

  var FEATURE_REQUIRED_TIER = {
    no_ads: "plus",
    no_watermark: "plus",
    extra_gps_templates: "plus",
    premium_themes: "plus",
    larger_batch: "plus",
    advancedPdfBatch: "plus",
    advancedFinanceReports: "plus",
    premiumThemes: "plus",
    bengali_ocr_hd: "pro",
    unlimited_batch: "pro",
    signature_library: "pro",
    advanced_scan_modes: "pro",
    oneora_ai_quota: "max",
    cloud_backup_sync: "max",
    cloudBackupSync: "max",
    advancedDocumentAi: "max",
    early_access: "max"
  };

  var DEFAULT_CONSENT = {
    personalizedAdsAllowed: false,
    aiDocumentContextConsent: true,
    cloudSyncConsent: false,
    updatedAt: null
  };

  function getPlansCatalog() {
    if (global.OneoraConfig && global.OneoraConfig.PLANS) {
      return global.OneoraConfig.PLANS;
    }
    if (global.PLANS) return global.PLANS;
    return {
      currency: "INR",
      symbol: "₹",
      manageUrl: "https://play.google.com/store/account/subscriptions?package=com.oneora.app",
      free: { id: "free", name: "ONEORA Free", monthlyInr: 0, yearlyInr: 0, features: [] },
      plus: { id: "plus", name: "ONEORA Plus", monthlyInr: 49, yearlyInr: 399, productId: "oneora_plus_monthly", yearlyProductId: "oneora_plus_yearly", features: [] },
      pro: { id: "pro", name: "ONEORA Pro", monthlyInr: 99, yearlyInr: 799, productId: "oneora_pro_monthly", yearlyProductId: "oneora_pro_yearly", features: [] },
      max: { id: "max", name: "ONEORA Max", monthlyInr: 149, yearlyInr: 1199, productId: "oneora_max_monthly", yearlyProductId: "oneora_max_yearly", features: [] }
    };
  }

  function isSubscriptionEnabled() {
    var flagFromConfig = Boolean(global.OneoraConfig && global.OneoraConfig.SUBSCRIPTION_ENABLED === true);
    var flagRemote = Boolean(remoteConfig && remoteConfig.flags && remoteConfig.flags.SUBSCRIPTION_ENABLED === true);
    return flagFromConfig && flagRemote;
  }

  var remoteConfig = {
    environment: "development",
    flags: {
      MONETIZATION_ENABLED: false,
      ADS_ENABLED: false,
      SUBSCRIPTION_ENABLED: Boolean(global.OneoraConfig && global.OneoraConfig.SUBSCRIPTION_ENABLED === true),
      FREE_PLAN_ENABLED: true,
      AI_ENABLED: Boolean(global.OneoraConfig && global.OneoraConfig.isAiEnabled && global.OneoraConfig.isAiEnabled()),
      CLOUD_SYNC_ENABLED: false
    },
    providers: {
      androidPlayBillingConfigured: false,
      webPaymentProvider: "none",
      webPaymentsConfigured: false,
      adMobConfigured: false
    },
    adPolicy: {
      allowAdaptiveBanner: false,
      allowNative: false,
      allowRewarded: false,
      allowInterstitial: false,
      criticalBlockedZones: Array.from(CRITICAL_ZONES),
      requireConsent: true,
      neverUsePrivateDocsOrFinanceForAds: true
    },
    catalog: getPlansCatalog()
  };

  // Play Billing product details queried from native Android bridge (price overrides fallback config)
  var playProductDetails = {};

  // Strictly memory-only verified entitlement (NEVER persisted/trusted from localStorage)
  var currentEntitlement = {
    plan: "free",
    tierRank: 0,
    status: "active_free_launch",
    billingCycle: null,
    provider: "none",
    verifiedByServer: false,
    verifiedByPlay: false,
    monetizationEnabled: false,
    adsEnabled: false,
    subscriptionEnabled: false,
    playBillingConfigured: false,
    webPaymentsConfigured: false,
    adsDisabled: false,
    expiresAt: null,
    gracePeriodEndsAt: null,
    aiCreditsBalance: 0,
    aiDailyLimit: 0,
    purchaseHistory: [],
    entitlements: {}
  };

  var activeSafeZone = null;
  var billingCycleUi = "monthly";
  var activeModalTab = "plans";
  var lastBillingFeedback = null;

  function esc(s) {
    return String(s != null ? s : "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function toast(title, msg, type) {
    if (global.utils && typeof global.utils.showToast === "function") {
      global.utils.showToast(title, msg || "", type || "info");
    }
  }

  function haptic(kind) {
    if (typeof global.haptic === "function") global.haptic(kind || "light");
  }

  function loadNotifyInterests() {
    try {
      var parsed = JSON.parse(localStorage.getItem(NOTIFY_INTEREST_KEY) || "{}");
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch (e) {
      return {};
    }
  }

  function saveNotifyInterest(planId) {
    var map = loadNotifyInterests();
    map[planId] = new Date().toISOString();
    try {
      localStorage.setItem(NOTIFY_INTEREST_KEY, JSON.stringify(map));
    } catch (e) {}
    return map;
  }

  function loadConsent() {
    try {
      var parsed = JSON.parse(localStorage.getItem(CONSENT_STORAGE_KEY) || "{}");
      return Object.assign({}, DEFAULT_CONSENT, parsed);
    } catch (e) {
      return Object.assign({}, DEFAULT_CONSENT);
    }
  }

  function saveConsent(patch) {
    var next = Object.assign(loadConsent(), patch || {}, { updatedAt: new Date().toISOString() });
    try {
      localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(next));
    } catch (e) {}
    if (global.OneoraDB) global.OneoraDB.syncKeyToIndexedDb(CONSENT_STORAGE_KEY);
    var adSvc = global.OneoraAdService;
    if (adSvc && typeof adSvc.setConsent === "function") {
      adSvc.setConsent(Boolean(next.personalizedAdsAllowed));
    }
    try {
      if (global.AndroidBridge && typeof global.AndroidBridge.updateAdConsent === "function") {
        global.AndroidBridge.updateAdConsent(Boolean(next.personalizedAdsAllowed));
      }
    } catch (e) {}
    return next;
  }

  function queryPlayProductDetails() {
    try {
      var b = global.AndroidBridge;
      if (b && typeof b.getPlayProductDetailsJson === "function") {
        var raw = b.getPlayProductDetailsJson();
        if (raw) {
          var parsed = JSON.parse(raw);
          if (parsed && parsed.products && typeof parsed.products === "object") {
            playProductDetails = parsed.products;
            remoteConfig.providers.androidPlayBillingConfigured = Boolean(parsed.productsAvailable);
          }
        }
      } else if (b && typeof b.getMonetizationStatusJson === "function") {
        var stRaw = b.getMonetizationStatusJson();
        if (stRaw) {
          var st = JSON.parse(stRaw);
          remoteConfig.providers.androidPlayBillingConfigured = Boolean(st && st.productsAvailable);
        }
      }
    } catch (e) {}
  }

  function getPlanDisplayPrice(plan, isYearly) {
    var productId = isYearly ? plan.yearlyProductId : plan.productId;
    var playDetail = productId && playProductDetails ? playProductDetails[productId] : null;
    if (playDetail && playDetail.formattedPrice) {
      return {
        formatted: String(playDetail.formattedPrice),
        source: "play"
      };
    }
    var amt = isYearly ? Number(plan.yearlyInr || 0) : Number(plan.monthlyInr || 0);
    return {
      formatted: "₹" + String(amt),
      source: "fallback"
    };
  }

  async function refreshFromServer() {
    queryPlayProductDetails();
    if (!navigator.onLine) return { offline: true, config: remoteConfig, entitlement: currentEntitlement };
    if (global.OneoraConfig && typeof global.OneoraConfig.isApiConfigured === "function" && !global.OneoraConfig.isApiConfigured()) {
      return { offline: false, config: remoteConfig, entitlement: currentEntitlement };
    }
    try {
      var apiFetcher = global.apiFetch || (global.OneoraConfig && global.OneoraConfig.apiFetch);
      if (typeof apiFetcher !== "function") return { offline: false, config: remoteConfig, entitlement: currentEntitlement };
      var results = await Promise.all([
        apiFetcher("/api/config/monetization", { retries: 0 }),
        apiFetcher("/api/entitlements/status", { retries: 0 })
      ]);
      var cfgRes = results[0];
      var entRes = results[1];
      if (cfgRes && cfgRes.ok && cfgRes.data && cfgRes.data.flags) {
        remoteConfig = Object.assign({}, remoteConfig, cfgRes.data, { catalog: getPlansCatalog() });
      }
      // Only accept server-verified entitlement payloads into closure memory
      if (entRes && entRes.ok && entRes.data && entRes.data.verifiedByServer === true) {
        currentEntitlement = Object.assign({}, currentEntitlement, entRes.data);
      }
      updateProfileSummaryCard();
      document.dispatchEvent(new CustomEvent("oneora:entitlementchange", { detail: currentEntitlement }));
    } catch (e) {}
    return { offline: !navigator.onLine, config: remoteConfig, entitlement: currentEntitlement };
  }

  /**
   * Single feature-gating helper: hasFeature(key)
   * - Core offline tools always return true (free users keep every core tool).
   * - Paid features (e.g. "no_ads") strictly return false unless verified
   *   server-side or by Google Play Billing — never trusts a plain client flag.
   */
  function hasFeature(featureKey) {
    var key = String(featureKey || "").trim();
    if (!key) return false;
    if (CORE_FREE_KEYS.has(key)) return true;

    // Must be cryptographically/server/Play verified in closure memory
    var isVerified = Boolean(currentEntitlement.verifiedByServer === true || currentEntitlement.verifiedByPlay === true);
    if (!isVerified) return false;

    var statusOk = currentEntitlement.status === "active" || currentEntitlement.status === "grace";
    if (!statusOk) return false;

    if (currentEntitlement.entitlements && currentEntitlement.entitlements[key] === true) {
      return true;
    }

    var reqTier = FEATURE_REQUIRED_TIER[key];
    if (!reqTier) return false;
    var userRank = TIER_RANK[currentEntitlement.plan] || 0;
    var reqRank = TIER_RANK[reqTier] || 99;
    return userRank >= reqRank;
  }

  function canAccess(featureKey) {
    if (CORE_FREE_KEYS.has(featureKey)) return { allowed: true, reason: "core_free" };
    if (!remoteConfig.flags.MONETIZATION_ENABLED && !isSubscriptionEnabled()) {
      return { allowed: true, reason: "free_launch_mode" };
    }
    var ok = hasFeature(featureKey);
    var reqTier = FEATURE_REQUIRED_TIER[featureKey] || "plus";
    return {
      allowed: ok,
      reason: ok ? "entitled_" + currentEntitlement.plan : "upgrade_required",
      requiredPlan: reqTier
    };
  }

  function shouldShowAds(slotType, zoneName) {
    var localAdsFlag = Boolean(global.OneoraConfig && global.OneoraConfig.ADS && global.OneoraConfig.ADS.isAdsEnabled());
    if (!localAdsFlag && (!remoteConfig.flags.MONETIZATION_ENABLED || !remoteConfig.flags.ADS_ENABLED)) {
      return { allowed: false, reason: "ads_disabled_in_config" };
    }
    if (hasFeature("no_ads")) {
      return { allowed: false, reason: "premium_ad_free" };
    }
    if (!navigator.onLine) {
      return { allowed: false, reason: "offline" };
    }
    if (activeSafeZone || CRITICAL_ZONES.has(zoneName || "general")) {
      return { allowed: false, reason: "critical_user_action_protected" };
    }
    if ((slotType || "banner") === "interstitial" && !remoteConfig.adPolicy.allowInterstitial) {
      return { allowed: false, reason: "interstitial_disabled" };
    }
    if (global.OneoraAds && typeof global.OneoraAds.getConsent === "function") {
      var cmp = global.OneoraAds.getConsent();
      if (cmp.status !== "accepted" && cmp.status !== "non_personalized") {
        return { allowed: false, reason: "cmp_consent_required" };
      }
      return { allowed: true, reason: "eligible", slotType: slotType || "banner", personalized: cmp.personalized };
    }
    return { allowed: true, reason: "eligible", slotType: slotType || "banner", personalized: loadConsent().personalizedAdsAllowed };
  }

  function enterCriticalZone(zoneName) {
    activeSafeZone = zoneName || "pdf_edit";
    var adSvc = global.OneoraAdService;
    if (adSvc) adSvc.enterProcessingSafeZone();
    try {
      if (global.AndroidBridge && typeof global.AndroidBridge.setAdSafeZone === "function") {
        global.AndroidBridge.setAdSafeZone(true, activeSafeZone);
      }
    } catch (e) {}
  }

  function exitCriticalZone() {
    activeSafeZone = null;
    var adSvc = global.OneoraAdService;
    if (adSvc) adSvc.exitProcessingSafeZone();
    try {
      if (global.AndroidBridge && typeof global.AndroidBridge.setAdSafeZone === "function") {
        global.AndroidBridge.setAdSafeZone(false, "");
      }
    } catch (e) {}
  }

  async function requestPlanAction(planId, billingCycle) {
    var cycle = billingCycle || billingCycleUi;
    var subLive = isSubscriptionEnabled();
    var plans = getPlansCatalog();
    var targetPlan = plans[planId];

    // Guardrail 1: Subscriptions switched OFF -> never start a purchase; offer Notify Me cleanly
    if (!subLive) {
      haptic("select");
      saveNotifyInterest(planId);
      var planLabel = targetPlan ? targetPlan.name : String(planId).toUpperCase();
      lastBillingFeedback = {
        type: "info",
        title: "Coming Soon · We'll Notify You",
        message: planLabel + " is not open for payment yet. All core ONEORA tools stay free — we noted your interest locally and never start a purchase while plans are switched off."
      };
      toast("Notify Me Saved", planLabel + " is coming soon — zero payment taken.", "success");
      renderModal();
      return lastBillingFeedback;
    }

    // Guardrail 2: Never sell a plan whose headline features are Upcoming only
    if (targetPlan && Array.isArray(targetPlan.features)) {
      var hasUpcomingOnly = targetPlan.features.some(function (f) { return f.status === "Upcoming"; }) &&
        !targetPlan.features.some(function (f) { return f.status === "Available" && f.key !== "early_access"; });
      if (hasUpcomingOnly) {
        saveNotifyInterest(planId);
        lastBillingFeedback = {
          type: "info",
          title: targetPlan.name + " Has Upcoming Features",
          message: "ONEORA never sells Upcoming features before they launch. We saved your Notify Me preference instead."
        };
        renderModal();
        return lastBillingFeedback;
      }
    }

    var isAndroid = Boolean(global.AndroidBridge && typeof global.AndroidBridge.isAndroidApp === "function" && global.AndroidBridge.isAndroidApp());
    if (isAndroid && typeof global.AndroidBridge.requestPlayPurchase === "function") {
      var productId = targetPlan ? (cycle === "yearly" ? targetPlan.yearlyProductId : targetPlan.productId) : ("oneora_" + planId + "_" + cycle);
      try {
        var raw = global.AndroidBridge.requestPlayPurchase(productId);
        var parsed = JSON.parse(raw || "{}");
        lastBillingFeedback = {
          type: parsed.ok ? "info" : "error",
          title: parsed.ok ? "Google Play Billing" : "Billing Not Activated",
          message: parsed.message || "Configure Google Play Billing products and service credentials before activating live purchases."
        };
      } catch (e) {
        lastBillingFeedback = {
          type: "error",
          title: "Play Billing Unavailable",
          message: "Unable to contact Google Play Billing service on this device."
        };
      }
      renderModal();
      return lastBillingFeedback;
    }

    lastBillingFeedback = {
      type: "info",
      title: "Google Play Subscriptions",
      message: "Subscriptions are billed through Google Play in the ONEORA Android app."
    };
    renderModal();
    return lastBillingFeedback;
  }

  async function restorePurchases() {
    haptic("light");
    var isAndroid = Boolean(global.AndroidBridge && typeof global.AndroidBridge.isAndroidApp === "function" && global.AndroidBridge.isAndroidApp());
    if (isAndroid && typeof global.AndroidBridge.restorePlayPurchases === "function") {
      try {
        var raw = global.AndroidBridge.restorePlayPurchases();
        var parsed = JSON.parse(raw || "{}");
        if (parsed.verifiedByServer === true && parsed.restored && parsed.plan) {
          currentEntitlement.plan = parsed.plan;
          currentEntitlement.verifiedByPlay = true;
          currentEntitlement.status = "active";
          updateProfileSummaryCard();
        }
        lastBillingFeedback = {
          type: "info",
          title: "Restore Purchases",
          message: parsed.message || "No active Google Play purchases found."
        };
        toast("Restore Purchases", lastBillingFeedback.message, "info");
        renderModal();
        return lastBillingFeedback;
      } catch (e) {}
    }

    try {
      var apiFetcher = global.apiFetch || (global.OneoraConfig && global.OneoraConfig.apiFetch);
      if (typeof apiFetcher === "function" && global.OneoraConfig && global.OneoraConfig.isApiConfigured()) {
        var res = await apiFetcher("/api/billing/restore", {
          method: "POST",
          body: JSON.stringify({ platform: isAndroid ? "android" : "web" })
        });
        var data = (res && res.data) || {};
        lastBillingFeedback = {
          type: res && res.ok ? "info" : "error",
          title: "Restore Purchases",
          message: (res && !res.ok && res.error) ? res.error : (data.message || "Checked purchase status with server.")
        };
      } else {
        lastBillingFeedback = {
          type: "info",
          title: "Restore Purchases",
          message: "Plans are currently switched off in Free-First Launch mode — all core tools are already unlocked."
        };
      }
    } catch (e) {
      lastBillingFeedback = {
        type: "error",
        title: "Offline",
        message: "Connect to the internet to check or restore Play Store purchases."
      };
    }
    renderModal();
    return lastBillingFeedback;
  }

  function openManageSubscriptionsPage() {
    haptic("light");
    var plans = getPlansCatalog();
    var url = (plans && plans.manageUrl) || "https://play.google.com/store/account/subscriptions?package=com.oneora.app";
    if (global.OneoraNative && typeof global.OneoraNative.openExternalUrl === "function") {
      global.OneoraNative.openExternalUrl(url);
      return;
    }
    toast("Manage Subscription", "Open Google Play Store → Payments & Subscriptions → ONEORA.", "info");
  }

  function ensureModalRoot() {
    var el = document.getElementById("oneoraMonetizationModal");
    if (el) return el;
    el = document.createElement("div");
    el.id = "oneoraMonetizationModal";
    el.className = "fixed inset-0 z-[95] hidden items-end sm:items-center justify-center bg-black/55 backdrop-blur-sm p-0 sm:p-4 overflow-y-auto";
    el.addEventListener("click", function (e) {
      if (e.target === el) closeModal();
    });
    document.body.appendChild(el);
    return el;
  }

  function openModal(tab) {
    activeModalTab = tab || "plans";
    lastBillingFeedback = null;
    queryPlayProductDetails();
    var modal = ensureModalRoot();
    renderModal();
    modal.classList.remove("hidden");
    modal.classList.add("flex");
    if (global.OneoraNav) {
      global.OneoraNav.push("modal:oneoraMonetizationModal", closeModal, { kind: "modal", elementId: "oneoraMonetizationModal" });
    }
    refreshFromServer().then(function () {
      if (!modal.classList.contains("hidden")) renderModal();
    });
  }

  function closeModal() {
    if (global.OneoraNav) global.OneoraNav.remove("modal:oneoraMonetizationModal");
    var modal = document.getElementById("oneoraMonetizationModal");
    if (!modal) return;
    modal.classList.add("hidden");
    modal.classList.remove("flex");
  }

  function renderFeatureList(features) {
    if (!Array.isArray(features) || !features.length) return "";
    return '<ul class="space-y-2 pt-2 text-[13px] text-[#3C314D] dark:text-[#D5C9EB]">' +
      features.map(function (f) {
        var isUpcoming = f.status === "Upcoming";
        return '<li class="flex items-start gap-2">' +
          '<span class="' + (isUpcoming ? "text-amber-600 dark:text-amber-400" : "text-emerald-600 dark:text-emerald-400") + ' font-extrabold shrink-0 mt-0.5">' + (isUpcoming ? "◔" : "✓") + '</span>' +
          '<span class="leading-snug min-w-0">' + esc(f.label) + (isUpcoming ? ' <span class="text-[11px] font-bold text-amber-700 dark:text-amber-300">· Upcoming</span>' : "") + '</span>' +
        '</li>';
      }).join("") +
    '</ul>';
  }

  function renderPlansTab() {
    var plans = getPlansCatalog();
    var isYearly = billingCycleUi === "yearly";
    var subLive = isSubscriptionEnabled();
    var notifyMap = loadNotifyInterests();
    var suffix = isYearly ? "/ year" : "/ month";
    var tierIds = ["free", "plus", "pro", "max"];

    return `
      <div class="space-y-4">
        <!-- Clean Plan Cycle Bar -->
        <div class="rounded-2xl p-4 bg-[#EFEAFF] dark:bg-[#2A2044] flex flex-wrap items-center justify-between gap-3">
          <div class="min-w-0 flex-1">
            <p class="text-[13px] font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">${subLive ? "Choose your plan · Cancel anytime" : "Coming Soon · Core tools stay free"}</p>
            <p class="text-[12px] font-medium text-[#5C506B] dark:text-[#C5B9DA] mt-0.5 truncate">PDF, Image, GPS Camera, Calculators, Notes &amp; Vault are 100% free.</p>
          </div>
          <div class="inline-flex items-center p-1 rounded-xl bg-white dark:bg-[#1A1429] border border-[var(--oneora-border)] shrink-0">
            <button type="button" data-cycle="monthly" class="px-3 py-1.5 rounded-lg text-xs font-extrabold transition ${!isYearly ? "bg-[#5B3FD0] text-white" : "text-[#5C506B] dark:text-[#C5B9DA]"}">Monthly</button>
            <button type="button" data-cycle="yearly" class="px-3 py-1.5 rounded-lg text-xs font-extrabold transition ${isYearly ? "bg-[#5B3FD0] text-white" : "text-[#5C506B] dark:text-[#C5B9DA]"}">Yearly · Save 32%</button>
          </div>
        </div>

        <!-- 4-Tier Plan Comparison Grid: Free · Plus ₹49 · Pro ₹99 · Max ₹149 -->
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5">
          ${tierIds.map(function (id) {
            var p = plans[id];
            if (!p) return "";
            var priceInfo = getPlanDisplayPrice(p, isYearly);
            var isFree = id === "free";
            var isPlus = id === "plus";
            var isMax = id === "max";
            var notified = Boolean(notifyMap[id]);
            var cardCls = isPlus
              ? "bg-white dark:bg-[#221C2E] border-2 border-[#5B3FD0] shadow-md"
              : isMax
                ? "bg-gradient-to-br from-[#F7F3FF] to-[#EFEAFF] dark:from-[#261E3D] dark:to-[#1E1833] border border-[#CBBBFF]/70 dark:border-[#3A2E63]"
                : "bg-[#FAF6F0] dark:bg-[#1B152B] border border-[var(--oneora-border)]";
            var ctaHtml = isFree
              ? '<div class="w-full py-2.5 rounded-full bg-emerald-50 dark:bg-emerald-950/45 border border-emerald-200 dark:border-emerald-900 text-emerald-700 dark:text-emerald-300 text-xs font-extrabold text-center min-h-[44px] flex items-center justify-center">Current Plan</div>'
              : '<button type="button" data-plan-action="' + esc(id) + '" class="w-full py-2.5 px-3 rounded-full ' + (notified && !subLive ? "bg-emerald-600 text-white" : isPlus ? "bg-[#5B3FD0] hover:bg-[#4A30B8] text-white" : "bg-[#2B2236] dark:bg-[#E4D9FF] text-white dark:text-[#2B2236]") + ' text-xs font-extrabold min-h-[44px] transition">' +
                  (subLive
                    ? ("Choose " + esc(p.name.replace("ONEORA ", "")) + " (" + esc(priceInfo.formatted) + ")")
                    : (notified ? "✓ Notify me saved" : "Notify me")) +
                '</button>';
            return `
              <div class="rounded-[24px] p-4 ${cardCls} flex flex-col justify-between gap-4">
                <div class="space-y-2">
                  <div class="flex items-center justify-between gap-2">
                    <span class="text-[11px] font-extrabold uppercase tracking-wider ${isPlus ? "text-[#5B3FD0] dark:text-[#CBBBFF]" : isMax ? "text-amber-700 dark:text-amber-300" : "text-emerald-700 dark:text-emerald-400"}">${esc(p.badge || "")}</span>
                    ${!isFree ? `<span class="text-[11px] font-bold text-[#5C506B] dark:text-[#C5B9DA]">${priceInfo.source === "play" ? "Play" : "INR"}</span>` : ""}
                  </div>
                  <h3 class="text-[17px] font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">${esc(p.name)}</h3>
                  <p class="text-[22px] font-extrabold text-[#2B2236] dark:text-[#F5EEFF] tabular-nums">
                    ${isFree ? "₹0" : esc(priceInfo.formatted)}
                    <span class="text-[13px] font-semibold text-[#5C506B] dark:text-[#C5B9DA]">${isFree ? "/ forever" : suffix}</span>
                  </p>
                  <p class="text-[13px] font-medium text-[#5C506B] dark:text-[#C5B9DA] truncate">${esc(p.tagline || "")}</p>
                  ${p.includes ? `<p class="text-[12px] font-extrabold text-[#5B3FD0] dark:text-[#CBBBFF] pt-1">${esc(p.includes)}</p>` : ""}
                  ${renderFeatureList(p.features)}
                </div>
                ${ctaHtml}
              </div>
            `;
          }).join("")}
        </div>

        <!-- Bottom Action Strip -->
        <div class="flex flex-wrap items-center justify-between gap-3 pt-1">
          <p class="text-[13px] text-[#5C506B] dark:text-[#C5B9DA]">Cancel anytime in Google Play.</p>
          <div class="flex flex-wrap items-center gap-2">
            <button type="button" id="monetizationRestoreQuickBtn" class="px-4 py-2 rounded-full bg-[#FAF6F0] dark:bg-[#221C2E] border border-[var(--oneora-border)] text-xs font-extrabold text-[#2B2236] dark:text-[#F5EEFF] min-h-[40px]">Restore purchases</button>
            <button type="button" id="monetizationManageQuickBtn" class="px-4 py-2 rounded-full bg-[#E4D9FF] dark:bg-[#2F244D] text-[#3E26A0] dark:text-[#E4D9FF] text-xs font-extrabold min-h-[40px]">Manage subscription</button>
          </div>
        </div>
      </div>
    `;
  }

  function renderManageTab() {
    var ent = currentEntitlement;
    var isVerified = Boolean(ent.verifiedByServer || ent.verifiedByPlay);
    return `
      <div class="space-y-4">
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div class="p-4 rounded-2xl bg-[#FAF6F0] dark:bg-[#221C2E] border border-[var(--oneora-border)]">
            <p class="text-[12px] font-semibold text-[#5C506B] dark:text-[#C5B9DA]">Current Plan</p>
            <p class="text-[17px] font-extrabold text-[#2B2236] dark:text-[#F5EEFF] mt-1 uppercase">${esc(ent.plan)}</p>
            <p class="text-[12px] text-emerald-700 dark:text-emerald-400 mt-0.5">${isVerified ? "Verified via Play" : "Free-First Active"}</p>
          </div>
          <div class="p-4 rounded-2xl bg-[#FAF6F0] dark:bg-[#221C2E] border border-[var(--oneora-border)]">
            <p class="text-[12px] font-semibold text-[#5C506B] dark:text-[#C5B9DA]">Renewal &amp; Cancel</p>
            <p class="text-[17px] font-extrabold text-[#2B2236] dark:text-[#F5EEFF] mt-1 tabular-nums">${ent.expiresAt ? esc(ent.expiresAt) : "No Active Billing"}</p>
            <p class="text-[12px] text-[#5C506B] dark:text-[#C5B9DA] mt-0.5">${ent.gracePeriodEndsAt ? "Grace until " + esc(ent.gracePeriodEndsAt) : "Cancel anytime via Play"}</p>
          </div>
          <div class="p-4 rounded-2xl bg-[#FAF6F0] dark:bg-[#221C2E] border border-[var(--oneora-border)]">
            <p class="text-[12px] font-semibold text-[#5C506B] dark:text-[#C5B9DA]">Access</p>
            <p class="text-[17px] font-extrabold text-[#2B2236] dark:text-[#F5EEFF] mt-1">${hasFeature("no_ads") ? "Premium Active" : "Core Free"}</p>
            <p class="text-[12px] text-[#5C506B] dark:text-[#C5B9DA] mt-0.5">All core tools unlocked</p>
          </div>
        </div>

        <div class="p-4 rounded-2xl bg-[#FAF6F0] dark:bg-[#221C2E] border border-[var(--oneora-border)] flex flex-wrap items-center justify-between gap-3">
          <div class="min-w-0 flex-1">
            <h4 class="text-[15px] font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">Restore Purchases &amp; Billing</h4>
            <p class="text-[13px] text-[#5C506B] dark:text-[#C5B9DA] mt-0.5">Manage or cancel your subscription anytime in Google Play.</p>
          </div>
          <div class="flex flex-wrap gap-2">
            <button type="button" id="monetizationRestoreBtn" class="px-4 py-2.5 rounded-full bg-[#5B3FD0] text-white text-xs font-extrabold min-h-[42px]">Restore Purchases</button>
            <button type="button" id="monetizationOpenPlayManageBtn" class="px-4 py-2.5 rounded-full bg-[#E4D9FF] dark:bg-[#2F244D] text-[#3E26A0] dark:text-[#E4D9FF] text-xs font-extrabold min-h-[42px]">Play Subscriptions ↗</button>
          </div>
        </div>
      </div>
    `;
  }

  function renderPrivacyTab() {
    var consent = loadConsent();
    return `
      <div class="space-y-4">
        <div class="p-4 rounded-2xl bg-[#EFEAFF] dark:bg-[#2A2044] text-[13px] text-[#2B2236] dark:text-[#F5EEFF]">
          <p class="font-extrabold">Local-First Privacy</p>
          <p class="text-[#5C506B] dark:text-[#C5B9DA] mt-0.5">Your files, notes, expenses and Vault stay strictly on your device.</p>
        </div>

        <div class="space-y-2.5">
          <label class="flex items-center justify-between gap-4 p-4 rounded-2xl bg-[#FAF6F0] dark:bg-[#221C2E] border border-[var(--oneora-border)] cursor-pointer">
            <div class="min-w-0">
              <p class="text-[14px] font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">Personalized Ads Preference</p>
              <p class="text-[12px] text-[#5C506B] dark:text-[#C5B9DA] mt-0.5">Only applies when ads and consent are active.</p>
            </div>
            <input type="checkbox" id="privacyPersonalizedAdsChk" ${consent.personalizedAdsAllowed ? "checked" : ""} class="w-5 h-5 accent-[#5B3FD0] shrink-0" />
          </label>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button type="button" id="privacyOpenCmpBtn" class="py-2.5 px-3.5 rounded-xl bg-white dark:bg-[#221C2E] border border-[var(--oneora-border)] text-xs font-bold text-[#2B2236] dark:text-[#F5EEFF] hover:border-[#5B3FD0] min-h-[44px]">Ad Consent Banner (CMP)</button>
            <button type="button" id="privacyOpenRemoveAdsBtn" class="py-2.5 px-3.5 rounded-xl bg-[#EFEAFF] dark:bg-[#2F244D] text-xs font-bold text-[#3E26A0] dark:text-[#E5DBFF] min-h-[44px]">Ad-Free Plans Info</button>
          </div>
        </div>

        <div class="p-4 rounded-2xl bg-white dark:bg-[#221C2E] border border-[var(--oneora-border)] space-y-3">
          <div>
            <h4 class="text-[14px] font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">Local Backup, Restore &amp; Deletion</h4>
            <p id="privacyDbStatsText" class="text-[12px] text-[#5C506B] dark:text-[#C5B9DA] mt-0.5">Checking IndexedDB local storage...</p>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <button type="button" id="privacyExportBackupBtn" class="py-2.5 px-3 rounded-xl bg-[#5B3FD0] text-white text-xs font-bold min-h-[42px]">Export JSON Backup</button>
            <label class="cursor-pointer py-2.5 px-3 rounded-xl bg-[#FAF6F0] dark:bg-[#1A1429] border border-[var(--oneora-border)] text-[#2B2236] dark:text-[#F5EEFF] text-xs font-bold min-h-[42px] inline-flex items-center justify-center">
              Restore Backup
              <input type="file" id="privacyImportBackupInput" accept="application/json,.json" class="hidden" />
            </label>
            <button type="button" id="privacyDeleteLocalBtn" class="py-2.5 px-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-400 text-xs font-bold min-h-[42px]">Delete Local Data</button>
          </div>
        </div>
      </div>
    `;
  }

  function renderModal() {
    var modal = ensureModalRoot();
    modal.innerHTML = `
      <div class="w-full max-w-5xl bg-white dark:bg-[#1A1429] rounded-t-[28px] sm:rounded-[28px] border border-[var(--oneora-border)] shadow-2xl overflow-hidden my-auto">
        <div class="px-5 py-4 border-b border-[var(--oneora-border)] flex items-center justify-between gap-3 bg-gradient-to-r from-[#F3EEFF] via-white to-[#EFEAFF] dark:from-[#261E40] dark:via-[#1A1429] dark:to-[#221C35]">
          <div class="flex items-center gap-3 min-w-0">
            <button type="button" id="monetizationBackBtn" data-oneora-back aria-label="Back from ONEORA Premium" class="pastel-back-circle !w-10 !h-10 shrink-0">
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>
            </button>
            <img src="./icon.svg" alt="ONEORA" class="w-10 h-10 rounded-xl shadow-xs shrink-0" />
            <div class="min-w-0">
              <h2 class="text-[17px] sm:text-[22px] font-extrabold text-[#2B2236] dark:text-[#F5EEFF] tracking-tight truncate">ONEORA Premium</h2>
              <p class="text-[12px] font-semibold text-[#5C506B] dark:text-[#C5B9DA] truncate">Plus ₹49 · Pro ₹99 · Max ₹149</p>
            </div>
          </div>
          <button type="button" id="monetizationCloseBtn" aria-label="Close ONEORA Premium" class="w-10 h-10 rounded-full bg-white dark:bg-[#221C2E] border border-[var(--oneora-border)] text-[#2B2236] dark:text-[#F5EEFF] font-extrabold flex items-center justify-center shrink-0">✕</button>
        </div>

        <div class="px-5 py-3 bg-[#FAF6F0] dark:bg-[#140F22] border-b border-[var(--oneora-border)] flex items-center gap-2 overflow-x-auto hide-scrollbar">
          <button type="button" data-m-tab="plans" class="px-4 py-2 rounded-full text-xs font-extrabold whitespace-nowrap min-h-[38px] ${activeModalTab === "plans" ? "bg-[#5B3FD0] text-white" : "bg-white dark:bg-[#221C2E] text-[#5C506B] dark:text-[#C5B9DA] border border-[var(--oneora-border)]"}">Plans</button>
          <button type="button" data-m-tab="manage" class="px-4 py-2 rounded-full text-xs font-extrabold whitespace-nowrap min-h-[38px] ${activeModalTab === "manage" ? "bg-[#5B3FD0] text-white" : "bg-white dark:bg-[#221C2E] text-[#5C506B] dark:text-[#C5B9DA] border border-[var(--oneora-border)]"}">Manage &amp; Restore</button>
          <button type="button" data-m-tab="privacy" class="px-4 py-2 rounded-full text-xs font-extrabold whitespace-nowrap min-h-[38px] ${activeModalTab === "privacy" ? "bg-[#5B3FD0] text-white" : "bg-white dark:bg-[#221C2E] text-[#5C506B] dark:text-[#C5B9DA] border border-[var(--oneora-border)]"}">Privacy &amp; Backup</button>
        </div>

        ${lastBillingFeedback ? `
          <div class="mx-5 mt-4 p-3.5 rounded-2xl border text-xs ${lastBillingFeedback.type === "error" ? "bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-200" : "bg-[#EEF2FF] dark:bg-[#1D2540] border-[#D8DEFA] dark:border-[#2C375E] text-[#252B55] dark:text-[#E2E8F0]"}">
            <p class="font-extrabold">${esc(lastBillingFeedback.title)}</p>
            <p class="mt-0.5">${esc(lastBillingFeedback.message)}</p>
          </div>
        ` : ""}

        <div class="p-5 max-h-[75dvh] overflow-y-auto">
          ${activeModalTab === "plans" ? renderPlansTab() : ""}
          ${activeModalTab === "manage" ? renderManageTab() : ""}
          ${activeModalTab === "privacy" ? renderPrivacyTab() : ""}
        </div>
      </div>
    `;

    var closeBtn = modal.querySelector("#monetizationCloseBtn");
    if (closeBtn) closeBtn.addEventListener("click", closeModal);

    modal.querySelectorAll("[data-m-tab]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        activeModalTab = btn.getAttribute("data-m-tab");
        lastBillingFeedback = null;
        renderModal();
      });
    });

    modal.querySelectorAll("[data-cycle]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        billingCycleUi = btn.getAttribute("data-cycle");
        renderModal();
      });
    });

    modal.querySelectorAll("[data-plan-action]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        requestPlanAction(btn.getAttribute("data-plan-action"), billingCycleUi);
      });
    });

    var restoreQuick = modal.querySelector("#monetizationRestoreQuickBtn");
    if (restoreQuick) restoreQuick.addEventListener("click", function () { restorePurchases(); });
    var manageQuick = modal.querySelector("#monetizationManageQuickBtn");
    if (manageQuick) manageQuick.addEventListener("click", openManageSubscriptionsPage);
    var restoreBtn = modal.querySelector("#monetizationRestoreBtn");
    if (restoreBtn) restoreBtn.addEventListener("click", function () { restorePurchases(); });
    var playManageBtn = modal.querySelector("#monetizationOpenPlayManageBtn");
    if (playManageBtn) playManageBtn.addEventListener("click", openManageSubscriptionsPage);

    var adsChk = modal.querySelector("#privacyPersonalizedAdsChk");
    if (adsChk) adsChk.addEventListener("change", function (e) {
      saveConsent({ personalizedAdsAllowed: Boolean(e.target.checked) });
      if (global.OneoraAds && typeof global.OneoraAds.saveConsent === "function") {
        global.OneoraAds.saveConsent(e.target.checked ? "accepted" : "non_personalized");
      }
      toast("Preference Saved", e.target.checked ? "Personalized ad consent saved." : "Non-personalized ads only preference saved.", "success");
    });

    var openCmpBtn = modal.querySelector("#privacyOpenCmpBtn");
    if (openCmpBtn) openCmpBtn.addEventListener("click", function () {
      closeModal();
      if (global.OneoraAds && typeof global.OneoraAds.openConsentBanner === "function") {
        global.OneoraAds.openConsentBanner();
      }
    });

    var openRemoveAdsBtn = modal.querySelector("#privacyOpenRemoveAdsBtn");
    if (openRemoveAdsBtn) openRemoveAdsBtn.addEventListener("click", function () {
      closeModal();
      if (global.OneoraAds && typeof global.OneoraAds.openRemoveAdsModal === "function") {
        global.OneoraAds.openRemoveAdsModal();
      }
    });

    if (activeModalTab === "privacy" && global.OneoraDB) {
      global.OneoraDB.getStorageSummary().then(function (sum) {
        var el = modal.querySelector("#privacyDbStatsText");
        if (el) el.textContent = sum.engine + " · " + sum.totalRecords + " local records protected offline.";
      });
    }

    var exportBtn = modal.querySelector("#privacyExportBackupBtn");
    if (exportBtn) exportBtn.addEventListener("click", async function () {
      if (!global.OneoraDB) return;
      var res = await global.OneoraDB.exportFullBackup();
      toast("Backup Exported", "Saved " + res.filename + " to your device.", "success");
    });

    var importInp = modal.querySelector("#privacyImportBackupInput");
    if (importInp) importInp.addEventListener("change", async function (e) {
      var f = e.target.files && e.target.files[0];
      if (!f || !global.OneoraDB) return;
      try {
        var res = await global.OneoraDB.importFullBackup(f);
        toast("Backup Restored", "Merged " + res.restoredModules + " module(s) safely.", "success");
        renderModal();
      } catch (err) {
        toast("Restore Failed", err instanceof Error ? err.message : "Invalid backup file.", "error");
      }
      e.target.value = "";
    });

    var delLocalBtn = modal.querySelector("#privacyDeleteLocalBtn");
    if (delLocalBtn) delLocalBtn.addEventListener("click", async function () {
      if (!delLocalBtn.dataset.armed) {
        delLocalBtn.dataset.armed = "1";
        delLocalBtn.textContent = "Tap again to confirm wipe";
        setTimeout(function () {
          if (delLocalBtn) {
            delete delLocalBtn.dataset.armed;
            delLocalBtn.textContent = "Delete Local Data";
          }
        }, 4500);
        return;
      }
      delete delLocalBtn.dataset.armed;
      if (global.OneoraDB) await global.OneoraDB.clearAllLocalRecords();
      toast("Local Data Cleared", "Planner, Money, and local IndexedDB records have been removed.", "info");
      renderModal();
    });
  }

  function updateProfileSummaryCard() {
    var planLabel = document.getElementById("profilePlanStatusText");
    var netLabel = document.getElementById("profileNetworkStatusText");
    if (planLabel) {
      planLabel.textContent = isSubscriptionEnabled() && (currentEntitlement.verifiedByServer || currentEntitlement.verifiedByPlay)
        ? currentEntitlement.plan.toUpperCase() + " Plan · Verified"
        : "ONEORA Free · Plus, Pro & Max coming soon";
    }
    if (netLabel) {
      netLabel.textContent = navigator.onLine
        ? "Online · All core offline tools ready · Zero account required"
        : "Offline Mode · All core PDF, Image, GPS Camera, Planner, Money & Vault tools work";
    }
  }

  document.addEventListener("DOMContentLoaded", function () {
    queryPlayProductDetails();
    refreshFromServer();
    updateProfileSummaryCard();
    window.addEventListener("online", updateProfileSummaryCard);
    window.addEventListener("offline", updateProfileSummaryCard);

    var openPremiumProfileBtn = document.getElementById("openPremiumProfileBtn");
    if (openPremiumProfileBtn) openPremiumProfileBtn.addEventListener("click", function () { openModal("plans"); });
    var settingsPremiumBannerBtn = document.getElementById("settingsPremiumBannerBtn");
    if (settingsPremiumBannerBtn) settingsPremiumBannerBtn.addEventListener("click", function () { openModal("plans"); });
    var openMemBtn = document.getElementById("openMembershipModalBtn");
    if (openMemBtn) openMemBtn.addEventListener("click", function () { openModal("plans"); });
    var openSubBtn = document.getElementById("openSubscriptionManageBtn");
    if (openSubBtn) openSubBtn.addEventListener("click", function () { openModal("manage"); });
    var openPrivBtn = document.getElementById("openPrivacyDashboardBtn");
    if (openPrivBtn) openPrivBtn.addEventListener("click", function () { openModal("privacy"); });

    var params = new URLSearchParams(window.location.search);
    var openParam = params.get("open");
    if (openParam === "membership" || openParam === "premium") setTimeout(function () { openModal("plans"); }, 350);
    if (openParam === "manage") setTimeout(function () { openModal("manage"); }, 350);
    if (openParam === "privacy") setTimeout(function () { openModal("privacy"); }, 350);
  });

  global.hasFeature = hasFeature;
  global.OneoraMonetization = {
    getConfig: function () { return remoteConfig; },
    getPlans: getPlansCatalog,
    isSubscriptionEnabled: isSubscriptionEnabled,
    getEntitlement: function () { return currentEntitlement; },
    getConsent: loadConsent,
    saveConsent: saveConsent,
    refreshFromServer: refreshFromServer,
    hasFeature: hasFeature,
    canAccess: canAccess,
    shouldShowAds: shouldShowAds,
    enterCriticalZone: enterCriticalZone,
    exitCriticalZone: exitCriticalZone,
    requestPlanAction: requestPlanAction,
    restorePurchases: restorePurchases,
    openManageSubscriptionsPage: openManageSubscriptionsPage,
    openPremiumScreen: function () { openModal("plans"); },
    openMembershipModal: function () { openModal("plans"); },
    openSubscriptionManager: function () { openModal("manage"); },
    openPrivacyDashboard: function () { openModal("privacy"); },
    closeModal: closeModal
  };
})(window);
