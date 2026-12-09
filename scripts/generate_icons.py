import os
import sys
from PIL import Image

src_path = sys.argv[1]
res_root = "android/app/src/main/res"

orig = Image.open(src_path).convert("RGBA")
bbox = orig.getbbox()
if bbox:
    orig = orig.crop(bbox)

def make_centered_icon(size, scale=0.68, bg_color=(3, 26, 15, 255)):
    canvas = Image.new("RGBA", (size, size), bg_color)
    logo_copy = orig.copy()
    logo_copy.thumbnail((int(size * scale), int(size * scale)), Image.Resampling.LANCZOS)
    x = (size - logo_copy.width) // 2
    y = (size - logo_copy.height) // 2
    canvas.paste(logo_copy, (x, y), logo_copy)
    return canvas

def make_foreground_only(size, scale=0.58):
    canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    logo_copy = orig.copy()
    logo_copy.thumbnail((int(size * scale), int(size * scale)), Image.Resampling.LANCZOS)
    x = (size - logo_copy.width) // 2
    y = (size - logo_copy.height) // 2
    canvas.paste(logo_copy, (x, y), logo_copy)
    return canvas

densities = {
    "mipmap-mdpi": 48,
    "mipmap-hdpi": 72,
    "mipmap-xhdpi": 96,
    "mipmap-xxhdpi": 144,
    "mipmap-xxxhdpi": 192,
}

for folder, px in densities.items():
    out_dir = os.path.join(res_root, folder)
    os.makedirs(out_dir, exist_ok=True)
    make_centered_icon(px, scale=0.68, bg_color=(3, 26, 15, 255)).save(os.path.join(out_dir, "ic_launcher.png"), "PNG")
    make_centered_icon(px, scale=0.68, bg_color=(3, 26, 15, 255)).save(os.path.join(out_dir, "ic_launcher_round.png"), "PNG")
    make_foreground_only(int(px * 2.25), scale=0.58).save(os.path.join(out_dir, "ic_launcher_foreground.png"), "PNG")

values_dir = os.path.join(res_root, "values")
os.makedirs(values_dir, exist_ok=True)
with open(os.path.join(values_dir, "ic_launcher_background.xml"), "w", encoding="utf-8") as f:
    f.write('<resources>\n    <color name="ic_launcher_background">#031A0F</color>\n</resources>\n')

anydpi_dir = os.path.join(res_root, "mipmap-anydpi-v26")
os.makedirs(anydpi_dir, exist_ok=True)
adaptive_xml = '''<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background"/>
    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>
    <monochrome android:drawable="@mipmap/ic_launcher_foreground"/>
</adaptive-icon>
'''
for fname in ("ic_launcher.xml", "ic_launcher_round.xml"):
    with open(os.path.join(anydpi_dir, fname), "w", encoding="utf-8") as f:
        f.write(adaptive_xml)

print("Generated full Qwairah Soft icons successfully.")
