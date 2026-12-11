"""Painted textures for signs and props (PIL): the sideshow banner, the truck sign, a generic picture-magazine cover,
the insurance certificate, the festival banner, the kitchen-scale dial, gingham oilcloth, wallpaper.
    python3 scripts/tex.py   -> out/tex/*.png"""
import math
import os
from PIL import Image, ImageDraw, ImageFont, ImageFilter

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "out", "tex")
os.makedirs(OUT, exist_ok=True)
BLK = "/usr/share/fonts/opentype/inter/InterDisplay-Black.otf"
SER = "/usr/share/fonts/truetype/liberation/LiberationSerif-Bold.ttf"
F = lambda p, s: ImageFont.truetype(p, s)  # noqa: E731


def ctext(d, xy, s, font, fill, stroke=0, sfill="#111"):
    d.text(xy, s, font=font, fill=fill, anchor="mm", stroke_width=stroke, stroke_fill=sfill)


def rooster(d, cx, cy, s, col="#f6f0e2", ink="#1a1410", head=False):
    """a flat cartoon headless rooster for the painted signs"""
    w = max(2, int(s * 0.03))
    d.ellipse([cx - s * 0.45, cy - s * 0.25, cx + s * 0.4, cy + s * 0.3], fill=col, outline=ink, width=w)
    for k in range(5):
        a = math.radians(200 + k * 14)
        d.ellipse([cx - s * 0.5 + math.cos(a) * s * 0.1 - s * 0.08, cy - s * 0.55 + k * s * 0.05, cx - s * 0.32, cy - s * 0.1 + k * s * 0.04],
                  fill="#d89a52" if k % 2 else col, outline=ink, width=w)
    d.polygon([(cx + s * 0.18, cy - s * 0.15), (cx + s * 0.32, cy - s * 0.55), (cx + s * 0.45, cy - s * 0.52), (cx + s * 0.38, cy - s * 0.05)],
              fill=col, outline=ink)
    d.line([(cx + s * 0.18, cy - s * 0.15), (cx + s * 0.32, cy - s * 0.55), (cx + s * 0.45, cy - s * 0.52), (cx + s * 0.38, cy - s * 0.05)], fill=ink, width=w)
    d.ellipse([cx + s * 0.29, cy - s * 0.6, cx + s * 0.48, cy - s * 0.5], fill=col, outline=ink, width=w)
    for dx in (-0.08, 0.1):
        d.line([(cx + s * dx, cy + s * 0.28), (cx + s * dx, cy + s * 0.55)], fill="#e8a82a", width=w * 2)
        d.line([(cx + s * dx - s * 0.08, cy + s * 0.56), (cx + s * dx + s * 0.1, cy + s * 0.56)], fill="#e8a82a", width=w * 2)
    d.ellipse([cx - s * 0.1, cy - s * 0.12, cx + s * 0.25, cy + s * 0.12], outline=ink, width=w)


def banner():
    W, H = 1600, 1000
    im = Image.new("RGB", (W, H), "#f2e2b8"); d = ImageDraw.Draw(im)
    d.rectangle([0, 0, W - 1, H - 1], outline="#7a1e18", width=36)
    d.rectangle([40, 40, W - 41, H - 41], outline="#e0b040", width=10)
    for k in range(14):
        a = k / 14 * 2 * math.pi
        d.polygon([(W / 2, 560), (W / 2 + 900 * math.cos(a), 560 + 900 * math.sin(a)), (W / 2 + 900 * math.cos(a + 0.22), 560 + 900 * math.sin(a + 0.22))], fill="#f6d27a")
    d.rectangle([0, 0, W, 300], fill="#f2e2b8"); d.rectangle([0, 0, W - 1, H - 1], outline="#7a1e18", width=36)
    ctext(d, (W / 2, 130), "SEE  MIRACLE  MIKE", F(BLK, 150), "#b0241c", 8, "#2a1408")
    ctext(d, (W / 2, 250), "THE HEADLESS CHICKEN", F(BLK, 92), "#1e3a6a", 6, "#f2e2b8")
    rooster(d, W / 2 - 40, 610, 520)
    d.ellipse([1180, 620, 1500, 940], fill="#b0241c", outline="#2a1408", width=12)
    ctext(d, (1340, 780), "25¢", F(BLK, 150), "#ffe9a0", 6, "#2a1408")
    ctext(d, (300, 860), "ALIVE!", F(BLK, 110), "#b0241c", 6, "#f2e2b8")
    im.save(os.path.join(OUT, "banner.png"))


