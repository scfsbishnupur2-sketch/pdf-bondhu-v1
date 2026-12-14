(function(global) {
  "use strict";
  var STORAGE_KEY = "oneora_consent_config_v2";
  var defaultConfig = {
    appVersion: "3.9.0",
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

  function isFlagEnabled() {
    try {
      return Boolean(global.OneoraConfig && global.OneoraConfig.ADS && global.OneoraConfig.ADS.isAdsEnabled());
    } catch (e) {
      return false;
    }
  }

  function loadConfig() {
    var liveAds = isFlagEnabled();
    try {
      var saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
      return Object.assign({}, defaultConfig, saved, {
        appVersion: "3.9.0",
        launchFreeMode: !liveAds,
        adsEnabled: liveAds
      });
    } catch (e) {
      return Object.assign({}, defaultConfig, { launchFreeMode: !liveAds, adsEnabled: liveAds });
    }
  }

  function saveConfig(patch) {
    var next = Object.assign(loadConfig(), patch || {});
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch (e) {}
    return next;
  }

  var OneoraAdService = {
    getConfig: loadConfig,
    setConsent: function(allowPersonalized) {
      return saveConfig({
        personalizedAdsConsent: Boolean(allowPersonalized),
        consentRecordedAt: new Date().toISOString()
      });
    },
    isProcessingSafeZone: false,
    enterProcessingSafeZone: function() {
      this.isProcessingSafeZone = true;
      this.hideBannerSafe();
    },
    exitProcessingSafeZone: function() {
      this.isProcessingSafeZone = false;
    },
    hideBannerSafe: function() {
      try {
        if (global.OneoraNative && typeof global.OneoraNative.hideBannerAd === "function") {
          global.OneoraNative.hideBannerAd();
        } else if (global.AndroidBridge && typeof global.AndroidBridge.hideBannerAd === "function") {
          global.AndroidBridge.hideBannerAd();
        }
      } catch (e) {}
    },
    requestSafePlacement: function(slotName) {
      var cfg = loadConfig();
      if (cfg.launchFreeMode || !cfg.adsEnabled || this.isProcessingSafeZone) {
        return { shown: false, reason: "free_launch_or_processing_safe_zone", slot: slotName };
      }
      if (global.OneoraAds && typeof global.OneoraAds.canRenderSlot === "function") {
        return global.OneoraAds.canRenderSlot(slotName);
      }
      return { shown: false, reason: "cmp_consent_required", slot: slotName };
    }
  };
  global.OneoraAdService = OneoraAdService;
  // Backward-compatible alias
  global.PDFBondhuMonetization = OneoraAdService;
})(window);
