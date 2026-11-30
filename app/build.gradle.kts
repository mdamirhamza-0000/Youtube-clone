plugins {
    id("com.android.application")
}

// Web app ki files (repo root) build ke waqt APK ke assets mein copy hoti hain.
val copyWeb = tasks.register<Copy>("copyWeb") {
    from(rootProject.projectDir) {
        include("index.html", "manifest.webmanifest", "icon.jpg", "css/**", "js/**")
    }
    into(layout.buildDirectory.dir("webassets"))
}

android {
    namespace = "com.youtubeclone.web"
    compileSdk = 34

    defaultConfig {
        // Purane Android (NewPipe) app se alag id, dono saath install ho sakte hain.
        applicationId = "com.youtubeclone.web"
        minSdk = 24
        targetSdk = 34
        versionCode = System.getenv("APP_VERSION_CODE")?.toIntOrNull() ?: 1
        versionName = System.getenv("APP_VERSION_NAME") ?: "1.0"
    }

    signingConfigs {
        // Fixed key: naya APK purane ke upar install ho jata hai.
        create("release") {
            storeFile = file("youtubeclone-web.jks")
            storePassword = "youtubeclone"
            keyAlias = "ytweb"
            keyPassword = "youtubeclone"
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            signingConfig = signingConfigs.getByName("release")
        }
    }

    sourceSets["main"].assets.srcDir(layout.buildDirectory.dir("webassets"))

    lint {
        checkReleaseBuilds = false
        abortOnError = false
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}

tasks.named("preBuild") { dependsOn(copyWeb) }

dependencies {
    implementation("androidx.webkit:webkit:1.11.0")
}
