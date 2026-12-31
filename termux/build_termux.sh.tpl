#!/data/data/com.termux/files/usr/bin/bash
# =====================================================================
#  قـويــره سوفت — سكربت Termux
#  يفكّ المشروع كاملاً، يبني www/index.html، ثم (اختياري) يرفعه إلى GitHub
#  ليبني GitHub Actions ملف APK، أو يشغّله محلياً كتطبيق ويب.
#  ملاحظة: بناء APK نفسه (Gradle + Android SDK) غير عملي داخل Termux؛
#  الطريقة الموثوقة هي GitHub Actions (الخيار 2).
# =====================================================================
set -e
DIR="$HOME/qwairah-soft"
echo "== تجهيز الأدوات =="
pkg update -y >/dev/null 2>&1 || true
pkg install -y nodejs git python openssh >/dev/null 2>&1 || pkg install -y nodejs git python
echo "== فك المشروع في $DIR =="
mkdir -p "$DIR"
sed -n '/^__PAYLOAD_BELOW__$/,$p' "$0" | tail -n +2 | base64 -d | tar xz -C "$DIR"
cd "$DIR"
echo "== تثبيت أدوات البناء =="
npm install --no-audit --no-fund typescript >/dev/null 2>&1 || npm install typescript
echo "== بناء www/index.html =="
node build.mjs
echo
echo "اختر:"
echo " 1) تشغيل التطبيق محلياً (http://localhost:8080) وفتحه في Chrome ثم «إضافة إلى الشاشة الرئيسية»"
echo " 2) رفع المشروع إلى مستودع GitHub الخاص بك لبناء APK تلقائياً (يحتاج رمز Personal Access Token بصلاحية repo)"
echo " 3) خروج"
read -p "الخيار: " C
if [ "$C" = "1" ]; then
  cd www && (command -v termux-open-url >/dev/null && termux-open-url http://localhost:8080 || true)
  python -m http.server 8080
elif [ "$C" = "2" ]; then
  read -p "اسم المستودع (owner/repo) [qwairahnet/qwairah-soft-v3]: " REPO; REPO=${REPO:-qwairahnet/qwairah-soft-v3}
  read -s -p "GitHub token: " TOK; echo
  cd "$DIR"; rm -rf .git; git init -q -b main; git config user.email "build@local"; git config user.name "Qwairah Build"
  printf 'node_modules\nandroid\nsrc/_base_patched.js\n' > .gitignore
  git add -A; git commit -qm "Qwairah Soft v5 build"
  git remote add origin "https://x-access-token:${TOK}@github.com/${REPO}.git"
  git push -f origin main
  git remote set-url origin "https://github.com/${REPO}.git"
  echo "تم الرفع. افتح: https://github.com/${REPO}/actions  وحمّل ملف qwairah-soft-debug-apk من نتيجة التشغيل."
fi
exit 0
__PAYLOAD_BELOW__
