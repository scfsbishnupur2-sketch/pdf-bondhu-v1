(function(global) {
  const STORAGE_KEY = "oneora_consent_config_v2";
  const defaultConfig = {
    appVersion: "3.1.0",
    launchFreeMode: true,
    adsEnabled: false,
    personalizedAdsConsent: false,
    consentRecordedAt: null,
    // Modular flags for future optional Premium tier (all free & unlocked at launch)
    featureModules: {
      advancedOcr: { enabled: true, tier: "free_at_launch" },
      batchProcessing: { enabled: true, tier: "free_at_launch" },
      encryptedVault: { enabled: true, tier: "free_at_launch" },
      cloudSyncAdapter: { enabled: false, tier: "future_optional" },
      adFreeMode: { enabled: true, tier: "free_at_launch" }
    }
  };
  function loadConfig() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
      return Object.assign({}, defaultConfig, saved, { launchFreeMode: true, adsEnabled: false });
    } catch (e) {
      return Object.assign({}, defaultConfig);
    }
  }
  function saveConfig(patch) {
    const next = Object.assign(loadConfig(), patch || {});
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch (e) {
    }
    return next;
  }
  const OneoraAdService = {
    getConfig: loadConfig,
    setConsent(allowPersonalized) {
      return saveConfig({
        personalizedAdsConsent: Boolean(allowPersonalized),
        consentRecordedAt: (/* @__PURE__ */ new Date()).toISOString()
      });
    },
    isProcessingSafeZone: false,
    enterProcessingSafeZone() {
      this.isProcessingSafeZone = true;
      this.hideBannerSafe();
    },
    exitProcessingSafeZone() {
      this.isProcessingSafeZone = false;
    },
    hideBannerSafe() {
      try {
        if (global.AndroidBridge && typeof global.AndroidBridge.hideBannerAd === "function") {
          global.AndroidBridge.hideBannerAd();
        }
      } catch (e) {
      }
    },
    requestSafePlacement(slotName) {
      const cfg = loadConfig();
      if (cfg.launchFreeMode || !cfg.adsEnabled || this.isProcessingSafeZone) {
        return { shown: false, reason: "free_launch_or_processing_safe_zone", slot: slotName };
      }
      return { shown: false, reason: "sdk_not_active", slot: slotName };
    }
  };
  global.OneoraAdService = OneoraAdService;
  // Backward-compatible alias
  global.PDFBondhuMonetization = OneoraAdService;
})(window);
