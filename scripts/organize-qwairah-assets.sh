#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]:-$0}")/.." && pwd)"
cd "$ROOT_DIR"

echo "=== 1. تنظيم الصور والفيديو في الجذر و assets/media ==="
for m in QWAIRAH_SOFT.png Generator_Qwairah_soft.png QwairahSoft_turorail.mp4; do
  if [ -f "$ROOT_DIR/$m" ]; then
    cp -f "$ROOT_DIR/$m" "$ROOT_DIR/assets/media/$m"
    echo "Synced $m -> assets/media/$m"
  else
    echo "WARNING: Missing $m in root!"
  fi
done

echo "=== 2. حقن الجسر والأزرار والخلفيات الزمردية-الذهبية في التطبيقين ==="
node - << 'NODE_EOF'
const fs = require('fs');
const path = require('path');

const root = process.cwd();
const toolbarPath = path.join(root, 'src/qwairah-native-toolbar.html');
const toolbarHtml = fs.existsSync(toolbarPath)
  ? fs.readFileSync(toolbarPath, 'utf8').trim()
  : '';

const scriptTags = [
  '<script src="src/qwairah-bridge.js"></script>',
  '<script src="src/qwairah-ui-actions.js"></script>'
].join('\n');

const targets = [
  { file: 'QwairahSoft_index.html', bg: 'QWAIRAH_SOFT.png', mode: 'app' },
  { file: 'QwairahSoft_actvation_panel.html', bg: 'Generator_Qwairah_soft.png', mode: 'generator' }
];

for (const item of targets) {
  const fullPath = path.join(root, item.file);
  if (!fs.existsSync(fullPath)) {
    console.log('Skip (not found):', item.file);
    continue;
  }

  let html = fs.readFileSync(fullPath, 'utf8');

  const bannerBlock = `
<div id="qwairah-brand-header" data-qw-mode="${item.mode}" data-qw-bg="${item.bg}" dir="rtl"
  style="margin:10px;padding:12px;border-radius:14px;border:1.5px solid #d4af37;
  background:linear-gradient(90deg,#084c30 0%,#05140e 24%,#05140e 76%,#084c30 100%);
  box-shadow:0 0 22px rgba(212,175,55,0.28);display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;font-family:'Tajawal',sans-serif;">
  <div style="display:flex;align-items:center;gap:12px;">
    <img src="${item.bg}" alt="${item.file}" style="height:84px;width:auto;max-width:120px;object-fit:contain;border-radius:10px;border:1px solid #ffd700;background:#041a11;padding:4px;" />
    <div>
      <div style="color:#ffd700;font-weight:800;font-size:16px;">قويرة سوفت — Qwairah Soft</div>
      <div style="color:#d8f8e8;font-size:12px;">${item.mode === 'generator' ? 'مولد البناء والتفعيل' : 'النظام المحاسبي والإداري'}</div>
    </div>
  </div>
  <button type="button" data-qw-action="play-tutorial" data-media-source="QwairahSoft_turorail.mp4" data-media-type="video"
    style="background:linear-gradient(135deg,#d4af37,#ffd700);color:#05140e;border:none;border-radius:9px;padding:9px 14px;font-weight:800;cursor:pointer;font-family:'Tajawal',sans-serif;">
    تعليم الاستخدام والفيديو
  </button>
</div>`;

  if (!html.includes('id="qwairah-brand-header"') && html.includes('<body')) {
    html = html.replace(/(<body[^>]*>)/i, `$1\n${bannerBlock}`);
  }

  if (toolbarHtml && !html.includes('id="qwairah-native-toolbar"') && /<\/body>/i.test(html)) {
    html = html.replace(/<\/body>/i, `${toolbarHtml}\n</body>`);
  }

  if (!html.includes('qwairah-bridge.js') && /<\/body>/i.test(html)) {
    html = html.replace(/<\/body>/i, `${scriptTags}\n</body>`);
  }

  fs.writeFileSync(fullPath, html, 'utf8');
  console.log('Organized & updated:', item.file);
}
NODE_EOF

echo "=== 3. تحديث نسخة dist إن وُجدت ==="
if [ -d "$ROOT_DIR/dist" ] && [ -f "$ROOT_DIR/QwairahSoft_index.html" ]; then
  cp -f "$ROOT_DIR/QwairahSoft_index.html" "$ROOT_DIR/dist/QwairahSoft_index.html"
  echo "Updated dist/QwairahSoft_index.html"
fi

echo "=== 4. تشغيل setup-android.sh لتزامن www و android ==="
if [ -f "$ROOT_DIR/scripts/setup-android.sh" ]; then
  bash "$ROOT_DIR/scripts/setup-android.sh"
fi

echo "=== الترتيب اكتمل بنجاح ==="
