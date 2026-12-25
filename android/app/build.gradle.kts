import java.util.Properties

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

val fitlyHost: String = providers.gradleProperty("fitlyHost").get()

// Release signing: keystore.properties next to this folder (never committed), or the
// FITLY_KEYSTORE* environment variables in CI. Without either, release builds use the debug key.
val keyProps = Properties().apply {
    val f = rootProject.file("keystore.properties")
    if (f.exists()) f.inputStream().use { load(it) }
}
fun signing(name: String, env: String): String? = keyProps.getProperty(name) ?: System.getenv(env)

android {
    namespace = "app.fitly.android"
    compileSdk = 36

    defaultConfig {
        applicationId = "app.fitly.android"
        minSdk = 26
        targetSdk = 36
        versionCode = (System.getenv("FITLY_VERSION_CODE") ?: "3").toInt()
        versionName = System.getenv("FITLY_VERSION_NAME") ?: "1.1.1"
        manifestPlaceholders["fitlyHost"] = fitlyHost
        buildConfigField("String", "FITLY_HOST", "\"$fitlyHost\"")
        resValue(
            "string",
            "asset_statements",
            """[{"relation": ["delegate_permission/common.handle_all_urls"], "target": {"namespace": "web", "site": "https://$fitlyHost"}}]""",
        )
    }

    signingConfigs {
        val store = signing("storeFile", "FITLY_KEYSTORE")
        if (store != null) {
            create("release") {
                // A relative path is read from the android/ folder, next to keystore.properties.
                storeFile = rootProject.file(store)
                storePassword = signing("storePassword", "FITLY_KEYSTORE_PASSWORD")
                keyAlias = signing("keyAlias", "FITLY_KEY_ALIAS")
                keyPassword = signing("keyPassword", "FITLY_KEY_PASSWORD")
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
            signingConfig = signingConfigs.findByName("release") ?: signingConfigs.getByName("debug")
        }
    }

    buildFeatures {
        buildConfig = true
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}

kotlin {
    compilerOptions {
        jvmTarget.set(org.jetbrains.kotlin.gradle.dsl.JvmTarget.JVM_17)
    }
}

dependencies {
    implementation("com.google.androidbrowserhelper:androidbrowserhelper:2.8.0")
    implementation("androidx.health.connect:connect-client:1.1.0")
    implementation("androidx.activity:activity-ktx:1.13.1")
    implementation("androidx.lifecycle:lifecycle-runtime-ktx:2.11.1")
    implementation("androidx.core:core-ktx:1.17.0")
    testImplementation("junit:junit:4.13.2")
}