def trucksign():
    W, H = 1400, 360
    im = Image.new("RGB", (W, H), "#f6efd8"); d = ImageDraw.Draw(im)
    d.rectangle([0, 0, W - 1, H - 1], outline="#b0241c", width=26)
    ctext(d, (W / 2 + 90, 130), "MIRACLE MIKE", F(BLK, 150), "#b0241c", 6, "#2a1408")
    ctext(d, (W / 2 + 90, 270), "THE HEADLESS WONDER CHICKEN", F(BLK, 64), "#1e3a6a")
    rooster(d, 170, 190, 230)
    im.save(os.path.join(OUT, "trucksign.png"))


def magazine():
    W, H = 900, 1200
    im = Image.new("RGB", (W, H), "#e9e4d6"); d = ImageDraw.Draw(im)
    # a black-and-white "photo" of Mike filling the cover
    ph = Image.new("RGB", (W, H), "#9a9a92"); pd = ImageDraw.Draw(ph)
    pd.rectangle([0, 760, W, H], fill="#6a6a64")
    for y in range(0, H, 6):
        pd.line([(0, y), (W, y)], fill=(150 + (y * 7) % 20,) * 3)
    rooster(pd, W / 2, 640, 640, col="#f4f4ee", ink="#222")
    ph = ph.filter(ImageFilter.GaussianBlur(1.2)).convert("L").convert("RGB")
    im.paste(ph, (0, 0))
    d.rectangle([0, 0, W, 200], fill="#e9e4d6")
    ctext(d, (W / 2, 95), "PICTURE WEEKLY", F(SER, 92), "#1a1a1a")
    d.line([(60, 170), (W - 60, 170)], fill="#1a1a1a", width=6)
    d.rectangle([0, H - 160, W, H], fill="#e9e4d6")
    ctext(d, (W / 2, H - 82), "THE CHICKEN THAT LIVES WITHOUT A HEAD", F(SER, 36), "#1a1a1a")
    ctext(d, (W - 140, 240), "15¢", F(SER, 48), "#1a1a1a")
    im.save(os.path.join(OUT, "magazine.png"))


def certificate():
    W, H = 1100, 1400
    im = Image.new("RGB", (W, H), "#f4ecd6"); d = ImageDraw.Draw(im)
    d.rectangle([30, 30, W - 31, H - 31], outline="#3a5a4a", width=14)
    d.rectangle([60, 60, W - 61, H - 61], outline="#8aa08a", width=4)
    ctext(d, (W / 2, 190), "CERTIFICATE", F(SER, 110), "#24382c")
    ctext(d, (W / 2, 300), "OF INSURANCE", F(SER, 70), "#24382c")
    ctext(d, (W / 2, 440), "INSURED:", F(SER, 52), "#3a3a3a")
    ctext(d, (W / 2, 530), "\"MIRACLE MIKE\"", F(SER, 84), "#1a1a1a")
    ctext(d, (W / 2, 620), "one (1) rooster, headless", F(SER, 46), "#3a3a3a")
    ctext(d, (W / 2, 760), "SUM INSURED", F(SER, 52), "#3a3a3a")
    ctext(d, (W / 2, 880), "$10,000.00", F(SER, 130), "#1a1a1a")
    for y in (1040, 1110, 1180):
        d.line([(160, y), (W - 160, y)], fill="#9a9a8a", width=3)
    im.save(os.path.join(OUT, "certificate.png"))


