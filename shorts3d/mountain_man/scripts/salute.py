"""Make the saluting Dr.: take the cut-out (src/assets/dr.png), remove his raised pointing hand above the shirt cuff,
and paint a raised coat sleeve and a flat hand touching his brow in the same cartoon style (thick dark outline,
two-tone skin). Writes src/assets/dr_salute.png (same size, so it swaps in for the card texture)."""
import os
import numpy as np
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
P = os.path.join(HERE, "..", "src", "assets")
im = Image.open(os.path.join(P, "dr.png")).convert("RGBA")
a = np.asarray(im).astype(int).copy()
H, W, _ = a.shape
r, g, b, al = a[..., 0], a[..., 1], a[..., 2], a[..., 3]
yy, xx = np.mgrid[0:H, 0:W]
mx, mn = np.maximum(np.maximum(r, g), b), np.minimum(np.minimum(r, g), b)
hairish = (mn > 140) & (mx - mn < 45)
box = ((xx >= 25) & (yy >= 285) & (yy <= 603) & (((yy < 470) & (xx <= 200)) | ((yy >= 470) & (xx <= 214))))
a[box & ~hairish, 3] = 0
a[(xx < 185) & (yy >= 305) & (yy <= 603), 3] = 0
base = Image.fromarray(a.astype(np.uint8), "RGBA")

S = 4  # supersample
L = Image.new("RGBA", (W * S, H * S), (0, 0, 0, 0))
d = ImageDraw.Draw(L)
INK, OW = (28, 18, 30, 255), 7 * S
def pts(p): return [(x * S, y * S) for x, y in p]
def poly(p, fill, ow=OW):
    d.polygon(pts(p), fill=fill)
    if ow: d.line(pts(p + [p[0]]), fill=INK, width=ow, joint="curve")

def along(p0, p1, u, off):
    p0, p1 = np.array(p0, float), np.array(p1, float)
    t = p1 - p0; n = np.array([-t[1], t[0]]) / np.linalg.norm(t)
    q = p0 + t * u + n * off
    return (q[0], q[1])

# the raised forearm in its coat sleeve: from the cuff (bottom) up to the wrist by his temple
c0, c1 = (86, 716), (206, 318)
sleeve = [along(c0, c1, 0, -58), along(c0, c1, 0, 58), along(c0, c1, 1, 40), along(c0, c1, 1, -40)]
d.polygon(pts(sleeve), fill=(246, 244, 242, 255))
d.line(pts([sleeve[0], sleeve[3], sleeve[2], sleeve[1]]), fill=INK, width=OW, joint="curve")
shade = [along(c0, c1, 0.02, 30), along(c0, c1, 0.02, 54), along(c0, c1, 0.97, 37), along(c0, c1, 0.97, 22)]
d.polygon(pts(shade), fill=(214, 220, 234, 255))
d.line(pts([along(c0, c1, 0.25, -10), along(c0, c1, 0.7, -4)]), fill=(205, 208, 220, 255), width=4 * S)
# the shirt cuff at the wrist
cf = [along(c0, c1, 0.86, -44), along(c0, c1, 0.86, 44), along(c0, c1, 1.0, 38), along(c0, c1, 1.0, -38)]
poly(cf, (202, 218, 241, 255), 6 * S)
# the hand: flat, fingers together, the tips at his brow; palm toward the camera-left, thumb tucked
w0, w1 = along(c0, c1, 1.0, 0), (296, 196)
hand = [along(w0, w1, -0.05, -33), along(w0, w1, -0.05, 31), along(w0, w1, 0.55, 36), along(w0, w1, 0.92, 30), along(w0, w1, 1.03, 14),
        along(w0, w1, 1.03, -10), along(w0, w1, 0.92, -26), along(w0, w1, 0.5, -34)]
poly(hand, (250, 184, 126, 255))
d.polygon(pts([along(w0, w1, 0.0, -30), along(w0, w1, 0.0, -14), along(w0, w1, 0.9, -12), along(w0, w1, 0.9, -24), along(w0, w1, 0.5, -31)]), fill=(226, 138, 86, 255))
for off in (-9, 7, 21):  # the finger lines
    d.line(pts([along(w0, w1, 0.55, off), along(w0, w1, 0.97, off * 0.8)]), fill=INK, width=4 * S)
thumb = [along(w0, w1, 0.12, 28), along(w0, w1, 0.18, 46), along(w0, w1, 0.42, 50), along(w0, w1, 0.5, 34)]
poly(thumb, (250, 184, 126, 255), 6 * S)
d.line(pts([along(w0, w1, 0.04, 20), along(w0, w1, 0.3, 26)]), fill=(226, 138, 86, 255), width=5 * S)

arm = L.resize((W, H), Image.LANCZOS)
out = Image.alpha_composite(base, arm)
out.save(os.path.join(P, "dr_salute.png"))
print("dr_salute.png", out.size)
