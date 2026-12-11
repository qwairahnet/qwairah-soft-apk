import glob
import os
import shutil
import sys
from PIL import Image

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

# إذا كانت الصورة تحتوي على قناة ألفا، نقصّ حول المحتوى غير الشفاف ليظهر الشعار كاملاً وكبيراً
alpha = im.split()[3]
bbox = alpha.getbbox()
if bbox and bbox != (0, 0, im.width, im.height):
    im = im.crop(bbox)

# جعلها مربعة مع تمديد الحواف الطرفية إذا لزم لتجنب أي فراغ يظهر أبيض
w, h = im.size
side = max(w, h)
square = Image.new("RGBA", (side, side), (0, 0, 0, 0))
offset_x = (side - w) // 2
offset_y = (side - h) // 2
square.paste(im, (offset_x, offset_y), im)

for folder, px in sizes.items():
    out_dir = os.path.join(res_dir, folder)
    os.makedirs(out_dir, exist_ok=True)
    for old_bg in glob.glob(os.path.join(out_dir, "ic_launcher_background.*")):
        os.remove(old_bg)
    resized = square.resize((px, px), Image.Resampling.LANCZOS)
    resized.save(os.path.join(out_dir, "ic_launcher.png"), format="PNG")
    resized.save(os.path.join(out_dir, "ic_launcher_round.png"), format="PNG")
    resized.save(os.path.join(out_dir, "ic_launcher_foreground.png"), format="PNG")

print(f"OK: full-bleed launcher icon generated from {img_path}")
