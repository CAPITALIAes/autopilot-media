# Textura de billete ficticio (no imita ninguna moneda real). Uso: python3 build/notemaps.py
import math, os
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, "tex"); os.makedirs(OUT, exist_ok=True)
F = "/usr/share/fonts/opentype/inter/"
W, H = 2400, 1200

def guilloche(d, cx, cy, R, r, p, col, n=2200, w=2, turns=1, scale=1.0):
    pts = []
    for i in range(n + 1):
        t = i / n * math.tau * turns
        x = (R - r) * math.cos(t) + p * math.cos((R - r) / r * t)
        y = (R - r) * math.sin(t) - p * math.sin((R - r) / r * t)
        pts.append((cx + x * scale, cy + y * scale))
    d.line(pts, fill=col, width=w)

def note(name, value, word, c1, c2, c3):
    im = Image.new("RGB", (W, H), c1); d = ImageDraw.Draw(im, "RGBA")
    # degradado de fondo
    g = np.linspace(0, 1, W)[None, :, None]
    a = np.asarray(im, np.float32) * (1 - g * .25) + np.array(c2, np.float32) * g * .25
    im = Image.fromarray(a.astype(np.uint8)); d = ImageDraw.Draw(im, "RGBA")
    # tramas onduladas de fondo
    for k in range(0, H, 9):
        pts = [(x, k + 6 * math.sin(x / 70 + k / 40)) for x in range(0, W + 20, 20)]
        d.line(pts, fill=(*c3, 38), width=1)
    # rosetones
    for (cx, cy, s) in ((520, 620, .82), (1960, 330, .45)):
        for k, (R, r, p) in enumerate(((300, 37, 210), (300, 53, 150), (300, 71, 260))):
            guilloche(d, cx, cy, R, r, p, (*c3, 120 - k * 20), n=4000, w=2, turns=r // math.gcd(R, r) if math.gcd(R, r) else 1, scale=s)
    # marco
    d.rounded_rectangle((40, 40, W - 40, H - 40), 40, outline=(*c3, 200), width=6)
    d.rounded_rectangle((70, 70, W - 70, H - 70), 30, outline=(*c3, 110), width=2)
    # microtexto
    f = ImageFont.truetype(F + "Inter-Medium.otf", 18)
    for y in (90, H - 108):
        d.text((110, y), ("CAPITALIA · EDUCACIÓN FINANCIERA · " * 12)[:150], font=f, fill=(*c3, 170))
    # gráfico de barras en lugar de retrato
    for k in range(8):
        bh = 60 + k * k * 9; x0 = 1050 + k * 70
        d.rounded_rectangle((x0, 930 - bh, x0 + 50, 930), 8, fill=(*c3, 70), outline=(*c3, 160), width=2)
    # cifras
    big = ImageFont.truetype(F + "InterDisplay-Black.otf", 420)
    d.text((W - 150, H - 120), value, font=big, fill=(*c3, 235), anchor="rd")
    d.text((140, 130), value, font=ImageFont.truetype(F + "InterDisplay-Black.otf", 170), fill=(*c3, 230), anchor="la")
    d.text((140, H - 150), word, font=ImageFont.truetype(F + "InterDisplay-Bold.otf", 70), fill=(*c3, 220), anchor="ld")
    d.text((1060, 150), "CAPITALIA", font=ImageFont.truetype(F + "InterDisplay-Bold.otf", 64), fill=(*c3, 230), anchor="la")
    d.text((1060, 230), "BILLETE DIDÁCTICO · SIN VALOR", font=ImageFont.truetype(F + "Inter-SemiBold.otf", 30), fill=(*c3, 190), anchor="la")
    # banda holográfica
    d.rectangle((880, 40, 960, H - 40), fill=(220, 225, 235, 150))
    im = im.filter(ImageFilter.GaussianBlur(.6))
    im.save(os.path.join(OUT, name + ".png")); print(name)

note("note50", "50", "CINCUENTA", (226, 216, 196), (205, 214, 240), (40, 58, 150))
note("note20", "20", "VEINTE", (231, 210, 200), (240, 215, 200), (150, 50, 40))
