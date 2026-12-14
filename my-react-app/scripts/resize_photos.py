"""Write web-sized copies of the photos in src/Elements to src/Elements/web.

Run from my-react-app: python scripts/resize_photos.py
"""
from pathlib import Path

from PIL import Image, ImageOps

SRC = Path(__file__).resolve().parent.parent / "src" / "Elements"
OUT = SRC / "web"
LONG_EDGE = {"gym_photo.jpeg": 2000}
DEFAULT_EDGE = 1400
PHOTOS = [
    "gym_photo.jpeg", "mslm_snowboarding.jpeg", "porsche_rennsport.jpeg", "good_eats.jpg",
    "chairlift.jpg", "rc_car.jpeg", "WaterWizard.jpg", "anime_ner_pipeline.png",
]

OUT.mkdir(exist_ok=True)
for name in PHOTOS:
    img = ImageOps.exif_transpose(Image.open(SRC / name))
    img.thumbnail((LONG_EDGE.get(name, DEFAULT_EDGE),) * 2)
    target = OUT / (Path(name).stem + (".png" if name.endswith(".png") else ".jpg"))
    if target.suffix == ".png":
        img.save(target, optimize=True)
    else:
        img.convert("RGB").save(target, quality=82, optimize=True, progressive=True)
    print(f"{target.name}: {img.size[0]}x{img.size[1]}, {target.stat().st_size // 1024} KB")
