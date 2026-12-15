package com.nayak.pdfbondhu

import android.content.Context
import org.json.JSONObject

/**
 * Google Play Billing Manager for ONEORA.
 *
 * Safety & Security Rules:
 * - Never crashes when no Play Console products exist yet or when BillingClient is not configured.
 * - Never trusts client-only premium flags or simulates purchases.
 * - All future purchases must send purchaseToken to /api/billing/verify-android for
 *   server-side verification via Google Play Developer API before unlocking PLUS/PRO.
 */
class OneoraBillingManager(@Suppress("UNUSED_PARAMETER") context: Context) {

    fun getStatusJson(): String {
        return runCatching {
            JSONObject().apply {
                put("monetizationEnabled", OneoraMonetizationConfig.monetizationEnabled)
                put("adsEnabled", OneoraMonetizationConfig.adsEnabled)
                put("subscriptionEnabled", OneoraMonetizationConfig.subscriptionEnabled)
                put("playBillingSdkLinked", false)
                put("productsAvailable", false)
                put("activePlan", "free")
                put("environment", if (BuildConfig.DEBUG) "development" else "production")
            }.toString()
        }.getOrDefault("""{"activePlan":"free","subscriptionEnabled":false,"productsAvailable":false}""")
    }

    fun requestPurchase(productId: String?): String {
        return runCatching {
            val cleanId = productId?.trim().orEmpty()
            val allowedProducts = setOf(
                OneoraMonetizationConfig.PRODUCT_PLUS_MONTHLY,
                OneoraMonetizationConfig.PRODUCT_PLUS_YEARLY,
                OneoraMonetizationConfig.PRODUCT_PRO_MONTHLY,
                OneoraMonetizationConfig.PRODUCT_PRO_YEARLY,
                OneoraMonetizationConfig.PRODUCT_AI_PACK_100,
                OneoraMonetizationConfig.PRODUCT_AI_PACK_500
            )

            if (cleanId.isEmpty() || !allowedProducts.contains(cleanId)) {
                return@runCatching JSONObject().apply {
                    put("ok", false)
                    put("code", "PRODUCT_NOT_AVAILABLE")
                    put("message", "This product is not available yet.")
                }.toString()
            }

            if (!OneoraMonetizationConfig.subscriptionEnabled) {
                return@runCatching JSONObject().apply {
                    put("ok", false)
                    put("code", "FREE_LAUNCH_MODE")
                    put("message", "ONEORA subscriptions are not active yet. All core tools are currently free.")
                }.toString()
            }

            JSONObject().apply {
                put("ok", false)
                put("code", "NO_PRODUCTS_CONFIGURED")
                put("message", "No Google Play products are configured yet for this app.")
            }.toString()
        }.getOrDefault("""{"ok":false,"code":"BILLING_UNAVAILABLE","message":"Billing is currently unavailable."}""")
    }

    fun restorePurchases(): String {
        return runCatching {
            if (!OneoraMonetizationConfig.subscriptionEnabled) {
                return@runCatching JSONObject().apply {
                    put("ok", true)
                    put("restored", false)
                    put("plan", "free")
                    put("message", "Live subscriptions are not activated yet — all core ONEORA tools are already free.")
                }.toString()
            }

            JSONObject().apply {
                put("ok", true)
                put("restored", false)
                put("plan", "free")
                put("message", "No active Google Play subscriptions found.")
            }.toString()
        }.getOrDefault("""{"ok":false,"restored":false,"plan":"free"}""")
    }
}
