#!/usr/bin/env bash
set -euo pipefail

REPO_DIR="$HOME/repo_build"
cd "$REPO_DIR"

JAVA_DIR="android-soft/app/src/main/java/com/qwairah/soft"
MANIFEST="android-soft/app/src/main/AndroidManifest.xml"
VARS_GRADLE="android-soft/variables.gradle"
WORKFLOW_FILE=".github/workflows/build-apks.yml"

mkdir -p "$JAVA_DIR" .github/workflows

# 1) نسخ ملفات الكود الأصلي إن وجدت
[ -f "android-overrides/java/MainActivity.java" ] && cp -f "android-overrides/java/MainActivity.java" "$JAVA_DIR/MainActivity.java"
[ -f "android-overrides/java/QwairahNativePlugin.java" ] && cp -f "android-overrides/java/QwairahNativePlugin.java" "$JAVA_DIR/QwairahNativePlugin.java"

# 2) تحديث minSdk / compileSdk / targetSdk في variables.gradle ليدعم الأجهزة الحديثة والأقدم
if [ -f "$VARS_GRADLE" ]; then
  python3 - "$VARS_GRADLE" << 'PY_VARS'
import re, sys

p = sys.argv[1]
with open(p, "r", encoding="utf-8") as f:
    txt = f.read()

replacements = {
    r"minSdkVersion\s*=\s*\d+": "minSdkVersion = 22",
    r"compileSdkVersion\s*=\s*\d+": "compileSdkVersion = 35",
    r"targetSdkVersion\s*=\s*\d+": "targetSdkVersion = 35",
}

for pat, val in replacements.items():
    if re.search(pat, txt):
        txt = re.sub(pat, val, txt)
    else:
        txt += f"\n    {val}"

with open(p, "w", encoding="utf-8") as f:
    f.write(txt.strip() + "\n")
print("تم تحديث variables.gradle (minSdk=22, compileSdk=35, targetSdk=35)")
PY_VARS
fi

# 3) التأكد من وجود صلاحية SEND_SMS في AndroidManifest.xml
if [ -f "$MANIFEST" ] && ! grep -q "android.permission.SEND_SMS" "$MANIFEST"; then
  python3 - "$MANIFEST" << 'PY_MAN'
import sys

path = sys.argv[1]
with open(path, "r", encoding="utf-8") as f:
    content = f.read()

perm_line = '    <uses-permission android:name="android.permission.SEND_SMS" />\n'
if "<manifest" in content:
    idx = content.find(">", content.find("<manifest"))
    if idx != -1:
        content = content[:idx+1] + "\n" + perm_line + content[idx+1:]
        with open(path, "w", encoding="utf-8") as f:
            f.write(content)
        print("تمت إضافة صلاحية SEND_SMS إلى AndroidManifest.xml")
PY_MAN
fi

# 4) كتابة Workflow يدعم Debug APK + Release AAB (لـ Google Play) + Release APK
cat << 'YML_EOF' > "$WORKFLOW_FILE"
name: Build Qwairah Soft & Generator (APK + Play AAB)

on:
  workflow_dispatch:
  push:
    branches: [ main ]

