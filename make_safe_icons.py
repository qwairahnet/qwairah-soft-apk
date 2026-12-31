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
    inner_ratio = 0.88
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
