package com.nayak.pdfbondhu

import android.app.Activity
import android.content.Context
import android.os.Bundle
import android.view.View
import android.view.ViewGroup
import com.google.ads.mediation.admob.AdMobAdapter
import com.google.android.gms.ads.AdListener
import com.google.android.gms.ads.AdRequest
import com.google.android.gms.ads.AdSize
import com.google.android.gms.ads.AdView
import com.google.android.gms.ads.LoadAdError
import com.google.android.gms.ads.MobileAds
import com.google.android.ump.ConsentInformation
import com.google.android.ump.ConsentRequestParameters
import com.google.android.ump.UserMessagingPlatform
import org.json.JSONObject
import java.lang.ref.WeakReference
import java.util.concurrent.atomic.AtomicBoolean

/**
 * Policy-Compliant Google AdMob + UMP Consent Manager for ONEORA.
 *
 * Guarantees:
 * - Runs Google UMP consent flow BEFORE initializing MobileAds or requesting any ad.
 * - Keeps ads completely OFF if UMP reports canRequestAds() == false or user declines consent.
 * - Debug builds use Google TEST unit IDs; release builds use BuildConfig unit IDs.
 * - Banners only show in Home, Category, and Result zones inside a dedicated sibling container
 *   so ads NEVER cover the WebView bottom bar or action buttons.
 * - Immediately hides ads in camera/scanner, PDF edit, save, sign, vault, or onboarding safe zones.
 * - Never sends private document contents or financial records to advertising SDKs.
 */
class OneoraAdManager(context: Context) {
    private val appContext = context.applicationContext
    private val prefs = appContext.getSharedPreferences("oneora_monetization_prefs", Context.MODE_PRIVATE)
    private val mobileAdsInitialized = AtomicBoolean(false)

    private var activityRef: WeakReference<Activity>? = null
    private var bannerContainerRef: WeakReference<ViewGroup>? = null
    private var consentInformation: ConsentInformation? = null
    private var bannerAdView: AdView? = null

    @Volatile
    private var umpCanRequestAds: Boolean = false

    @Volatile
    private var inCriticalSafeZone: Boolean = false

    @Volatile
    private var activeSafeZoneName: String = ""

    @Volatile
    private var isPremiumAdFree: Boolean = false

    @Volatile
    private var pendingBannerZone: String? = null

    fun attachBannerContainer(activity: Activity, container: ViewGroup) {
        activityRef = WeakReference(activity)
        bannerContainerRef = WeakReference(container)
        activity.runOnUiThread {
            container.visibility = View.GONE
        }
    }

    /**
     * Runs Google UMP consent check on app launch.
     * MobileAds is ONLY initialized after UMP confirms consent allows ad requests.
     */
    fun initializeConsentAndAds(activity: Activity) {
        activityRef = WeakReference(activity)
        if (!OneoraMonetizationConfig.adsEnabled) {
            umpCanRequestAds = false
            hideBanner()
            return
        }

        runCatching {
            val params = ConsentRequestParameters.Builder()
                .setTagForUnderAgeOfConsent(false)
                .build()

            val info = UserMessagingPlatform.getConsentInformation(activity)
            consentInformation = info

            info.requestConsentInfoUpdate(
                activity,
                params,
                {
                    UserMessagingPlatform.loadAndShowConsentFormIfRequired(activity) { _ ->
                        val allowed = runCatching { info.canRequestAds() }.getOrDefault(false)
                        umpCanRequestAds = allowed
                        if (allowed) {
                            initializeMobileAdsIfNeeded(activity)
                            pendingBannerZone?.let { zone ->
                                showBanner(zone)
                            }
                        } else {
                            destroyBannerView()
                        }
                    }
                },
                {
                    // On offline / network failure, use previously cached UMP consent status
                    val cachedAllowed = runCatching { info.canRequestAds() }.getOrDefault(false)
                    umpCanRequestAds = cachedAllowed
                    if (cachedAllowed) {
                        initializeMobileAdsIfNeeded(activity)
                    } else {
                        hideBanner()
                    }
                }
            )

            // If consent was already obtained in an earlier session, initialize MobileAds now
            if (info.canRequestAds()) {
                umpCanRequestAds = true
                initializeMobileAdsIfNeeded(activity)
            }
        }.onFailure {
            umpCanRequestAds = false
            hideBanner()
        }
    }