jobs:
  build-android:
    runs-on: ubuntu-latest
    env:
      ANDROID_HOME: /usr/local/lib/android/sdk
      ANDROID_SDK_ROOT: /usr/local/lib/android/sdk

    steps:
      - uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '22'

      - name: Setup Java 17
        uses: actions/setup-java@v4
        with:
          distribution: 'temurin'
          java-version: '17'

      - name: Install Android SDK 35 & Build-Tools if missing
        run: |
          SDKMANAGER=""
          if [ -x "$ANDROID_HOME/cmdline-tools/latest/bin/sdkmanager" ]; then
            SDKMANAGER="$ANDROID_HOME/cmdline-tools/latest/bin/sdkmanager"
          elif [ -x "$ANDROID_HOME/cmdline-tools/16.0/bin/sdkmanager" ]; then
            SDKMANAGER="$ANDROID_HOME/cmdline-tools/16.0/bin/sdkmanager"
          fi
          if [ -n "$SDKMANAGER" ]; then
            yes | "$SDKMANAGER" --sdk_root="$ANDROID_HOME" --licenses >/dev/null || true
            yes | "$SDKMANAGER" --sdk_root="$ANDROID_HOME" "platforms;android-35" "build-tools;35.0.0" >/dev/null || true
          fi

      - name: Install npm dependencies and build web
        run: |
          npm install
          npm run build
          mkdir -p apps/soft/www apps/generator/www android-soft/app/src/main/assets/public android-generator/app/src/main/assets/public
          cp www/index.html apps/soft/www/index.html
          [ -f tools/activation_generator.html ] && cp tools/activation_generator.html apps/generator/www/index.html || true
          cp apps/soft/www/index.html android-soft/app/src/main/assets/public/index.html
          [ -f apps/generator/www/index.html ] && cp apps/generator/www/index.html android-generator/app/src/main/assets/public/index.html || true

          if [ ! -f android-soft/gradlew ] && [ -f package.json ] && grep -q "@capacitor/cli" package.json; then
            if [ ! -d android ]; then
              npx cap add android || true
            fi
            if [ -d android ]; then
              cp -rn android/* android-soft/ 2>/dev/null || true
              npx cap sync android || true
            fi
          fi

          if [ -f scripts/setup-android.sh ]; then
            bash scripts/setup-android.sh || true
          fi

      - name: Prepare Release Keystore (from Secrets or temporary fallback)
        id: keystore
        run: |
          mkdir -p release-keys
          if [ -n "${{ secrets.RELEASE_KEYSTORE_BASE64 }}" ] && [ -n "${{ secrets.RELEASE_KEY_ALIAS }}" ] && [ -n "${{ secrets.RELEASE_STORE_PASSWORD }}" ] && [ -n "${{ secrets.RELEASE_KEY_PASSWORD }}" ]; then
            echo "${{ secrets.RELEASE_KEYSTORE_BASE64 }}" | base64 -d > release-keys/qwairah-release.jks
            echo "KS_PATH=$(pwd)/release-keys/qwairah-release.jks" >> "$GITHUB_ENV"
            echo "KS_ALIAS=${{ secrets.RELEASE_KEY_ALIAS }}" >> "$GITHUB_ENV"
            echo "KS_STORE_PASS=${{ secrets.RELEASE_STORE_PASSWORD }}" >> "$GITHUB_ENV"
            echo "KS_KEY_PASS=${{ secrets.RELEASE_KEY_PASSWORD }}" >> "$GITHUB_ENV"
            echo "SIGNED_RELEASE=true" >> "$GITHUB_ENV"
          else
            keytool -genkeypair -v -keystore release-keys/temp-release.jks \
              -alias qwairah -keyalg RSA -keysize 2048 -validity 10000 \
              -storepass qwairah123 -keypass qwairah123 \
              -dname "CN=Qwairah Soft, OU=IT, O=Qwairah, L=Aden, S=Aden, C=YE"
            echo "KS_PATH=$(pwd)/release-keys/temp-release.jks" >> "$GITHUB_ENV"
            echo "KS_ALIAS=qwairah" >> "$GITHUB_ENV"
            echo "KS_STORE_PASS=qwairah123" >> "$GITHUB_ENV"
            echo "KS_KEY_PASS=qwairah123" >> "$GITHUB_ENV"
            echo "SIGNED_RELEASE=false" >> "$GITHUB_ENV"
          fi

      - name: Build Android Soft & Generator (Debug APK + Release AAB + Release APK)
        run: |
          mkdir -p dist-outputs

          # بناء android-soft إذا كان gradlew موجوداً
          if [ -f android-soft/gradlew ]; then
            cd android-soft
            chmod +x gradlew
            ./gradlew assembleDebug
            ./gradlew bundleRelease -Pandroid.injected.signing.store.file="$KS_PATH" \
              -Pandroid.injected.signing.store.password="$KS_STORE_PASS" \
              -Pandroid.injected.signing.key.alias="$KS_ALIAS" \
              -Pandroid.injected.signing.key.password="$KS_KEY_PASS" || ./gradlew bundleRelease
            ./gradlew assembleRelease -Pandroid.injected.signing.store.file="$KS_PATH" \
              -Pandroid.injected.signing.store.password="$KS_STORE_PASS" \
              -Pandroid.injected.signing.key.alias="$KS_ALIAS" \
              -Pandroid.injected.signing.key.password="$KS_KEY_PASS" || ./gradlew assembleRelease
            cd ..

            cp android-soft/app/build/outputs/apk/debug/app-debug.apk dist-outputs/QwairahSoft-debug.apk || true
            find android-soft/app/build/outputs/bundle -name "*.aab" -exec cp {} dist-outputs/QwairahSoft-release.aab \; || true
            find android-soft/app/build/outputs/apk/release -name "*.apk" -exec cp {} dist-outputs/QwairahSoft-release.apk \; || true
          else
            echo "Warning: android-soft/gradlew not found"
          fi

          # بناء android-generator إذا كان gradlew موجوداً
          if [ -f android-generator/gradlew ]; then
            cd android-generator
            chmod +x gradlew
            ./gradlew assembleDebug
            ./gradlew bundleRelease -Pandroid.injected.signing.store.file="$KS_PATH" \
              -Pandroid.injected.signing.store.password="$KS_STORE_PASS" \
              -Pandroid.injected.signing.key.alias="$KS_ALIAS" \
              -Pandroid.injected.signing.key.password="$KS_KEY_PASS" || ./gradlew bundleRelease
            cd ..

            cp android-generator/app/build/outputs/apk/debug/app-debug.apk dist-outputs/QwairahGenerator-debug.apk || true
            find android-generator/app/build/outputs/bundle -name "*.aab" -exec cp {} dist-outputs/QwairahGenerator-release.aab \; || true
          fi

      - name: Upload Build Artifacts (APKs + Play Store AABs)
        uses: actions/upload-artifact@v4
        with:
          name: qwairah-play-and-apk-outputs
          path: dist-outputs/*
YML_EOF
