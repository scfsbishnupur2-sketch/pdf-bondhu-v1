package com.nayak.pdfbondhu

/**
 * Central Android Monetization & Feature Flag Configuration for ONEORA.
 *
 * - Debug builds ALWAYS use official Google AdMob TEST IDs.
 * - Release builds read AdMob IDs from Gradle properties / CI secrets (BuildConfig).
 * - Ads are restricted strictly to Home, Category lists, and Result screens, and
 *   never display inside camera/scanner flows, editing/saving actions, or over bottom bars.
 */
object OneoraMonetizationConfig {
    val monetizationEnabled: Boolean = BuildConfig.MONETIZATION_ENABLED
    val adsEnabled: Boolean = BuildConfig.MONETIZATION_ENABLED && BuildConfig.ADS_ENABLED
    val subscriptionEnabled: Boolean = BuildConfig.MONETIZATION_ENABLED && BuildConfig.SUBSCRIPTION_ENABLED

    // Official Google AdMob TEST unit IDs (always used in debug builds)
    private const val GOOGLE_TEST_BANNER_ID = "ca-app-pub-3940256099942544/6300978111"
    private const val GOOGLE_TEST_NATIVE_ID = "ca-app-pub-3940256099942544/2247696110"
    private const val GOOGLE_TEST_REWARDED_ID = "ca-app-pub-3940256099942544/5224354917"

    fun bannerUnitId(): String =
        if (BuildConfig.DEBUG) GOOGLE_TEST_BANNER_ID else BuildConfig.ADMOB_BANNER_UNIT_ID

    fun nativeUnitId(): String =
        if (BuildConfig.DEBUG) GOOGLE_TEST_NATIVE_ID else BuildConfig.ADMOB_NATIVE_UNIT_ID

    fun rewardedUnitId(): String =
        if (BuildConfig.DEBUG) GOOGLE_TEST_REWARDED_ID else BuildConfig.ADMOB_REWARDED_UNIT_ID

    // Google Play Console product IDs (inactive until subscriptionEnabled = true and products exist)
    const val PRODUCT_PLUS_MONTHLY = "oneora_plus_monthly"
    const val PRODUCT_PLUS_YEARLY = "oneora_plus_yearly"
    const val PRODUCT_PRO_MONTHLY = "oneora_pro_monthly"
    const val PRODUCT_PRO_YEARLY = "oneora_pro_yearly"
    const val PRODUCT_MAX_MONTHLY = "oneora_max_monthly"
    const val PRODUCT_MAX_YEARLY = "oneora_max_yearly"
    const val PRODUCT_AI_PACK_100 = "oneora_ai_pack_100"
    const val PRODUCT_AI_PACK_500 = "oneora_ai_pack_500"

    // Only these non-intrusive screens may host adaptive banner ads
    val allowedAdZones: Set<String> = setOf(
        "home",
        "category",
        "result"
    )

    // Never show ads on camera, scanner, editing, saving, vault, or action-button flows
    val criticalBlockedZones: Set<String> = setOf(
        "camera",
        "scanner",
        "pdf_scanner",
        "gps_camera",
        "pdf_edit",
        "file_save",
        "digital_sign",
        "payment",
        "vault",
        "onboarding",
        "action_bar"
    )

    fun isZoneAllowedForAds(zoneName: String?): Boolean {
        val norm = zoneName?.trim()?.lowercase().orEmpty()
        if (norm.isEmpty()) return false
        if (criticalBlockedZones.contains(norm)) return false
        return allowedAdZones.contains(norm)
    }
}