    private fun initializeMobileAdsIfNeeded(activity: Activity) {
        if (!OneoraMonetizationConfig.adsEnabled || !umpCanRequestAds) return
        if (mobileAdsInitialized.compareAndSet(false, true)) {
            runCatching {
                MobileAds.initialize(activity.applicationContext) {}
            }.onFailure {
                mobileAdsInitialized.set(false)
            }
        }
    }

    fun setSafeZone(active: Boolean, zoneName: String?) {
        val cleanZone = zoneName?.trim()?.lowercase().orEmpty()
        inCriticalSafeZone = active
        activeSafeZoneName = if (active) cleanZone else ""
        if (active || OneoraMonetizationConfig.criticalBlockedZones.contains(cleanZone)) {
            pendingBannerZone = null
            hideBanner()
        }
    }

    fun setPremiumAdFree(adFree: Boolean) {
        isPremiumAdFree = adFree
        if (adFree) {
            pendingBannerZone = null
            destroyBannerView()
        }
    }

    fun setPersonalizedConsent(allowed: Boolean) {
        prefs.edit().putBoolean("personalized_ads_consent", allowed).apply()
    }

    fun isPersonalizedConsentAllowed(): Boolean {
        return prefs.getBoolean("personalized_ads_consent", false)
    }

    fun isConsentPermittingAds(): Boolean {
        val infoAllowed = runCatching { consentInformation?.canRequestAds() ?: umpCanRequestAds }.getOrDefault(false)
        return umpCanRequestAds && infoAllowed
    }

    fun hideBanner() {
        val activity = activityRef?.get()
        val container = bannerContainerRef?.get()
        if (activity != null && container != null) {
            activity.runOnUiThread {
                runCatching {
                    bannerAdView?.pause()
                    container.visibility = View.GONE
                }
            }
        }
    }

    fun showBanner(zoneName: String?) {
        val normZone = normalizeZone(zoneName)
        if (!OneoraMonetizationConfig.adsEnabled || isPremiumAdFree) {
            hideBanner()
            return
        }
        if (inCriticalSafeZone || !OneoraMonetizationConfig.isZoneAllowedForAds(normZone)) {
            hideBanner()
            return
        }
        if (!isConsentPermittingAds()) {
            pendingBannerZone = normZone
            hideBanner()
            return
        }

        val unitId = OneoraMonetizationConfig.bannerUnitId().trim()
        if (unitId.isBlank()) {
            hideBanner()
            return
        }

        val activity = activityRef?.get() ?: return
        val container = bannerContainerRef?.get() ?: return
        pendingBannerZone = normZone

        activity.runOnUiThread {
            runCatching {
                if (inCriticalSafeZone || isPremiumAdFree || !isConsentPermittingAds()) {
                    container.visibility = View.GONE
                    return@runCatching
                }
                initializeMobileAdsIfNeeded(activity)

                val existing = bannerAdView
                if (existing != null && existing.adUnitId == unitId && existing.parent === container) {
                    existing.resume()
                    container.visibility = View.VISIBLE
                    return@runCatching
                }

                container.removeAllViews()
                bannerAdView?.destroy()

                val density = activity.resources.displayMetrics.density.coerceAtLeast(1f)
                val widthPx = if (container.width > 0) {
                    container.width
                } else {
                    activity.resources.displayMetrics.widthPixels
                }
                val adWidthDp = (widthPx / density).toInt().coerceAtLeast(320)
                val adSize = AdSize.getCurrentOrientationAnchoredAdaptiveBannerAdSize(activity, adWidthDp)

                val adView = AdView(activity).apply {
                    adUnitId = unitId
                    setAdSize(adSize)
                    adListener = object : AdListener() {
                        override fun onAdLoaded() {
                            if (!inCriticalSafeZone && !isPremiumAdFree && isConsentPermittingAds()) {
                                container.visibility = View.VISIBLE
                            } else {
                                container.visibility = View.GONE
                            }
                        }

                        override fun onAdFailedToLoad(error: LoadAdError) {
                            container.visibility = View.GONE
                        }
                    }
                }

                bannerAdView = adView
                container.addView(adView)
                adView.loadAd(buildAdRequest())
            }.onFailure {
                container.visibility = View.GONE
            }
        }
    }

