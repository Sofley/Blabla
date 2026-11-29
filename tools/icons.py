"""Generates launcher icons and splash images for the Android project."""
import math, pathlib
from PIL import Image, ImageDraw

RES = pathlib.Path(__file__).resolve().parent.parent / "android/app/src/main/res"
BG = (17, 19, 31)
ACC = (129, 140, 248)
INK = (238, 240, 255)

def glyph(size, scale=1.0):
    """6-spoke star with language nodes, drawn on transparent canvas."""
    S = size * 4
    im = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    c = S / 2
    r = S * 0.30 * scale
    w = max(2, int(S * 0.022 * scale))
    for i in range(6):
        a = math.pi / 2 + i * math.pi / 3
        x, y = c + r * math.cos(a), c - r * math.sin(a)
        d.line([(c, c), (x, y)], fill=ACC, width=w)
    for i in range(6):
        a = math.pi / 2 + i * math.pi / 3
        x, y = c + r * math.cos(a), c - r * math.sin(a)
        n = S * 0.07 * scale
        d.ellipse([x - n, y - n, x + n, y + n], fill=INK if i % 2 == 0 else ACC)
    n = S * 0.055 * scale
    d.ellipse([c - n, c - n, c + n, c + n], fill=INK)
    return im.resize((size, size), Image.LANCZOS)

def square(size, round_=False):
    im = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    m = Image.new("L", (size, size), 0)
    md = ImageDraw.Draw(m)
    if round_:
        md.ellipse([0, 0, size - 1, size - 1], fill=255)
    else:
        md.rounded_rectangle([0, 0, size - 1, size - 1], radius=int(size * 0.2), fill=255)
    bg = Image.new("RGBA", (size, size), BG + (255,))
    im.paste(bg, (0, 0), m)
    im.alpha_composite(glyph(size, 1.0))
    return im

DENS = {"mdpi": 1, "hdpi": 1.5, "xhdpi": 2, "xxhdpi": 3, "xxxhdpi": 4}
for name, k in DENS.items():
    d = RES / f"mipmap-{name}"
    square(int(48 * k)).save(d / "ic_launcher.png")
    square(int(48 * k), True).save(d / "ic_launcher_round.png")
    # adaptive foreground: 108dp canvas, content inside 66dp safe zone
    fg = glyph(int(108 * k), 0.62)
    fg.save(d / "ic_launcher_foreground.png")

(RES / "values/ic_launcher_background.xml").write_text(
    '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#11131F</color>\n</resources>\n')

for p in RES.glob("drawable*/splash.png"):
    w, h = Image.open(p).size
    im = Image.new("RGBA", (w, h), BG + (255,))
    g = glyph(int(min(w, h) * 0.45))
    im.alpha_composite(g, ((w - g.width) // 2, (h - g.height) // 2))
    im.convert("RGB").save(p)

square(512).save(pathlib.Path(__file__).resolve().parent.parent / "www/icon.png")
print("icons ok")
