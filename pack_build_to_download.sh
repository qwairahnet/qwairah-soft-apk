#!/data/data/com.termux/files/usr/bin/bash
set -e

REPO_DIR="${1:-$HOME/repo_build}"
STAMP="$(date +%Y-%m-%d_%H-%M)"
ZIP_NAME="qwairah_build_full_${STAMP}.zip"
TMP_ZIP="/data/data/com.termux/files/usr/tmp/${ZIP_NAME}"

if [ ! -d "$REPO_DIR" ]; then
  echo "❌ مجلد المستودع غير موجود: $REPO_DIR"
  exit 1
fi

# التأكد من توفر أداة zip
if ! command -v zip >/dev/null 2>&1; then
  echo "📦 تثبيت حزمة zip..."
  pkg install -y zip
fi

cd "$REPO_DIR"
rm -f "$TMP_ZIP"

echo "🗜️ جاري ضغط ملفات البناء والمشروع من: $REPO_DIR"
zip -r -q "$TMP_ZIP" . \
  -x ".git/*" \
  -x "node_modules/*" \
  -x "android/app/build/*" \
  -x "android/.gradle/*" \
  -x "*.apk"

# تحديد مسارات Download في الهاتف
DEST_DIRS=()
[ -d "/sdcard/Download" ] && DEST_DIRS+=("/sdcard/Download")
[ -d "$HOME/storage/downloads" ] && DEST_DIRS+=("$HOME/storage/downloads")

if [ ${#DEST_DIRS[@]} -eq 0 ]; then
  echo "⚠️ لم يتم العثور على مجلد Download؛ شغّل termux-setup-storage أولاً ثم أعد المحاولة."
  echo "الملف المضغوط محفوظ مؤقتاً في: $TMP_ZIP"
  exit 1
fi

for d in "${DEST_DIRS[@]}"; do
  cp -f "$TMP_ZIP" "$d/$ZIP_NAME"
  echo "✅ تم النسخ إلى: $d/$ZIP_NAME"
done

ls -lh "${DEST_DIRS[0]}/$ZIP_NAME"
