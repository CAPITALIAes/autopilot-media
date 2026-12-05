# Suaviza la sombra de suelo de los renders: conserva la sombra de contacto junto al objeto
# y la desvanece lejos de él, para que no quede un rectángulo gris al recortar.
import glob, os
import numpy as np
from PIL import Image, ImageFilter
import sys
DIR = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), "..", "site", "assets", "r")
for f in sorted(glob.glob(os.path.join(DIR, "*.webp"))):
    im = Image.open(f).convert("RGBA"); A = np.asarray(im.getchannel("A")).astype(np.float32)
    obj = Image.fromarray(((A >= 200) * 255).astype(np.uint8))
    near = np.asarray(obj.filter(ImageFilter.GaussianBlur(28))).astype(np.float32) / 255
    w = np.clip(near * 3.2, 0, 1); w = w * w * (3 - 2 * w)
    out = np.where(A >= 200, A, A * w)
    im.putalpha(Image.fromarray(out.clip(0, 255).astype(np.uint8)))
    im.save(f, "WEBP", quality=86, method=6); print(os.path.basename(f))
