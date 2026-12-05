# Relieves de las monedas (mapas de altura 16 bits) y mapas de normales para la web.
# Diseño propio, sin símbolos de ninguna moneda real. Uso: python3 build/coinmaps.py
import math, os
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "tex"); os.makedirs(OUT, exist_ok=True)
WEB = os.path.join(HERE, "..", "site", "assets", "tex"); os.makedirs(WEB, exist_ok=True)
F = "/usr/share/fonts/opentype/inter/"
N = 2048; C = N / 2; R = N / 2  # la cara de la moneda ocupa todo el cuadro (r=1 en el borde)

def font(name, size): return ImageFont.truetype(F + name, size)

def layer():
    return Image.new("L", (N, N), 0)

def ring_text(img, text, r, size, fnt="Inter-SemiBold.otf", start=-90, spread=None, h=255):
    """texto curvado alrededor del centro, legible desde fuera"""
    f = font(fnt, size)
    widths = [f.getlength(ch) for ch in text]; tot = sum(widths) + size * .12 * len(text)
    nat = tot / (r * R) * 180 / math.pi; ang = min(spread, nat * 1.18) if spread else nat; sc = ang / nat
    a = start - ang / 2
    for ch, w in zip(text, widths):
        step = (w + size * .12) / (r * R) * 180 / math.pi * sc
        mid = a + step / 2
        tile = Image.new("L", (size * 2, size * 2), 0); d = ImageDraw.Draw(tile)
        d.text((size, size), ch, font=f, fill=h, anchor="mm")
        tile = tile.rotate(-(mid + 90), resample=Image.BICUBIC)
        x = C + math.cos(math.radians(mid)) * r * R; y = C + math.sin(math.radians(mid)) * r * R
        img.paste(Image.new("L", tile.size, h), (int(x - size), int(y - size)), tile)
        a += step

def beads(img, r, n, rad, h=255):
    d = ImageDraw.Draw(img)
    for k in range(n):
        a = k / n * math.tau; x = C + math.cos(a) * r * R; y = C + math.sin(a) * r * R
        d.ellipse((x - rad, y - rad, x + rad, y + rad), fill=h)

def soft(img, r):
    """relieve redondeado: varios desenfoques sumados simulan un bisel suave"""
    a = np.asarray(img, np.float32) / 255
    out = np.zeros_like(a)
    for k, w in ((r * .35, .45), (r, .35), (r * 2.2, .2)):
        out += np.asarray(img.filter(ImageFilter.GaussianBlur(k)), np.float32) / 255 * w
    return np.clip(np.maximum(out, a * .0), 0, 1)

yy, xx = np.mgrid[0:N, 0:N]; rr = np.hypot(xx - C + .5, yy - C + .5) / R; th = np.arctan2(yy - C, xx - C)

def coin(name, numeral, word, ringtxt, bimetal=False, rays=0):
    H = np.zeros((N, N), np.float32)
    # campo: líneas concéntricas muy finas (acabado torneado) + rayos opcionales
    field = .008 * (.5 + .5 * np.sin(rr * 700)) * (rr < .9)
    H += field
    if rays:
        H += .10 * (np.sin(th * rays) > .55) * ((rr > .645) & (rr < .7)) if bimetal else 0
    # orla de perlas y texto curvo
    L = layer(); beads(L, .885, 132, 6.5); H += soft(L, 2.0) * .55
    L = layer(); ring_text(L, ringtxt, .785, 88, start=-90, spread=330); H += soft(L, 1.6) * .75
    if bimetal:  # surco entre corona y núcleo
        H -= .25 * np.exp(-((rr - .62) / .006) ** 2)
    # núcleo: cifra grande y palabra
    L = layer(); d = ImageDraw.Draw(L)
    f = font("InterDisplay-Black.otf", 760 if len(numeral) == 1 else 560)
    d.text((C, C - 70), numeral, font=f, fill=255, anchor="mm")
    d.text((C, C + 430), word, font=font("InterDisplay-Bold.otf", 92), fill=255, anchor="mm")
    num = soft(L, 3.2)
    # cifra con cara plana y bisel: escalonar
    H += np.clip(num * 1.25, 0, 1) * .95
    # gráfico de barras creciente grabado bajo la cifra (motivo propio de CAPITALIA)
    L = layer(); d = ImageDraw.Draw(L)
    for k in range(7):
        bh = 16 + k * k * 2.2; x0 = C - 210 + k * 62
        d.rounded_rectangle((x0, C + 345 - bh, x0 + 40, C + 345), 6, fill=255)
    H += soft(L, 2.2) * .35 * (1 - np.clip(num * 3, 0, 1))
    H *= (rr < .93)
    H = np.clip(H, 0, 1)
    Image.fromarray((H * 65535).astype(np.uint16)).save(os.path.join(OUT, name + "_h.png"))
    # normal map para la web (1024)
    h = np.asarray(Image.fromarray((H * 255).astype(np.uint8)).resize((1024, 1024), Image.LANCZOS), np.float32) / 255
    gy, gx = np.gradient(h); k = 9.0
    n = np.dstack([-gx * k, gy * k, np.ones_like(h)]); n /= np.linalg.norm(n, axis=2, keepdims=True)
    Image.fromarray(((n * .5 + .5) * 255).astype(np.uint8)).save(os.path.join(WEB, name + "_n.webp"), quality=92)
    # rugosidad para la web: campo pulido, relieve mate
    rgh = np.clip(.16 + h * .35, 0, 1)
    Image.fromarray((rgh * 255).astype(np.uint8)).save(os.path.join(WEB, name + "_r.webp"), quality=90)
    print(name, "ok")

coin("bi", "2", "AHORRO", "CAPITALIA · EDUCACIÓN FINANCIERA ·", bimetal=True, rays=72)
coin("gold", "50", "INTERÉS", "CAPITALIA · CRITERIO · TIEMPO · CONSTANCIA ·")
coin("cu", "5", "CÉNTIMOS", "CAPITALIA · PASO A PASO · SIN PRISA · SIN PAUSA ·")
