#!/usr/bin/env bash
set -euo pipefail

cd "$HOME/repo_build"

cat << 'PY_GEN' > make_safe_icons.py
import os
from PIL import Image, ImageOps

def find_first(candidates):
    for c in candidates:
        if os.path.isfile(c):
            return c
    return None

# نفضّل الصورة المربعة/الأوضح أولاً لتطبيق قويره سوفت والمولّد
soft_src = find_first([
    "www/QWAIRAH_SOFT.png", "QWAIRAH_SOFT.png", "apps/soft/www/QWAIRAH_SOFT.png",
    "www/logo.webp", "logo.webp", "www/Generator_Qwairah_soft.png"
])
gen_src = find_first([
    "www/Generator_Qwairah_soft.png", "Generator_Qwairah_soft.png", "apps/generator/www/Generator_Qwairah_soft.png",
    "www/logo.webp", "logo.webp", "www/QWAIRAH_SOFT.png"
])

sizes = {
    "mipmap-mdpi": 48,
    "mipmap-hdpi": 72,
    "mipmap-xhdpi": 96,
    "mipmap-xxhdpi": 144,
    "mipmap-xxxhdpi": 192,
}

def render_safe_icon(src_path, out_px, bg_rgb=(5, 20, 14)):
    im = Image.open(src_path).convert("RGBA")
    # وضع الصورة كاملة داخل مربع شفاف بنسبة 68% حتى لا يقصّها قناع اللانشر التكيفي
    inner_ratio = 0.68
    max_side = int(out_px * inner_ratio)
    fitted = ImageOps.contain(im, (max_side, max_side), method=Image.Resampling.LANCZOS)

    canvas = Image.new("RGBA", (out_px, out_px), (bg_rgb[0], bg_rgb[1], bg_rgb[2], 255))
    ox = (out_px - fitted.width) // 2
    oy = (out_px - fitted.height) // 2
    canvas.paste(fitted, (ox, oy), fitted)
    return canvas

for proj, src in [("android-soft", soft_src), ("android-generator", gen_src)]:
    res_root = os.path.join(proj, "app", "src", "main", "res")
    if not os.path.isdir(res_root) or not src:
        continue

    # إزالة أي ic_launcher قديم بصيغة webp أو xml قد تفرض قصاً مختلفاً
    for root, _, files in os.walk(res_root):
        for fn in files:
            if fn.startswith("ic_launcher") and not fn.endswith(".png"):
                try:
                    os.remove(os.path.join(root, fn))
                except OSError:
                    pass

    for folder, px in sizes.items():
        d = os.path.join(res_root, folder)
        os.makedirs(d, exist_ok=True)
        icon_img = render_safe_icon(src, px, bg_rgb=(5, 20, 14))
        for out_name in ["ic_launcher.png", "ic_launcher_round.png", "ic_launcher_foreground.png"]:
            icon_img.save(os.path.join(d, out_name), format="PNG")

    print(f"تم توليد أيقونات كاملة غير مقصوصة لـ {proj} من: {src}")
PY_GEN

python3 -m pip install --no-cache-dir Pillow 2>/dev/null || true
python3 make_safe_icons.py

VAR_B64="$(printf '%s' 'ext {
    minSdkVersion = rootProject.hasProperty("minSdkVersion") ? rootProject.ext.minSdkVersion : 23
    compileSdkVersion = rootProject.hasProperty("compileSdkVersion") ? rootProject.ext.compileSdkVersion : 34
    targetSdkVersion = rootProject.hasProperty("targetSdkVersion") ? rootProject.ext.targetSdkVersion : 34
    androidxActivityVersion = rootProject.hasProperty("androidxActivityVersion") ? rootProject.ext.androidxActivityVersion : "1.8.0"
    androidxAppCompatVersion = rootProject.hasProperty("androidxAppCompatVersion") ? rootProject.ext.androidxAppCompatVersion : "1.6.1"
    androidxCoreKtxVersion = rootProject.hasProperty("androidxCoreKtxVersion") ? rootProject.ext.androidxCoreKtxVersion : "1.12.0"
    androidxFragmentVersion = rootProject.hasProperty("androidxFragmentVersion") ? rootProject.ext.androidxFragmentVersion : "1.6.2"
    androidxWebkitVersion = rootProject.hasProperty("androidxWebkitVersion") ? rootProject.ext.androidxWebkitVersion : "1.9.0"
    junitVersion = rootProject.hasProperty("junitVersion") ? rootProject.ext.junitVersion : "4.13.2"
    androidxJunitVersion = rootProject.hasProperty("androidxJunitVersion") ? rootProject.ext.androidxJunitVersion : "1.1.5"
    androidxEspressoCoreVersion = rootProject.hasProperty("androidxEspressoCoreVersion") ? rootProject.ext.androidxEspressoCoreVersion : "3.5.1"
    cordovaAndroidVersion = rootProject.hasProperty("cordovaAndroidVersion") ? rootProject.ext.cordovaAndroidVersion : "12.0.1"
}' | base64 -w 0)"

PLUG_B64="$(printf '%s' 'apply plugin: '\''com.android.library'\''

android {
    namespace "capacitor.cordova.android.plugins"
    compileSdk rootProject.hasProperty("compileSdkVersion") ? rootProject.ext.compileSdkVersion : 34
    defaultConfig {
        minSdk rootProject.hasProperty("minSdkVersion") ? rootProject.ext.minSdkVersion : 23
        targetSdk rootProject.hasProperty("targetSdkVersion") ? rootProject.ext.targetSdkVersion : 34
    }
    compileOptions {
        sourceCompatibility JavaVersion.VERSION_17
        targetCompatibility JavaVersion.VERSION_17
    }
}

