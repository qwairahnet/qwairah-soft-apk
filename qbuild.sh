#!/usr/bin/env bash
set -euo pipefail

REPO_DIR="$HOME/repo_build"
REPO_SLUG="qwairahnet/qwairah-soft-v3"
BRANCH="main"
MSG="${1:-Update files and build Android package}"
DOWNLOAD_DIR="${2:-$HOME/downloads_qwairah}"

cd "$REPO_DIR"

# محاولة بناء حزم الويب إن وُجد build.mjs دون إيقاف السكربت إذا كانت حزمة اختيارية غير مثبتة
if [ -f "package.json" ] && grep -q '"build"' package.json; then
  npm run build || true
fi

# إضافة جميع التعديلات المعدّلة والملفات الجديدة المتتبعة والغير متتبعة (باستثناء ما يمنعه .gitignore)
git add -A

if git diff --cached --quiet; then
  echo "لا توجد تغييرات جديدة للرفع، سيتم تتبع أحدث بناء نشط أو أخير على $BRANCH..."
else
  git commit -m "$MSG"
  git push origin "$BRANCH"
  echo "تم رفع التعديلات إلى $BRANCH — انتظار تسجيل التشغيل في GitHub Actions..."
  sleep 6
fi

RUN_ID=""
for _ in $(seq 1 12); do
  RUN_ID=$(gh run list -R "$REPO_SLUG" --limit 8 --json databaseId,status,headBranch | python3 -c '
import sys, json
runs = [r for r in json.load(sys.stdin) if r.get("headBranch") == "main"]
active = next((r["databaseId"] for r in runs if r.get("status") in ("in_progress", "queued")), None)
print(active or (runs[0]["databaseId"] if runs else ""))
')
  if [ -n "$RUN_ID" ]; then
    break
  fi
  sleep 3
done

if [ -z "$RUN_ID" ]; then
  echo "لم يتم العثور على رقم تشغيل (RUN_ID)."
  exit 1
fi

echo "=== متابعة البناء رقم: $RUN_ID ==="
if gh run watch -R "$REPO_SLUG" "$RUN_ID" --exit-status; then
  echo "نجح البناء رقم $RUN_ID بالكامل!"
  mkdir -p "$DOWNLOAD_DIR"
  rm -rf "${DOWNLOAD_DIR:?}/run_${RUN_ID}"
  mkdir -p "${DOWNLOAD_DIR}/run_${RUN_ID}"
  gh run download -R "$REPO_SLUG" "$RUN_ID" -D "${DOWNLOAD_DIR}/run_${RUN_ID}" || true
  echo "الملفات المحمّلة في: ${DOWNLOAD_DIR}/run_${RUN_ID}"
  find "${DOWNLOAD_DIR}/run_${RUN_ID}" -type f || true
else
  echo "فشل البناء رقم $RUN_ID — عرض السطور الفاشلة:"
  gh run view -R "$REPO_SLUG" "$RUN_ID" --log-failed | tail -n 60 || true
  exit 1
fi