    private fun buildAdRequest(): AdRequest {
        val builder = AdRequest.Builder()
        if (!isPersonalizedConsentAllowed()) {
            val extras = Bundle().apply {
                putString("npa", "1")
            }
            builder.addNetworkExtrasBundle(AdMobAdapter::class.java, extras)
        }
        return builder.build()
    }

    private fun normalizeZone(raw: String?): String {
        val value = raw?.trim()?.lowercase().orEmpty()
        return when {
            value == "home" || value.contains("home") -> "home"
            value == "category" || value.contains("category") || value.contains("tools") -> "category"
            value == "result" || value.contains("result") -> "result"
            else -> value
        }
    }

    fun requestPlacement(slotType: String?, zoneName: String?): JSONObject {
        val safeSlot = slotType?.trim()?.lowercase().orEmpty()
        val safeZone = normalizeZone(zoneName)
        val result = JSONObject()
        result.put("slotType", safeSlot)
        result.put("zone", safeZone)

        if (!OneoraMonetizationConfig.adsEnabled) {
            result.put("shown", false)
            result.put("reason", "ads_disabled")
            return result
        }
        if (isPremiumAdFree) {
            result.put("shown", false)
            result.put("reason", "premium_ad_free")
            return result
        }
        if (!isConsentPermittingAds()) {
            result.put("shown", false)
            result.put("reason", "consent_not_granted")
            return result
        }
        if (inCriticalSafeZone || !OneoraMonetizationConfig.isZoneAllowedForAds(safeZone)) {
            hideBanner()
            result.put("shown", false)
            result.put("reason", "zone_blocked_or_safe_zone")
            return result
        }

        val unitId = when (safeSlot) {
            "banner" -> OneoraMonetizationConfig.bannerUnitId()
            "native" -> OneoraMonetizationConfig.nativeUnitId()
            "rewarded" -> OneoraMonetizationConfig.rewardedUnitId()
            else -> ""
        }
        if (unitId.isBlank()) {
            result.put("shown", false)
            result.put("reason", "missing_ad_unit_id")
            return result
        }

        if (safeSlot == "banner") {
            showBanner(safeZone)
            result.put("shown", true)
            result.put("reason", "banner_requested")
            result.put("personalized", isPersonalizedConsentAllowed())
            return result
        }

        result.put("shown", false)
        result.put("reason", "slot_not_active")
        result.put("personalized", isPersonalizedConsentAllowed())
        return result
    }

    fun onPause() {
        runCatching { bannerAdView?.pause() }
    }

    fun onResume() {
        runCatching {
            if (!inCriticalSafeZone && !isPremiumAdFree && isConsentPermittingAds()) {
                bannerAdView?.resume()
            }
        }
    }

    fun onDestroy() {
        pendingBannerZone = null
        destroyBannerView()
        activityRef = null
        bannerContainerRef = null
    }

    private fun destroyBannerView() {
        val activity = activityRef?.get()
        val container = bannerContainerRef?.get()
        val cleanup = {
            runCatching {
                bannerAdView?.destroy()
                bannerAdView = null
                container?.removeAllViews()
                container?.visibility = View.GONE
            }
        }
        if (activity != null) {
            activity.runOnUiThread { cleanup() }
        } else {
            cleanup()
        }
    }
}
