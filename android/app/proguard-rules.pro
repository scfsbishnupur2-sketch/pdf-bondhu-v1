# Keep JavaScript Bridge class and all @JavascriptInterface methods intact
-keepattributes JavascriptInterface,Signature,InnerClasses,EnclosingMethod,*Annotation*
-keep class com.nayak.pdfbondhu.MainActivity$AndroidBridge { *; }
-keepclassmembers class com.nayak.pdfbondhu.MainActivity$AndroidBridge {
    @android.webkit.JavascriptInterface <methods>;
}
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}

# Keep WebView clients, custom asset handler, and Android manifest components
-keep class com.nayak.pdfbondhu.MainActivity { *; }
-keep class com.nayak.pdfbondhu.MainActivity$* { *; }
-keep class com.nayak.pdfbondhu.ReminderReceiver { *; }
-keep class com.nayak.pdfbondhu.ReminderBootReceiver { *; }
-keep class * extends android.webkit.WebViewClient { *; }
-keep class * extends android.webkit.WebChromeClient { *; }
-keep class * implements androidx.webkit.WebViewAssetLoader$PathHandler { *; }

# Keep ONEORA AdMob & Billing wrappers
-keep class com.nayak.pdfbondhu.OneoraAdManager { *; }
-keep class com.nayak.pdfbondhu.OneoraBillingManager { *; }
-keep class com.nayak.pdfbondhu.OneoraMonetizationConfig { *; }

# Keep Google Mobile Ads (AdMob) & UMP Consent SDK classes
-keep class com.google.android.gms.ads.** { *; }
-keep class com.google.android.ump.** { *; }
-dontwarn com.google.android.gms.ads.**
-dontwarn com.google.android.ump.**

# Keep Google Play Billing classes (safe even when BillingClient is optional/unlinked)
-keep class com.android.billingclient.** { *; }
-dontwarn com.android.billingclient.**
