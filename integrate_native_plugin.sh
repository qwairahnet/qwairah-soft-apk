#!/usr/bin/env bash
set -euo pipefail

cd "$HOME/repo_build"

JAVA_DIR="android-soft/app/src/main/java/com/qwairah/soft"
MANIFEST="android-soft/app/src/main/AndroidManifest.xml"

mkdir -p "$JAVA_DIR"
cp -f android-overrides/java/MainActivity.java "$JAVA_DIR/MainActivity.java"
cp -f android-overrides/java/QwairahNativePlugin.java "$JAVA_DIR/QwairahNativePlugin.java"

# إضافة إذن SEND_SMS إذا لم يكن موجوداً مسبقاً في AndroidManifest.xml
if [ -f "$MANIFEST" ] && ! grep -q "android.permission.SEND_SMS" "$MANIFEST"; then
  python3 - "$MANIFEST" << 'PY_MAN'
import sys

path = sys.argv[1]
with open(path, "r", encoding="utf-8") as f:
    content = f.read()

perm_line = '    <uses-permission android:name="android.permission.SEND_SMS" />\n'
if "<manifest" in content and perm_line.strip() not in content:
    idx = content.find(">", content.find("<manifest"))
    if idx != -1:
        content = content[:idx+1] + "\n" + perm_line + content[idx+1:]
        with open(path, "w", encoding="utf-8") as f:
            f.write(content)
        print("تمت إضافة صلاحية SEND_SMS إلى AndroidManifest.xml")
PY_MAN
fi

git add -A
git commit -m "Integrate QwairahNativePlugin and MainActivity into android-soft" || true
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
      echo "تم بناء قويره سوفت مع QwairahNativePlugin بنجاح!"
    fi
    break
  fi
  sleep 15
done