def stamp():
    W, H = 600, 300
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.rounded_rectangle([10, 10, W - 10, H - 10], 30, outline=(200, 30, 26, 255), width=22)
    ctext(d, (W / 2, H / 2), "$10,000", F(BLK, 150), (200, 30, 26, 255))
    im = im.rotate(0)
    im.save(os.path.join(OUT, "stamp.png"))


def festbanner():
    W, H = 2000, 520
    im = Image.new("RGB", (W, H), "#f6d23a"); d = ImageDraw.Draw(im)
    d.rectangle([0, 0, W - 1, H - 1], outline="#b0241c", width=30)
    ctext(d, (W / 2 + 190, 180), "MIKE THE HEADLESS CHICKEN", F(BLK, 104), "#b0241c", 6, "#2a1408")
    ctext(d, (W / 2 + 190, 360), "FESTIVAL  ·  FRUITA, COLORADO", F(BLK, 84), "#1e3a6a")
    rooster(d, 230, 270, 330)
    im.save(os.path.join(OUT, "festbanner.png"))


def dial():
    S = 800
    im = Image.new("RGB", (S, S), "#f6f2e6"); d = ImageDraw.Draw(im)
    d.ellipse([10, 10, S - 10, S - 10], outline="#2a2a2a", width=20)
    for k in range(0, 101):
        a = math.radians(-225 + k * 2.7)
        r0 = 330 if k % 10 else 290
        d.line([(S / 2 + math.cos(a) * r0, S / 2 + math.sin(a) * r0), (S / 2 + math.cos(a) * 360, S / 2 + math.sin(a) * 360)], fill="#2a2a2a",
               width=8 if k % 10 == 0 else 3)
        if k % 10 == 0:
            ctext(d, (S / 2 + math.cos(a) * 240, S / 2 + math.sin(a) * 240), str(k // 10), F(BLK, 56), "#2a2a2a")
    ctext(d, (S / 2, S / 2 + 170), "POUNDS", F(BLK, 48), "#b0241c")
    im.save(os.path.join(OUT, "dial.png"))


def gingham():
    S = 512
    im = Image.new("RGB", (S, S), "#fbf6ea"); d = ImageDraw.Draw(im)
    for k in range(0, S, 64):
        d.rectangle([k, 0, k + 31, S], fill="#e8a0a0")
        d.rectangle([0, k, S, k + 31], fill="#e8a0a0")
    for i in range(0, S, 64):
        for j in range(0, S, 64):
            d.rectangle([i, j, i + 31, j + 31], fill="#d04a4a")
    im.save(os.path.join(OUT, "gingham.png"))


def wallpaper():
    S = 512
    im = Image.new("RGB", (S, S), "#e9dcb4"); d = ImageDraw.Draw(im)
    for x in range(0, S, 64):
        d.rectangle([x + 28, 0, x + 34, S], fill="#d9c894")
    for i in range(0, S, 64):
        for j in range(0, S, 128):
            y = j + (64 if (i // 64) % 2 else 0)
            d.ellipse([i + 8, y + 40, i + 22, y + 54], fill="#c0604a")
            d.ellipse([i + 16, y + 52, i + 24, y + 64], fill="#6a8a5a")
    im.save(os.path.join(OUT, "wallpaper.png"))


def checker():
    S = 512
    im = Image.new("RGB", (S, S), "#ece6d4"); d = ImageDraw.Draw(im)
    for i in range(0, S, 128):
        for j in range(0, S, 128):
            if (i + j) // 128 % 2 == 0:
                d.rectangle([i, j, i + 127, j + 127], fill="#3a4a5a")
    im.save(os.path.join(OUT, "checker.png"))


for fn in (banner, trucksign, magazine, certificate, stamp, festbanner, dial, gingham, wallpaper, checker):
    fn()
print("textures in", OUT)
