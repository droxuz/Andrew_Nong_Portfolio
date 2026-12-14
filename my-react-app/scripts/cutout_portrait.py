"""Cut the headshot out of its background and write a web-sized WebP to src/Elements/web.

Needs rembg (pip install "rembg[cpu]"). The first run downloads the segmentation model.
Run from my-react-app: python scripts/cutout_portrait.py
"""
from pathlib import Path

from PIL import Image, ImageOps
from rembg import new_session, remove

ELEMENTS = Path(__file__).resolve().parent.parent / "src" / "Elements"
SOURCE = ELEMENTS / "headshot.png"
TARGET = ELEMENTS / "web" / "portrait_cutout.webp"
LONG_EDGE = 1400

img = ImageOps.exif_transpose(Image.open(SOURCE)).convert("RGB")
cut = remove(img, session=new_session("birefnet-portrait"))
cut = cut.crop(cut.getbbox())
cut.thumbnail((LONG_EDGE, LONG_EDGE))
cut.save(TARGET, quality=86, method=6)
print(f"{TARGET.name}: {cut.size[0]}x{cut.size[1]}, {TARGET.stat().st_size // 1024} KB")
