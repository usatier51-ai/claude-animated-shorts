"""Upscale the Blender frames to 1440x2560 and draw captions (one word at a time, HOT words yellow), pills and titles
(timing.py). Writes raw RGB frames to stdout for ffmpeg:  python3 overlay.py | ffmpeg -f rawvideo -s 1440x2560 ...
`python3 overlay.py --png F OUT` writes one frame as a PNG for checking."""
import os
import sys
from functools import lru_cache

from PIL import Image, ImageDraw, ImageFilter, ImageFont

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import timing  # noqa: E402
from timing import seg  # noqa: E402

W, H = 1440, 2560
FR = os.environ.get("FRAMES", os.path.join(timing.PROJ, "out", "frames"))
FONT = "/usr/share/fonts/opentype/inter/InterDisplay-Black.otf"
YEL, INK = (255, 216, 74), (10, 10, 10)


@lru_cache(maxsize=64)
def font(px):
    return ImageFont.truetype(FONT, px)


@lru_cache(maxsize=256)
def word_layer(word, hot):
    """the caption word with a thick ink stroke and a drop shadow, as an RGBA image"""
    px = round(W * 0.122)
    f = font(px)
    while f.getlength(word) > W * 0.86 and px > 60:
        px -= 6; f = font(px)
    sw = round(px * 0.1)
    bb = f.getbbox(word, stroke_width=sw)
    w, h = bb[2] - bb[0] + 2 * sw, bb[3] - bb[1] + 2 * sw + round(px * 0.08)
    im = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    sh = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    ImageDraw.Draw(sh).text((sw - bb[0], sw - bb[1] + round(px * 0.06)), word, font=f, fill=(0, 0, 0, 140), stroke_width=sw, stroke_fill=(0, 0, 0, 140))
    im.alpha_composite(sh)
    ImageDraw.Draw(im).text((sw - bb[0], sw - bb[1]), word, font=f, fill=YEL if hot else (255, 255, 255), stroke_width=sw, stroke_fill=INK)
    return im


@lru_cache(maxsize=128)
def hud_layer(text, style, size):
    px = round(W * size)
    f = font(px)
    lines = text.split("\n")
    lh = round(px * 1.04)
    tw = max(f.getlength(ln) for ln in lines)
    while tw > W * (0.8 if style == "pill" else 0.88) and px > 40:
        px -= 3; f = font(px); lh = round(px * 1.04); tw = max(f.getlength(ln) for ln in lines)
    if style == "pill":
        pad_x, pad_y, bw = round(px * 0.5), round(px * 0.16), max(4, round(px * 0.08))
        w, h = round(tw + 2 * pad_x), round(lh * len(lines) + 2 * pad_y)
        im = Image.new("RGBA", (w + 4, h + round(px * 0.1) + 4), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)
        r = round(px * 0.6)
        d.rounded_rectangle([2, 2 + round(px * 0.08), w + 1, h + 1 + round(px * 0.08)], r, fill=(0, 0, 0, 115))
        d.rounded_rectangle([2, 2, w + 1, h + 1], r, fill=YEL, outline=INK, width=bw)
        for k, ln in enumerate(lines):
            d.text((2 + w / 2, 2 + pad_y + lh * k + lh / 2), ln, font=f, fill=INK, anchor="mm")
        return im
    sw = round(px * 0.09)
    w, h = round(tw + 4 * sw), round(lh * len(lines) + 4 * sw)
    im = Image.new("RGBA", (w, h + round(px * 0.06)), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    for k, ln in enumerate(lines):
        d.text((w / 2, 2 * sw + lh * k + lh / 2 + round(px * 0.06)), ln, font=f, fill=(0, 0, 0, 140), anchor="mm", stroke_width=sw, stroke_fill=(0, 0, 0, 140))
    for k, ln in enumerate(lines):
        d.text((w / 2, 2 * sw + lh * k + lh / 2), ln, font=f, fill=(255, 255, 255), anchor="mm", stroke_width=sw, stroke_fill=INK)
    return im


def paste_scaled(base, layer, cx, top, scale, anchor_y=0.0):
    if scale <= 0.02:
        return
    if abs(scale - 1) > 0.005:
        layer = layer.resize((max(1, round(layer.width * scale)), max(1, round(layer.height * scale))), Image.BICUBIC)
    base.alpha_composite(layer, (round(cx - layer.width / 2), round(top - layer.height * anchor_y)))


def frame(f):
    t = f / timing.FPS
    # frames are rendered "on twos": a missing frame holds the last rendered one
    p = next((q for q in (os.path.join(FR, f"f{g:05d}.png") for g in range(f, max(-1, f - 3), -1)) if os.path.exists(q)), None)
    src = Image.open(p).convert("RGB") if p else Image.new("RGB", (576, 1024), (40, 40, 40))
    im = src.resize((W, H), Image.LANCZOS).filter(ImageFilter.UnsharpMask(radius=2, percent=40, threshold=2)).convert("RGBA")
    for h in timing.hud_at(t):
        lay = hud_layer(h["text"], h["style"], h["size"])
        paste_scaled(im, lay, W / 2, H * h["top"] + lay.height / 2, h["scale"], anchor_y=0.5)
    c = timing.caption_at(t)
    if c:
        lay = word_layer(c["word"].upper(), c["hot"])
        paste_scaled(im, lay, W / 2, H * 0.64 + lay.height * 0.6, c["scale"], anchor_y=0.6)
    out = im.convert("RGB")
    # fade in from black over the first 4 frames, fade to black over the last 0.5 s
    k = min(1.0, f / 4.0) * (1 - seg(t, timing.DUR - 0.5, timing.DUR))
    if k < 1:
        out = Image.blend(Image.new("RGB", (W, H)), out, k)
    return out


if __name__ == "__main__":
    if len(sys.argv) > 2 and sys.argv[1] == "--png":
        frame(int(sys.argv[2])).save(sys.argv[3])
        sys.exit()
    o = sys.stdout.buffer
    for f in range(timing.NF):
        o.write(frame(f).tobytes())
