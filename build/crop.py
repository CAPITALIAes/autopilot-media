# Recorta los renders a su silueta y los centra en un lienzo cuadrado (usa los .box que deja render.py o calcula el alfa)
import sys, glob, os
from PIL import Image
for f in sorted(glob.glob(os.path.join(os.path.dirname(__file__), "..", "site", "assets", "r", "*.webp"))):
    im = Image.open(f).convert("RGBA"); bb = im.getchannel("A").point(lambda a: 255 if a > 110 else 0).getbbox()
    if not bb: continue
    w0, h0 = bb[2] - bb[0], bb[3] - bb[1]; m = int(max(w0, h0) * .1)
    bb = (max(0, bb[0] - m), max(0, bb[1] - m), min(im.width, bb[2] + m), min(im.height, bb[3] + m))
    w, h = bb[2] - bb[0], bb[3] - bb[1]; side = int(max(w, h) * 1.02)
    out = Image.new("RGBA", (side, side), (0, 0, 0, 0)); out.paste(im.crop(bb), ((side - w) // 2, int((side - h) * .55)))
    out = out.resize((900, 900), Image.LANCZOS); out.save(f, "WEBP", quality=86, method=6)
    print(os.path.basename(f), bb)
