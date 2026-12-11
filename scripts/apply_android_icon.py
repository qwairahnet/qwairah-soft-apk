import glob
import os
import shutil
import sys
from PIL import Image, ImageChops

img_path = sys.argv[1]
res_dir = sys.argv[2]

sizes = {
    "mipmap-mdpi": 48,
    "mipmap-hdpi": 72,
    "mipmap-xhdpi": 96,
    "mipmap-xxhdpi": 144,
    "mipmap-xxxhdpi": 192,
}

for v26_dir in glob.glob(os.path.join(res_dir, "mipmap-*-v26")):
    shutil.rmtree(v26_dir, ignore_errors=True)

for xml_name in ("ic_launcher.xml", "ic_launcher_round.xml"):
    for xml_path in glob.glob(os.path.join(res_dir, "mipmap-*", xml_name)):
        os.remove(xml_path)

im = Image.open(img_path).convert("RGBA")
w, h = im.size

# قصّ الخلفية السوداء الخالصة أو الشفافة حول الشعار ليظهر الشعار كبيراً وكاملاً
bg_probe = im.getpixel((0, 0))
if bg_probe[3] == 0:
    alpha = im.split()[3]
    bbox = alpha.getbbox()
    if bbox:
        im = im.crop(bbox)
else:
    bg_solid = Image.new("RGBA", (w, h), (bg_probe[0], bg_probe[1], bg_probe[2], 255))
    diff = ImageChops.difference(im, bg_solid).convert("RGB")
    bbox = diff.getbbox()
    if bbox:
        # إبقاء هامش بسيط جداً (2%) حتى لا تُقص أطراف الشعار الذهبية
        pad_x = max(1, int((bbox[2] - bbox[0]) * 0.02))
        pad_y = max(1, int((bbox[3] - bbox[1]) * 0.02))
        x1 = max(0, bbox[0] - pad_x)
        y1 = max(0, bbox[1] - pad_y)
        x2 = min(w, bbox[2] + pad_x)
        y2 = min(h, bbox[3] + pad_y)
        im = im.crop((x1, y1, x2, y2))

# جعل الصورة مربعة بملء الإطار من المنتصف بدون إطار أبيض
cw, ch = im.size
side = max(cw, ch)
square_im = Image.new("RGBA", (side, side), (0, 0, 0, 255))
square_im.paste(im, ((side - cw) // 2, (side - ch) // 2))

for folder, px in sizes.items():
    out_dir = os.path.join(res_dir, folder)
    os.makedirs(out_dir, exist_ok=True)
    for old_bg in glob.glob(os.path.join(out_dir, "ic_launcher_background.*")):
        os.remove(old_bg)
    resized = square_im.resize((px, px), Image.Resampling.LANCZOS).convert("RGB")
    resized.save(os.path.join(out_dir, "ic_launcher.png"), format="PNG")
    resized.save(os.path.join(out_dir, "ic_launcher_round.png"), format="PNG")
    resized.save(os.path.join(out_dir, "ic_launcher_foreground.png"), format="PNG")

print(f"OK: full-bleed icon generated without white border from {img_path}")
