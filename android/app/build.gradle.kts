plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

val configuredAppUrl: String = (project.findProperty("APP_URL") as? String)
    ?.takeIf { it.isNotBlank() }
    ?: "https://appassets.androidplatform.net/index.html"

val configuredGithubRepo: String = (project.findProperty("GITHUB_REPO") as? String)
    ?.takeIf { it.isNotBlank() }
    ?: "scfsbishnupur2-sketch/oneora-app"

val appVersionCode: Int = (project.findProperty("ONEORA_VERSION_CODE") as? String)
    ?.trim()
    ?.toIntOrNull()
    ?: 14

val appVersionName: String = (project.findProperty("ONEORA_VERSION_NAME") as? String)
    ?.trim()
    ?.takeIf { it.isNotBlank() }
    ?: "3.1.0"

// Official Google AdMob TEST IDs (always used in debug builds)
val admobTestAppId = "ca-app-pub-3940256099942544~3347511713"
val admobTestBannerId = "ca-app-pub-3940256099942544/6300978111"
val admobTestNativeId = "ca-app-pub-3940256099942544/2247696110"
val admobTestRewardedId = "ca-app-pub-3940256099942544/5224354917"

fun readReleaseSecret(propName: String, legacyPropName: String? = null): String {
    val fromProp = (project.findProperty(propName) as? String)?.trim().orEmpty()
    if (fromProp.isNotEmpty()) return fromProp
    val fromEnv = System.getenv(propName)?.trim().orEmpty()
    if (fromEnv.isNotEmpty()) return fromEnv
    if (legacyPropName != null) {
        val fromLegacy = (project.findProperty(legacyPropName) as? String)?.trim().orEmpty()
        if (fromLegacy.isNotEmpty()) return fromLegacy
    }
    return ""
}

// Release AdMob IDs (read from GitHub Secrets via -P / env; debug builds always keep official test IDs)
val releaseAdmobAppId: String = readReleaseSecret("ADMOB_APP_ID_RELEASE", "ADMOB_APP_ID")
val releaseBannerUnitId: String = readReleaseSecret("ADMOB_BANNER_UNIT_ID_RELEASE", "ADMOB_BANNER_UNIT_ID")
val releaseNativeUnitId: String = readReleaseSecret("ADMOB_NATIVE_UNIT_ID_RELEASE", "ADMOB_NATIVE_UNIT_ID")
val releaseRewardedUnitId: String = readReleaseSecret("ADMOB_REWARDED_UNIT_ID_RELEASE", "ADMOB_REWARDED_UNIT_ID")

val isReleaseTagBuild: Boolean =
    (project.findProperty("RELEASE_TAG") as? String)?.trim()?.equals("true", ignoreCase = true) == true ||
    System.getenv("GITHUB_REF")?.trim()?.startsWith("refs/tags/") == true ||
    System.getenv("GITHUB_REF_TYPE")?.trim()?.equals("tag", ignoreCase = true) == true

fun isGoogleTestAdMobId(id: String): Boolean {
    val trimmed = id.trim()
    return trimmed == admobTestAppId ||
        trimmed == admobTestBannerId ||
        trimmed == admobTestNativeId ||
        trimmed == admobTestRewardedId ||
        trimmed.startsWith("ca-app-pub-3940256099942544")
}

gradle.taskGraph.whenReady {
    val runningReleaseTask = allTasks.any { task ->
        task.name.contains("Release", ignoreCase = false)
    }
    if (isReleaseTagBuild && runningReleaseTask) {
        if (releaseAdmobAppId.isBlank() || isGoogleTestAdMobId(releaseAdmobAppId)) {
            throw GradleException(
                "Release tag build blocked: ADMOB_APP_ID_RELEASE must be set from GitHub Secrets to your real AdMob App ID (cannot be empty or Google's test ID)."
            )
        }
        if (releaseBannerUnitId.isBlank() || isGoogleTestAdMobId(releaseBannerUnitId)) {
            throw GradleException(
                "Release tag build blocked: ADMOB_BANNER_UNIT_ID_RELEASE must be set from GitHub Secrets to your real AdMob Banner Unit ID (cannot be empty or Google's test ID)."
            )
        }
        if (releaseNativeUnitId.isNotBlank() && isGoogleTestAdMobId(releaseNativeUnitId)) {
            throw GradleException(
                "Release tag build blocked: ADMOB_NATIVE_UNIT_ID_RELEASE is still Google's test ID."
            )
        }
        if (releaseRewardedUnitId.isNotBlank() && isGoogleTestAdMobId(releaseRewardedUnitId)) {
            throw GradleException(
                "Release tag build blocked: ADMOB_REWARDED_UNIT_ID_RELEASE is still Google's test ID."
            )
        }
    }
}

