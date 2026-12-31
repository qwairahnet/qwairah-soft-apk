#!/usr/bin/env bash
# يُشغَّل بعد: npx cap add android  (وقبل cap sync / gradlew) — آمن للتشغيل أكثر من مرة
set -euo pipefail
cd "$(dirname "$0")/.."
A=android
[ -d "$A" ] || { echo "مجلد android غير موجود — شغّل: npx cap add android"; exit 1; }

PKG_DIR="$A/app/src/main/java/com/qwairah/soft"
mkdir -p "$PKG_DIR"
cp android-overrides/java/*.java "$PKG_DIR/"
# إن وُجد MainActivity في حزمة أخرى فاحذفه
find "$A/app/src/main/java" -name MainActivity.java ! -path "$PKG_DIR/*" -delete || true

# مسارات مزوّد الملفات
mkdir -p "$A/app/src/main/res/xml"
cat > "$A/app/src/main/res/xml/qs_paths.xml" <<'XML'
<?xml version="1.0" encoding="utf-8"?>
<paths xmlns:android="http://schemas.android.com/apk/res/android">
    <cache-path name="qs_share" path="qs_share/" />
    <external-cache-path name="qs_share_ext" path="qs_share/" />
</paths>
XML

MF="$A/app/src/main/AndroidManifest.xml"
python3 - "$MF" <<'PY'
import sys
p=sys.argv[1];s=open(p,encoding='utf-8').read()
add=''
for x in ['INTERNET','ACCESS_NETWORK_STATE','RECORD_AUDIO','CAMERA','MODIFY_AUDIO_SETTINGS','SEND_SMS','READ_CONTACTS','ACCESS_FINE_LOCATION','ACCESS_COARSE_LOCATION','VIBRATE']:
    n='android.permission.'+x
    if n not in s: add+='    <uses-permission android:name="%s" />\n'%n
if 'WRITE_EXTERNAL_STORAGE' not in s:
    add+='    <uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE" android:maxSdkVersion="28" />\n'
for f in ['camera','camera.autofocus','microphone','telephony','location','location.gps','touchscreen']:
    n='android.hardware.'+f
    if n not in s: add+='    <uses-feature android:name="%s" android:required="false" />\n'%n
if '<queries>' not in s:
    add+='''    <queries>
        <package android:name="com.whatsapp" />
        <package android:name="com.whatsapp.w4b" />
        <package android:name="org.telegram.messenger" />
        <package android:name="org.telegram.messenger.web" />
        <package android:name="org.thunderdog.challegram" />
        <package android:name="org.telegram.plus" />
        <intent><action android:name="android.speech.action.RECOGNIZE_SPEECH" /></intent>
        <intent><action android:name="android.speech.RecognitionService" /></intent>
        <intent><action android:name="android.intent.action.TTS_SERVICE" /></intent>
        <intent><action android:name="android.intent.action.SEND" /><data android:mimeType="*/*" /></intent>
        <intent><action android:name="android.intent.action.VIEW" /><data android:scheme="https" /></intent>
        <intent><action android:name="android.intent.action.VIEW" /><data android:scheme="tg" /></intent>
        <intent><action android:name="android.media.action.IMAGE_CAPTURE" /></intent>
        <intent><action android:name="android.media.action.VIDEO_CAPTURE" /></intent>
    </queries>
'''
if add:
    s=s.replace('<application',add+'    <application',1)
for k,v in [('android:requestLegacyExternalStorage','true'),('android:largeHeap','true'),('android:hardwareAccelerated','true')]:
    if k not in s: s=s.replace('<application','<application %s="%s"'%(k,v),1)
if 'QsFileProvider' not in s:
    prov='''        <provider android:name=".QsFileProvider" android:authorities="${applicationId}.qsfiles" android:exported="false" android:grantUriPermissions="true">
            <meta-data android:name="android.support.FILE_PROVIDER_PATHS" android:resource="@xml/qs_paths" />
        </provider>
'''
    s=s.replace('</application>',prov+'    </application>',1)
open(p,'w',encoding='utf-8').write(s)
PY

# إصدارات SDK: أندرويد 5.1 (API 22) وحتى 14 (API 34) فما فوق
VG="$A/variables.gradle"
if [ -f "$VG" ]; then
  sed -i -E 's/minSdkVersion *= *[0-9]+/minSdkVersion = 22/; s/compileSdkVersion *= *[0-9]+/compileSdkVersion = 34/; s/targetSdkVersion *= *[0-9]+/targetSdkVersion = 34/' "$VG"
fi
GP="$A/gradle.properties"
grep -q "android.useAndroidX" "$GP" 2>/dev/null || echo "android.useAndroidX=true" >> "$GP"
grep -q "org.gradle.jvmargs" "$GP" 2>/dev/null || echo "org.gradle.jvmargs=-Xmx2048m -Dfile.encoding=UTF-8" >> "$GP"

# أيقونات التطبيق (ImageMagick إن توفّر)
if command -v convert >/dev/null 2>&1 && [ -s android-overrides/icon-1024.png ]; then
  declare -A SZ=( [mdpi]=48 [hdpi]=72 [xhdpi]=96 [xxhdpi]=144 [xxxhdpi]=192 )
  for d in "${!SZ[@]}"; do
    s=${SZ[$d]}; dir="$A/app/src/main/res/mipmap-$d"; mkdir -p "$dir"
    convert android-overrides/icon-1024.png -resize ${s}x${s} "$dir/ic_launcher.png" || continue
    cp "$dir/ic_launcher.png" "$dir/ic_launcher_round.png"
    convert android-overrides/icon-fg-1024.png -resize $((s*9/4))x$((s*9/4)) "$dir/ic_launcher_foreground.png" || true
  done
  rm -rf "$A/app/src/main/res/mipmap-anydpi-v26" || true
else
  echo "تنبيه: لا أيقونة مخصصة/ImageMagick — ستبقى الأيقونة الافتراضية"
fi

sed -i 's#<string name="app_name">[^<]*</string>#<string name="app_name">قويره سوفت</string>#; s#<string name="title_activity_main">[^<]*</string>#<string name="title_activity_main">قويره سوفت</string>#' "$A/app/src/main/res/values/strings.xml" || true
echo "تم تجهيز مشروع أندرويد."
