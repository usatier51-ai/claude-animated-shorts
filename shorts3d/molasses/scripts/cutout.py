"""Cut Dr. Did You Know out of the user's picture (public/dr.png, blue background) -> src/assets/dr.png (RGBA,
trimmed) and the light bulb -> src/assets/bulb.png. Background = border-connected saturated blue/purple pixels."""
import os
from collections import deque
import numpy as np
from PIL import Image, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
P = os.path.join(HERE, "..")
im = np.asarray(Image.open(os.path.join(P, "public", "dr.png")).convert("RGB")).astype(int)
H, W, _ = im.shape
r, g, b = im[..., 0], im[..., 1], im[..., 2]
bgish = (b > r + 35) & (b > g + 25) & (b > 70)
bg = np.zeros((H, W), bool)
q = deque()
for x in range(W):
    for y in (0, H - 1):
        if bgish[y, x]: bg[y, x] = True; q.append((y, x))
for y in range(H):
    for x in (0, W - 1):
        if bgish[y, x] and not bg[y, x]: bg[y, x] = True; q.append((y, x))
while q:
    y, x = q.popleft()
    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        yy, xx = y + dy, x + dx
        if 0 <= yy < H and 0 <= xx < W and not bg[yy, xx] and bgish[yy, xx]:
            bg[yy, xx] = True; q.append((yy, xx))
fg = ~bg
# connected components of the foreground
lab = np.zeros((H, W), int); n = 0; sizes = {}
for y0 in range(H):
    for x0 in range(W):
        if fg[y0, x0] and not lab[y0, x0]:
            n += 1; lab[y0, x0] = n; q = deque([(y0, x0)]); c = 0
            while q:
                y, x = q.popleft(); c += 1
                for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    yy, xx = y + dy, x + dx
                    if 0 <= yy < H and 0 <= xx < W and fg[yy, xx] and not lab[yy, xx]:
                        lab[yy, xx] = n; q.append((yy, xx))
            sizes[n] = c
order = sorted(sizes, key=sizes.get, reverse=True)
print("components", [(k, sizes[k]) for k in order[:6]])
src = Image.open(os.path.join(P, "public", "dr.png")).convert("RGB")
os.makedirs(os.path.join(P, "src", "assets"), exist_ok=True)


def save(mask, name):
    a = Image.fromarray((mask * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.8))
    out = src.copy(); out.putalpha(a)
    ys, xs = np.nonzero(mask)
    box = (max(0, xs.min() - 4), max(0, ys.min() - 4), min(W, xs.max() + 5), min(H, ys.max() + 5))
    out.crop(box).save(os.path.join(P, "src", "assets", name)); print(name, box)


save(lab == order[0], "dr.png")
# the bulb: the biggest component in the top-left quarter that is not the Dr.
for k in order[1:]:
    ys, xs = np.nonzero(lab == k)
    if xs.mean() < W * 0.35 and ys.mean() < H * 0.35 and sizes[k] > 2000:
        save(lab == k, "bulb.png"); break

# ---- clean a stray blue fleck in the left hair; blink and wink variants (eyelids painted over the eyes) ----
from PIL import ImageDraw  # noqa: E402
d = Image.open(os.path.join(P, "src", "assets", "dr.png")).convert("RGBA")
A = np.asarray(d).copy()
rr, gg, bb = A[..., 0].astype(int), A[..., 1].astype(int), A[..., 2].astype(int)
Hc, Wc = A.shape[:2]
yy, xx = np.mgrid[0:Hc, 0:Wc]
stray = (bb > rr + 35) & (bb > gg + 25) & (xx < Wc * 0.3) & (yy < Hc * 0.45)
A[stray, 3] = 0
d = Image.fromarray(A); d.save(os.path.join(P, "src", "assets", "dr.png"))
skin = d.getpixel((420, 170))[:3]
EYES = {"L": (348, 267, 31, 44), "R": (468, 285, 36, 42)}


def lids(img, which):
    im2 = img.copy(); dr = ImageDraw.Draw(im2)
    for k in which:
        cx, cy, rx, ry = EYES[k]
        dr.ellipse((cx - rx, cy - ry, cx + rx, cy + ry), fill=skin + (255,))
        # a closed eye: a smiling arc with lashes
        dr.arc((cx - rx * 0.85, cy - ry * 0.55, cx + rx * 0.85, cy + ry * 0.55), 20, 160, fill=(25, 20, 25, 255), width=7)
    return im2


lids(d, "LR").save(os.path.join(P, "src", "assets", "dr_blink.png"))
lids(d, "R").save(os.path.join(P, "src", "assets", "dr_wink.png"))
print("variants saved; skin", skin)