dependencies {
    implementation fileTree(dir: '\''src/main/libs'\'', include: ['\''*.jar'\''])
    implementation "androidx.appcompat:appcompat:$androidxAppCompatVersion"
}

if (file('\''cordova.variables.gradle'\'').exists()) {
    apply from: '\''cordova.variables.gradle'\''
}' | base64 -w 0)"

mkdir -p .github/workflows

cat << 'WF_EOF' > .github/workflows/build-apks.yml
name: Build Qwairah Soft & Generator APKs

on:
  push:
    branches:
      - main
  workflow_dispatch:

jobs:
  build-apks:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: "22"

      - name: Setup Java 17
        uses: actions/setup-java@v4
        with:
          distribution: "temurin"
          java-version: "17"

      - name: Build web and sync assets
        run: |
          npm ci --no-audit --no-fund || npm install --no-audit --no-fund
          npm run build
          mkdir -p apps/soft/www apps/generator/www android-soft/app/src/main/assets/public android-generator/app/src/main/assets/public
          [ -f www/index.html ] && cp -f www/index.html apps/soft/www/index.html || true
          if [ -f tools/activation_generator.html ]; then
            cp -f tools/activation_generator.html apps/generator/www/index.html
          elif [ -f QwairahSoft_actvation_panel.html ]; then
            cp -f QwairahSoft_actvation_panel.html apps/generator/www/index.html
          fi
          for f in QWAIRAH_SOFT.png Generator_Qwairah_soft.png logo.webp QwairahSoft_turorail.mp4; do
            [ -f "www/$f" ] && cp -f "www/$f" "apps/soft/www/$f" || true
            [ -f "$f" ] && cp -f "$f" "apps/soft/www/$f" || true
            [ -f "$f" ] && cp -f "$f" "apps/generator/www/$f" || true
          done
          cp -rf apps/soft/www/* android-soft/app/src/main/assets/public/ 2>/dev/null || true
          cp -rf apps/generator/www/* android-generator/app/src/main/assets/public/ 2>/dev/null || true

      - name: Render safe non-cropped launcher icons
        run: |
          python3 -m pip install --no-cache-dir --break-system-packages Pillow 2>/dev/null || pip install --no-cache-dir Pillow 2>/dev/null || true
          python3 make_safe_icons.py

      - name: Provision Capacitor Cordova plugin gradle files
        env:
          VAR_B64: __VAR_B64__
          PLUG_B64: __PLUG_B64__
        run: |
          for proj in android-soft android-generator; do
            d="$proj/capacitor-cordova-android-plugins"
            mkdir -p "$d/src/main/libs"
            printf '%s' "$VAR_B64" | base64 -d > "$d/cordova.variables.gradle"
            printf '%s' "$PLUG_B64" | base64 -d > "$d/build.gradle"
          done

      - name: Build Qwairah Soft APK
        run: |
          cd android-soft
          chmod +x gradlew
          ./gradlew assembleDebug --no-daemon

      - name: Build Qwairah Generator APK
        run: |
          cd android-generator
          chmod +x gradlew
          ./gradlew assembleDebug --no-daemon

      - name: Collect APKs
        run: |
          mkdir -p apks
          cp android-soft/app/build/outputs/apk/debug/app-debug.apk apks/QwairahSoft-debug.apk
          cp android-generator/app/build/outputs/apk/debug/app-debug.apk apks/QwairahGenerator-debug.apk

      - name: Upload APKs Artifact
        uses: actions/upload-artifact@v4
        with:
          name: qwairah-apks
          path: apks/*.apk
WF_EOF

sed -i "s|__VAR_B64__|${VAR_B64}|g; s|__PLUG_B64__|${PLUG_B64}|g" .github/workflows/build-apks.yml

git add -A
git commit -m "Render full uncropped launcher icons with safe margin" || true
git push -f origin main

HEAD_SHA="$(git rev-parse HEAD)"
echo "مراقبة البناء للـ commit ${HEAD_SHA:0:7} حتى الاكتمال..."
sleep 8

while true; do
  RUN_INFO="$(gh run list --limit 4 --json databaseId,status,conclusion,headSha | node -e '
    const d = JSON.parse(require("fs").readFileSync(0, "utf8"));
    const m = d.find(x => x.headSha === process.argv[1]);
    if (!m) process.exit(2);
    console.log(`${m.databaseId}|${m.status}|${m.conclusion || "running"}`);
  ' "$HEAD_SHA" 2>/dev/null || echo "WAIT")"

  if [ "$RUN_INFO" = "WAIT" ]; then
    echo "[$(date +%H:%M:%S)] بانتظار بدء التشغيل..."
    sleep 6
    continue
  fi

  IFS='|' read -r RID ST CN <<< "$RUN_INFO"
  echo "[$(date +%H:%M:%S)] Run ID: $RID | status: $ST | conclusion: $CN"

  if [ "$ST" = "completed" ]; then
    echo "النتيجة النهائية: $CN"
    if [ "$CN" != "success" ]; then
      gh run view "$RID" --log-failed 2>/dev/null | tail -n 60 || gh run view "$RID" --log 2>/dev/null | tail -n 60 || true
    else
      echo "تم بناء ملفات APK بالأيقونة الكاملة ورفع qwairah-apks بنجاح!"
    fi
    break
  fi
  sleep 15
done
