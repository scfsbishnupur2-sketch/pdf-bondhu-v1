plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

val configuredAppUrl: String = (project.findProperty("APP_URL") as? String)
    ?.takeIf { it.isNotBlank() }
    ?: "https://appassets.androidplatform.net/index.html"

val configuredGithubRepo: String = (project.findProperty("GITHUB_REPO") as? String)
    ?.takeIf { it.isNotBlank() }
    ?: "scfsbishnupur2-sketch/pdf-bondhu-v1"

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

// Release AdMob IDs (read from Gradle properties / CI -P overrides; never hardcode live secrets here)
val releaseAdmobAppId: String = (project.findProperty("ADMOB_APP_ID_RELEASE") as? String)
    ?.trim()
    ?.takeIf { it.isNotBlank() }
    ?: admobTestAppId
val releaseBannerUnitId: String = (project.findProperty("ADMOB_BANNER_UNIT_ID_RELEASE") as? String)
    ?.trim()
    ?.takeIf { it.isNotBlank() }
    ?: (project.findProperty("ADMOB_BANNER_UNIT_ID") as? String)?.trim()?.takeIf { it.isNotBlank() }
    ?: admobTestBannerId
val releaseNativeUnitId: String = (project.findProperty("ADMOB_NATIVE_UNIT_ID_RELEASE") as? String)
    ?.trim()
    ?.takeIf { it.isNotBlank() }
    ?: (project.findProperty("ADMOB_NATIVE_UNIT_ID") as? String)?.trim()?.takeIf { it.isNotBlank() }
    ?: admobTestNativeId
val releaseRewardedUnitId: String = (project.findProperty("ADMOB_REWARDED_UNIT_ID_RELEASE") as? String)
    ?.trim()
    ?.takeIf { it.isNotBlank() }
    ?: (project.findProperty("ADMOB_REWARDED_UNIT_ID") as? String)?.trim()?.takeIf { it.isNotBlank() }
    ?: admobTestRewardedId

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
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
            signingConfigs.findByName("release")?.let {
                signingConfig = it
            }

            manifestPlaceholders["admobAppId"] = releaseAdmobAppId
            buildConfigField("boolean", "MONETIZATION_ENABLED", (project.findProperty("MONETIZATION_ENABLED") as? String ?: "true"))
            buildConfigField("boolean", "ADS_ENABLED", (project.findProperty("ADS_ENABLED") as? String ?: "true"))
            buildConfigField("String", "ADMOB_BANNER_UNIT_ID", "\"$releaseBannerUnitId\"")
            buildConfigField("String", "ADMOB_NATIVE_UNIT_ID", "\"$releaseNativeUnitId\"")
            buildConfigField("String", "ADMOB_REWARDED_UNIT_ID", "\"$releaseRewardedUnitId\"")
        }
        debug {
            applicationIdSuffix = ".debug"
            isMinifyEnabled = false
            isShrinkResources = false

            manifestPlaceholders["admobAppId"] = admobTestAppId
            buildConfigField("boolean", "MONETIZATION_ENABLED", (project.findProperty("MONETIZATION_ENABLED") as? String ?: "true"))
            buildConfigField("boolean", "ADS_ENABLED", (project.findProperty("ADS_ENABLED") as? String ?: "true"))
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
    implementation("androidx.appcompat:appcompat:1.7.0")
    implementation("com.google.android.material:material:1.12.0")
    implementation("androidx.activity:activity-ktx:1.10.1")
    implementation("androidx.webkit:webkit:1.12.1")
    implementation("androidx.swiperefreshlayout:swiperefreshlayout:1.1.0")
    implementation("androidx.biometric:biometric:1.1.0")
    implementation("com.google.android.gms:play-services-ads:24.0.0")
    implementation("com.google.android.ump:user-messaging-platform:3.1.0")
}
