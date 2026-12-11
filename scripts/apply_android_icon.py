import os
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

base = Image.open(img_path).convert("RGBA")

for folder, px in sizes.items():
    out_dir = os.path.join(res_dir, folder)
    os.makedirs(out_dir, exist_ok=True)
    resized = base.resize((px, px), Image.Resampling.LANCZOS)
    resized.save(os.path.join(out_dir, "ic_launcher.png"), format="PNG")
    resized.save(os.path.join(out_dir, "ic_launcher_round.png"), format="PNG")
    resized.save(os.path.join(out_dir, "ic_launcher_foreground.png"), format="PNG")

print(f"OK: generated icons from {img_path} into {res_dir}")
