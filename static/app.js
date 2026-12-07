
function fmtEn(num) {
  const n = Number(num || 0);
  return n.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
}
async function loadAppTheme() {
  try {
    const res = await fetch('/api/settings');
    const s = await res.json();
    if (s.app_font_size) document.documentElement.style.setProperty('--app-font-size', s.app_font_size + 'px');
    if (s.app_font_color) document.documentElement.style.setProperty('--app-font-color', s.app_font_color);
    return s;
  } catch (e) { return {}; }
}
document.addEventListener('DOMContentLoaded', loadAppTheme);