android {
    namespace = "com.nayak.pdfbondhu"
    compileSdk = 36

    defaultConfig {
        applicationId = "com.oneora.app"
        minSdk = 24
        targetSdk = 36
        versionCode = appVersionCode
        versionName = appVersionName

        buildConfigField("String", "APP_URL", "\"$configuredAppUrl\"")
        buildConfigField("String", "GITHUB_REPO", "\"$configuredGithubRepo\"")
        buildConfigField("boolean", "SUBSCRIPTION_ENABLED", (project.findProperty("SUBSCRIPTION_ENABLED") as? String ?: "false"))
    }

    signingConfigs {
        val keystorePath = System.getenv("KEYSTORE_PATH")?.trim().orEmpty()
        val storePwd = System.getenv("KEYSTORE_PASSWORD")?.trim().orEmpty()
        val alias = System.getenv("KEY_ALIAS")?.trim().orEmpty()
        val keyPwd = System.getenv("KEY_PASSWORD")?.trim().orEmpty()
        if (keystorePath.isNotEmpty() && file(keystorePath).exists() &&
            storePwd.isNotEmpty() && alias.isNotEmpty() && keyPwd.isNotEmpty()
        ) {
            create("release") {
                storeFile = file(keystorePath)
                storePassword = storePwd
                keyAlias = alias
                keyPassword = keyPwd
                enableV1Signing = true
                enableV2Signing = true
                enableV3Signing = true
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            isDebuggable = false
            ndk {
                debugSymbolLevel = "FULL"
            }
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
            signingConfigs.findByName("release")?.let {
                signingConfig = it
            }

            manifestPlaceholders["admobAppId"] = releaseAdmobAppId.ifBlank { admobTestAppId }
            buildConfigField("boolean", "MONETIZATION_ENABLED", (project.findProperty("MONETIZATION_ENABLED") as? String ?: "true"))
            buildConfigField("boolean", "ADS_ENABLED", (project.findProperty("ADS_ENABLED") as? String ?: "false"))
            buildConfigField("String", "ADMOB_BANNER_UNIT_ID", "\"${releaseBannerUnitId.ifBlank { admobTestBannerId }}\"")
            buildConfigField("String", "ADMOB_NATIVE_UNIT_ID", "\"$releaseNativeUnitId\"")
            buildConfigField("String", "ADMOB_REWARDED_UNIT_ID", "\"$releaseRewardedUnitId\"")
        }
        debug {
            applicationIdSuffix = ".debug"
            isMinifyEnabled = false
            isShrinkResources = false

            manifestPlaceholders["admobAppId"] = admobTestAppId
            buildConfigField("boolean", "MONETIZATION_ENABLED", (project.findProperty("MONETIZATION_ENABLED") as? String ?: "true"))
            buildConfigField("boolean", "ADS_ENABLED", (project.findProperty("ADS_ENABLED") as? String ?: "false"))
            buildConfigField("String", "ADMOB_BANNER_UNIT_ID", "\"$admobTestBannerId\"")
            buildConfigField("String", "ADMOB_NATIVE_UNIT_ID", "\"$admobTestNativeId\"")
            buildConfigField("String", "ADMOB_REWARDED_UNIT_ID", "\"$admobTestRewardedId\"")
        }
    }

    bundle {
        language {
            enableSplit = false
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }

    buildFeatures {
        buildConfig = true
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.15.0")
    implementation("androidx.core:core-splashscreen:1.0.1")
    implementation("androidx.appcompat:appcompat:1.7.0")
    implementation("com.google.android.material:material:1.12.0")
    implementation("androidx.activity:activity-ktx:1.10.1")
    implementation("androidx.webkit:webkit:1.12.1")
    implementation("androidx.swiperefreshlayout:swiperefreshlayout:1.1.0")
    implementation("androidx.biometric:biometric:1.1.0")
    implementation("com.google.android.play:review-ktx:2.0.2")
    implementation("com.google.android.gms:play-services-ads:24.0.0")
    implementation("com.google.android.ump:user-messaging-platform:3.1.0")
}
