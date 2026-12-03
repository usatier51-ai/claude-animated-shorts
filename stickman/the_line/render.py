"""Render THE LINE with pycairo.

    python render.py --stills 0.5,5,12 --out stills/   # PNG checks
    python render.py --video out/frames.mp4            # silent video (pipe to ffmpeg)
"""
import argparse
import math
import multiprocessing as mp
import os
import subprocess
import sys

import cairo
import numpy as np

import anim as A
from anim import W, H, FPS

INK = (0.10, 0.10, 0.12)
PAPER = (0.965, 0.953, 0.925)
RED = (0.88, 0.17, 0.15)
RED_DARK = (0.55, 0.07, 0.07)

FONT = "DejaVu Sans"


# ------------------------------------------------------------------ helpers
def hrand(*k):
    """Deterministic pseudo-random in [-1, 1] from integer-ish keys."""
    x = 0.0
    for i, v in enumerate(k):
        x += (v + 1.618 * i) * (12.9898 + 7.233 * i)
    return (math.sin(x) * 43758.5453) % 1.0 * 2 - 1


class Boil:
    """Hand-drawn 'line boil': joints jitter, re-drawn 10 times a second."""

    def __init__(self, t, amp=1.4):
        self.s = math.floor(t * FPS / 3)
        self.amp = amp

    def j(self, p, key):
        a = self.amp
        return (p[0] + a * hrand(self.s, key, 1), p[1] + a * hrand(self.s, key, 2))


def polyline(ctx, pts, frac=1.0):
    """Stroke a polyline, optionally only the first `frac` of its length."""
    if frac <= 0 or len(pts) < 2:
        return
    if frac >= 1:
        ctx.move_to(*pts[0])
        for p in pts[1:]:
            ctx.line_to(*p)
        ctx.stroke()
        return
    lens = [math.dist(a, b) for a, b in zip(pts, pts[1:])]
    total = sum(lens) * frac
    ctx.move_to(*pts[0])
    for (a, b), L in zip(zip(pts, pts[1:]), lens):
        if total >= L:
            ctx.line_to(*b)
            total -= L
        else:
            u = total / L if L else 0
            ctx.line_to(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u)
            break
    ctx.stroke()


def limb(boil, a, b, key, bow=1.0):
    """A slightly bowed hand-drawn segment between two joints."""
    m = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
    dx, dy = b[0] - a[0], b[1] - a[1]
    L = math.hypot(dx, dy) or 1
    off = bow * 1.6 * hrand(boil.s, key, 9)
    m = (m[0] - dy / L * off, m[1] + dx / L * off)
    return [a, boil.j(m, key + 0.5), b]


def make_paper():
    rng = np.random.default_rng(7)
    y, x = np.mgrid[0:H, 0:W].astype(np.float32)
    base = np.array([236, 243, 246], np.float32)  # BGR of PAPER
    img = np.ones((H, W, 3), np.float32) * base
    grain = rng.normal(0, 2.6, (H, W)).astype(np.float32)
    # soft fibres / blotches
    low = rng.normal(0, 1, (H // 60 + 2, W // 60 + 2)).astype(np.float32)
    low = np.kron(low, np.ones((60, 60), np.float32))[:H, :W]
    k = np.ones(61, np.float32) / 61
    low = np.apply_along_axis(lambda r: np.convolve(r, k, "same"), 1, low)
    low = np.apply_along_axis(lambda c: np.convolve(c, k, "same"), 0, low)
    vig = ((x - W / 2) / (W * 0.75)) ** 2 + ((y - H / 2) / (H * 0.75)) ** 2
    shade = grain * 0.8 + low * 1.8 - vig * 18.0
    img += shade[..., None] * np.array([1.0, 0.98, 0.93], np.float32)
    img = np.clip(img, 0, 255).astype(np.uint8)
    bgra = np.dstack([img, np.full((H, W), 255, np.uint8)])
    bgra = np.ascontiguousarray(bgra)
    surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H)
    buf = np.ndarray((H, surf.get_stride() // 4, 4), np.uint8, buffer=surf.get_data())
    buf[:, :W] = bgra
    surf.mark_dirty()
    return surf


# ------------------------------------------------------------------ figure
def ground_y(S, x):
    if S["bridge"] and A.EDGE_L < x < A.EDGE_R:
        return A.bridge_sag(x, S["t"], S.get("load_x"), S["load"])
    return 0.0


def fk(S):
    p, d = S["pose"], S["dir"]
    x = S["x"]
    f_l = A.THIGH * math.cos(p["th_l"]) + A.SHIN * math.cos(p["th_l"] + p["sh_l"])
    f_r = A.THIGH * math.cos(p["th_r"]) + A.SHIN * math.cos(p["th_r"] + p["sh_r"])
    g = ground_y(S, x)
    if S["sit"]:
        hip_y = g - 5 - S["lift"]
    else:
        hip_y = g - max(f_l, f_r) - S["lift"]
    hip = (x, hip_y)
    tilt = p["tilt"]
    up = (d * math.sin(tilt), -math.cos(tilt))
    neck = (hip[0] + up[0] * A.TORSO, hip[1] + up[1] * A.TORSO)
    sh = (hip[0] + up[0] * (A.TORSO - 7), hip[1] + up[1] * (A.TORSO - 7))
    ha = tilt + p["head"]
    head = (neck[0] + d * math.sin(ha) * (A.NECK + A.HEAD_R), neck[1] - math.cos(ha) * (A.NECK + A.HEAD_R))
    J = dict(hip=hip, neck=neck, sh=sh, head=head, ha=ha)

    def chain(root, a1, a2, l1, l2):
        m = (root[0] + d * math.sin(a1) * l1, root[1] + math.cos(a1) * l1)
        e = (m[0] + d * math.sin(a1 + a2) * l2, m[1] + math.cos(a1 + a2) * l2)
        return m, e

    J["elb_l"], J["hand_l"] = chain(sh, p["ua_l"], p["fa_l"], A.UARM, A.FARM)
    J["elb_r"], J["hand_r"] = chain(sh, p["ua_r"], p["fa_r"], A.UARM, A.FARM)
    J["knee_l"], J["foot_l"] = chain(hip, p["th_l"], p["sh_l"], A.THIGH, A.SHIN)
    J["knee_r"], J["foot_r"] = chain(hip, p["th_r"], p["sh_r"], A.THIGH, A.SHIN)
    return J


def draw_man(ctx, S, J, boil):
    d = S["dir"]
    reveal = S["man_draw"]
    ctx.set_source_rgb(*INK)
    ctx.set_line_width(7.5)
    ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    ctx.set_line_join(cairo.LINE_JOIN_ROUND)
    jj = {k: boil.j(v, i * 3.1) if isinstance(v, tuple) else v for i, (k, v) in enumerate(J.items())}
    strokes = [
        limb(boil, jj["hip"], jj["neck"], 1),
        [jj["sh"], jj["elb_l"], jj["hand_l"]],
        [jj["sh"], jj["elb_r"], jj["hand_r"]],
        [jj["hip"], jj["knee_l"], jj["knee_l"], jj["foot_l"]],
        [jj["hip"], jj["knee_r"], jj["knee_r"], jj["foot_r"]],
    ]
    # head first (drawn as a pencil circle), then body strokes in order
    n = len(strokes) + 1
    hp = A.clamp(reveal * n)
    hx, hy = jj["head"]
    r = A.HEAD_R + 0.8 * hrand(boil.s, 77)
    if hp > 0:
        ctx.new_path()
        start = -math.pi / 2 - 0.3
        ctx.arc(hx, hy, r, start, start + 2 * math.pi * hp + (0.18 if hp >= 1 else 0))
        ctx.set_source_rgb(*PAPER)
        if hp >= 1:
            ctx.fill_preserve()
        ctx.set_source_rgb(*INK)
        ctx.stroke()
    for i, pts in enumerate(strokes):
        polyline(ctx, pts, A.clamp(reveal * n - (i + 1)))

    if reveal < 1:
        return
    # face
    look = S["look"]
    ha = J["ha"]
    ca, sa = math.cos(ha), math.sin(ha)

    def face(ox, oy):
        # rotate the face offset with the head so a bowed head looks down
        return (hx + (ox * ca - oy * sa * d), hy + (ox * sa * d + oy * ca))

    fx = look * d * 8.0
    if S["blink"]:
        ctx.set_line_width(3.0)
        for ex in (-6, 6):
            a = face(fx + ex - 3, -4)
            b = face(fx + ex + 3, -4)
            polyline(ctx, [a, b])
    else:
        for ex in (-6, 6):
            ex_, ey_ = face(fx + ex, -4)
            ctx.arc(ex_, ey_, 2.9, 0, 2 * math.pi)
            ctx.fill()
    m = S["mouth"]
    ctx.set_line_width(2.8)
    if m == "smile":
        cx, cy = face(fx, 6)
        ctx.new_path()
        ctx.arc(cx, cy - 4, 7, 0.35, math.pi - 0.35)
        ctx.stroke()
    elif m == "o":
        cx, cy = face(fx, 8)
        ctx.new_path()
        ctx.arc(cx, cy, 3.6, 0, 2 * math.pi)
        ctx.stroke()
    elif m == "flat":
        polyline(ctx, [face(fx - 5, 8), face(fx + 5, 8)])


# ------------------------------------------------------------------ world
def hatch_band(ctx, x0, x1, boil, alpha=0.22, cliff_l=True, cliff_r=True):
    """The 'ground' below a line segment: light diagonal hatching + cliffs."""
    if x1 - x0 < 2:
        return
    ctx.set_line_width(2.2)
    start = math.ceil(x0 / 22) * 22
    for i, x in enumerate(np.arange(start, x1 - 4, 22)):
        k = int(x / 22)
        ln = 22 + 8 * hrand(k, 5)
        top = 7
        bx = x - 10
        if bx < x0:
            continue
        ctx.set_source_rgba(*INK, alpha * (0.8 + 0.2 * hrand(k, 6)))
        polyline(ctx, [boil.j((x, top), k), boil.j((bx, top + ln), k + 0.3)])
    # vertical cliff faces fading into the depths
    for x, on, sgn in ((x0, cliff_l, 1), (x1, cliff_r, -1)):
        if not on:
            continue
        for depth, a in ((0, 0.75), (1, 0.35)):
            g = cairo.LinearGradient(x, 0, x, 420 - depth * 120)
            g.add_color_stop_rgba(0, *INK, a)
            g.add_color_stop_rgba(1, *INK, 0)
            ctx.set_source(g)
            ctx.set_line_width(4.5 - depth * 2)
            xx = x + sgn * depth * 14
            polyline(ctx, [boil.j((xx, 2), 300 + x + depth), boil.j((xx - sgn * 4, 200), 301 + x + depth),
                           (xx + sgn * 3, 420 - depth * 120)])


def ground_line(ctx, x0, x1, boil, width=6.0):
    if x1 <= x0:
        return
    pts = []
    n = max(2, int((x1 - x0) / 60))
    for i in range(n + 1):
        x = x0 + (x1 - x0) * i / n
        p = (x, 0.0)
        if 0 < i < n:
            p = boil.j(p, 500 + int(x / 60))
        pts.append(p)
    ctx.set_source_rgb(*INK)
    ctx.set_line_width(width)
    polyline(ctx, pts)


def rope_curve(ctx, a, b, sag, boil, key, width=5.0):
    """A quadratic sagging rope from a to b."""
    c = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + sag)
    pts = []
    for i in range(17):
        u = i / 16
        x = (1 - u) ** 2 * a[0] + 2 * (1 - u) * u * c[0] + u * u * b[0]
        y = (1 - u) ** 2 * a[1] + 2 * (1 - u) * u * c[1] + u * u * b[1]
        p = (x, y)
        if 0 < i < 16 and i % 4 == 0:
            p = boil.j(p, key + i)
        pts.append(p)
    ctx.set_source_rgb(*INK)
    ctx.set_line_width(width)
    polyline(ctx, pts)


def coil(ctx, cx, cy, amount, boil, hang=False):
    """A pile (or a hanging bundle) of loops of line."""
    if amount <= 0.01:
        return
    n = 1 + int(amount * 7)
    ctx.set_source_rgb(*INK)
    ctx.set_line_width(4.0)
    for i in range(n):
        rx = 14 + 22 * amount + 4 * hrand(i, 1)
        ry = (8 + 10 * amount) if not hang else (16 + 20 * amount)
        ox = 6 * hrand(i, 2) + 2 * hrand(boil.s, i)
        oy = (-ry + 2 * hrand(i, 3)) if not hang else (ry - 4 + 3 * hrand(i, 3))
        ctx.save()
        ctx.translate(cx + ox, cy + oy)
        ctx.rotate(0.25 * hrand(i, 4))
        ctx.scale(rx, ry)
        ctx.new_path()
        ctx.arc(0, 0, 1, 0, 2 * math.pi)
        ctx.restore()
        ctx.stroke()


def balloon(ctx, c, string_end, boil, t):
    bx, by = c
    # string
    ctx.set_source_rgb(*INK)
    ctx.set_line_width(2.4)
    mid = ((bx + string_end[0]) / 2 + 10 * math.sin(t * 3.1), (by + string_end[1]) / 2)
    pts = []
    for i in range(13):
        u = i / 12
        x = (1 - u) ** 2 * (bx) + 2 * (1 - u) * u * mid[0] + u * u * string_end[0]
        y = (1 - u) ** 2 * (by + 58) + 2 * (1 - u) * u * mid[1] + u * u * string_end[1]
        pts.append((x + 3 * math.sin(u * 9 + t * 4) * u * (1 - u) * 4, y))
    polyline(ctx, pts)
    # body
    ctx.save()
    ctx.translate(bx, by)
    ctx.rotate(0.08 * math.sin(t * 2.3))
    ctx.new_path()
    ctx.move_to(0, -56)
    ctx.curve_to(34, -56, 48, -24, 46, 4)
    ctx.curve_to(44, 32, 18, 52, 0, 54)
    ctx.curve_to(-18, 52, -44, 32, -46, 4)
    ctx.curve_to(-48, -24, -34, -56, 0, -56)
    ctx.close_path()
    ctx.set_source_rgb(*RED)
    ctx.fill_preserve()
    ctx.set_source_rgb(*INK)
    ctx.set_line_width(4.0)
    ctx.stroke()
    # knot
    ctx.move_to(-6, 60)
    ctx.line_to(0, 53)
    ctx.line_to(6, 60)
    ctx.close_path()
    ctx.set_source_rgb(*RED_DARK)
    ctx.fill()
    # highlight
    ctx.set_source_rgba(1, 1, 1, 0.75)
    ctx.save()
    ctx.translate(-20, -26)
    ctx.rotate(-0.5)
    ctx.scale(7, 14)
    ctx.arc(0, 0, 1, 0, 2 * math.pi)
    ctx.restore()
    ctx.fill()
    ctx.restore()


def scrap(ctx, hand, t):
    """The popped balloon: a limp red rag on a string."""
    hx, hy = hand
    ctx.set_source_rgb(*INK)
    ctx.set_line_width(2.4)
    end = (hx + 4, hy + 34)
    polyline(ctx, [hand, (hx + 3 * math.sin(t * 3), hy + 18), end])
    ctx.save()
    ctx.translate(*end)
    ctx.new_path()
    ctx.move_to(-2, 0)
    ctx.line_to(9, 6)
    ctx.line_to(4, 12)
    ctx.line_to(12, 20)
    ctx.line_to(-3, 17)
    ctx.line_to(-8, 8)
    ctx.close_path()
    ctx.set_source_rgb(*RED)
    ctx.fill_preserve()
    ctx.set_source_rgb(*INK)
    ctx.set_line_width(2.2)
    ctx.stroke()
    ctx.restore()


def confetti(ctx, age):
    for i in range(14):
        x0 = 790 + 260 * hrand(i, 11)
        y = -2000 + 330 * age + 300 * hrand(i, 12) - 200
        x = x0 + 30 * math.sin(age * (2.2 + hrand(i, 13)) + i)
        if y > -6:
            y = -6 + 0 * y
            if A.EDGE_L < x < A.EDGE_R:
                continue  # fell through the gap
        ctx.save()
        ctx.translate(x, y)
        ctx.rotate(age * 3 * hrand(i, 14) + i)
        ctx.scale(1, 0.4 + 0.6 * abs(math.sin(age * 4 + i)))
        s = 7 + 4 * hrand(i, 15)
        ctx.rectangle(-s, -s * 0.6, 2 * s, 1.2 * s)
        ctx.set_source_rgb(*RED)
        ctx.fill()
        ctx.restore()


def mark(ctx, kind, age, head, boil):
    """'?' / '!' pops above the head, 'spark' at the bridge ends."""
    if kind == "spark":
        if age > 0.45:
            return
        u = age / 0.45
        ctx.set_source_rgba(*INK, 1 - u)
        ctx.set_line_width(4)
        for ex in (A.EDGE_L, A.EDGE_R):
            for k in range(6):
                a = -math.pi * (k + 0.5) / 6
                r0, r1 = 14 + 40 * u, 30 + 55 * u
                polyline(ctx, [(ex + math.cos(a) * r0, math.sin(a) * r0),
                               (ex + math.cos(a) * r1, math.sin(a) * r1)])
        return
    life = 1.6
    if age > life:
        return
    s = A.ease_out(age / 0.18) * (1 + 0.25 * math.sin(min(age, 0.5) * 20) * math.exp(-age * 6))
    alpha = 1 - A.seg(age, life - 0.3, life)
    hx, hy = head
    ctx.save()
    ctx.translate(hx + 24, hy - 70 + 2 * hrand(boil.s, 3))
    ctx.scale(max(s, 0.01), max(s, 0.01))
    ctx.rotate(0.12 if kind == "?" else -0.1)
    ctx.select_font_face(FONT, cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD)
    ctx.set_font_size(78)
    ext = ctx.text_extents(kind)
    ctx.move_to(-ext.width / 2 - ext.x_bearing, ext.height / 2)
    ctx.text_path(kind)
    ctx.set_source_rgba(*INK, alpha)
    ctx.fill()
    if kind == "!":
        ctx.set_line_width(4)
        for k in range(5):
            a = -math.pi * 0.15 - k * math.pi * 0.175
            polyline(ctx, [(math.cos(a) * 52, math.sin(a) * 52 - 4), (math.cos(a) * 72, math.sin(a) * 72 - 4)])
    ctx.restore()


# ------------------------------------------------------------------ frame
def draw_world(ctx, S, J, boil):
    t = S["t"]
    reveal_x = A.lerp(-700.0, A.LINE_END + 50, S["line_draw"])

    # --- ground segments (left stub, right ledge)
    left_ok = True
    pulling = S["hand_hold_line"]
    if pulling:
        stub0 = 440.0
    else:
        stub0 = S["line_left"]
    segs = [(stub0, A.EDGE_L), (A.EDGE_R, A.LINE_END)]
    for x0, x1 in segs:
        x1v = min(x1, reveal_x)
        if x1v <= x0:
            continue
        hatch_band(ctx, x0, x1v, boil,
                   cliff_l=(x0 > A.LINE_START + 1), cliff_r=(x1v >= x1 - 1 and x1 < A.LINE_END))
        ground_line(ctx, x0, x1v, boil)

    # --- the bit of line being hauled in
    if pulling:
        hand = ((J["hand_l"][0] + J["hand_r"][0]) / 2, (J["hand_l"][1] + J["hand_r"][1]) / 2)
        ll = S["line_left"]
        if ll < 420:
            hatch_band(ctx, ll, 420, boil, cliff_l=True, cliff_r=False, alpha=0.16)
            ground_line(ctx, ll, 420, boil)
            rope_curve(ctx, (420, 0), hand, -6, boil, 900)
        # from the hands back to the growing pile behind him
        rope_curve(ctx, hand, (556, -2), 22, boil, 940, width=4.5)
    if S["coil"] > 0 and not S["coil_in_hand"]:
        coil(ctx, 566, 0, S["coil"], boil)

    # --- bridge / rope
    rope = S["rope"]
    if rope:
        kind, u = rope
        hand = J["hand_l"]
        if kind == "fly":
            ex = A.lerp(hand[0], A.EDGE_R + 6, u)
            ey = A.lerp(hand[1], 0, u) - 260 * 4 * u * (1 - u)
            rope_curve(ctx, hand, (ex, ey), 50 + 40 * u, boil, 960)
            coil(ctx, hand[0], hand[1], S["coil"] * 0.8, boil, hang=True)
        else:
            rope_curve(ctx, hand, (A.EDGE_R, 0), 40 * (1 - u) + 15, boil, 960)
    if S["bridge"]:
        pts = []
        for i in range(41):
            x = A.EDGE_L + (A.EDGE_R - A.EDGE_L) * i / 40
            p = (x, A.bridge_sag(x, t, S.get("load_x"), S["load"]))
            if 0 < i < 40 and i % 5 == 0:
                p = boil.j(p, 1000 + i)
            pts.append(p)
        ctx.set_source_rgb(*INK)
        ctx.set_line_width(5.5)
        polyline(ctx, pts)

    # --- post and balloon
    if reveal_x > A.POST_X:
        ctx.set_source_rgb(*INK)
        ctx.set_line_width(6)
        polyline(ctx, [(A.POST_X, 0), boil.j((A.POST_X + 1, -A.POST_H / 2), 1200), (A.POST_X - 2, -A.POST_H)])
    b = S["balloon"]
    if b == "post" and reveal_x > A.POST_X:
        knot = (A.POST_X - 2, -A.POST_H)
        c = (knot[0] + 18 * math.sin(t * 1.3), knot[1] - A.STRING_LEN + 6 * math.sin(t * 2.1))
        balloon(ctx, c, knot, boil, t)
        ctx.set_source_rgb(*INK)
        ctx.set_line_width(3)
        ctx.arc(knot[0], knot[1], 4, 0, 2 * math.pi)
        ctx.stroke()
    elif b == "hand":
        h = J["hand_l"]
        c = (h[0] + 10 * math.sin(t * 2.0), h[1] - 130 + 5 * math.sin(t * 2.7))
        balloon(ctx, c, h, boil, t)

    # --- pebble falling into the gap
    if S["pebble"] is not None and S["pebble"] > 0:
        a = S["pebble"]
        px, py = 602 + 30 * a, -3 + 0.5 * 1500 * a * a
        if py < 1500:
            ctx.set_source_rgb(*INK)
            ctx.arc(px, py, 5, 0, 2 * math.pi)
            ctx.fill()
    if S["confetti"] > 0:
        confetti(ctx, S["confetti"])


def speed_lines(ctx, S, J, boil):
    v = S["speed_lines"]
    if not v:
        return
    ctx.set_source_rgba(*INK, 0.5)
    ctx.set_line_width(3)
    hx, hy = J["hip"]
    if v > 0:
        for i, dy in enumerate((-110, -60, -10, 40)):
            L = 60 + 40 * hrand(boil.s, i)
            x0 = hx - 50 - 20 * hrand(i, 3)
            polyline(ctx, [(x0, hy + dy), (x0 - L * v, hy + dy)])
    else:
        for i, dx in enumerate((-50, -20, 20, 55)):
            L = 90 + 60 * hrand(boil.s, i)
            y0 = hy - 150 - 30 * hrand(i, 3)
            polyline(ctx, [(hx + dx, y0), (hx + dx, y0 - L)])


def draw_title(ctx, S):
    a = S["title"]
    if a <= 0:
        return
    text = "THE LINE"
    ctx.save()
    ctx.select_font_face(FONT, cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD)
    ctx.set_font_size(150)
    spacing = 22
    widths = [ctx.text_extents(ch).x_advance for ch in text]
    total = sum(widths) + spacing * (len(text) - 1)
    x = (W - total) / 2
    y = 430
    # reveal letters left to right, each with a small drop-in
    for i, ch in enumerate(text):
        u = A.clamp(a * (len(text) + 3) / 1.0 - i)
        u = A.clamp(u)
        if u > 0 and ch != " ":
            ctx.save()
            ctx.translate(x, y - 30 * (1 - A.ease_out(u)))
            ctx.move_to(0, 0)
            ctx.text_path(ch)
            ctx.set_source_rgba(*INK, A.ease(u))
            ctx.fill()
            ctx.restore()
        x += widths[i] + spacing
    # the underline: one more line, drawn in
    ul = A.ease_out(A.seg(a, 0.45, 1.0))
    if ul > 0:
        x0 = (W - total) / 2
        ctx.set_source_rgb(*INK)
        ctx.set_line_width(9)
        ctx.set_line_cap(cairo.LINE_CAP_ROUND)
        polyline(ctx, [(x0, y + 48), (x0 + total * ul, y + 48 + 3 * math.sin(ul * 6))])
    ctx.restore()


def render_frame(ctx, paper, t):
    S = A.scene(t)
    cx, cy, z = A.camera(t, S)
    boil = Boil(t)
    ctx.set_source_surface(paper, 0, 0)
    ctx.paint()
    ctx.save()
    ctx.translate(W / 2, H / 2)
    ctx.scale(z, z)
    ctx.translate(-cx, -cy)
    ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    ctx.set_line_join(cairo.LINE_JOIN_ROUND)
    J = fk(S)
    draw_world(ctx, S, J, boil)
    if S["man_draw"] > 0:
        speed_lines(ctx, S, J, boil)
        draw_man(ctx, S, J, boil)
        if S["coil_in_hand"] and S["rope"] is None and S["coil"] > 0:
            coil(ctx, J["hand_l"][0], J["hand_l"][1], S["coil"] * 0.8, boil, hang=True)
        if S["scrap"]:
            scrap(ctx, J["hand_l"], t)
    for kind, t0 in S["marks"]:
        mark(ctx, kind, t - t0, J["head"], boil)
    ctx.restore()
    draw_title(ctx, S)
    # fade in from paper / out at the very end
    fade = max(1 - A.seg(t, 0.0, 0.4), A.seg(t, A.DURATION - 0.5, A.DURATION))
    if fade > 0:
        ctx.set_source_surface(paper, 0, 0)
        ctx.paint_with_alpha(fade)
    return S


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--stills", help="comma-separated times in seconds")
    ap.add_argument("--out", default="stills")
    ap.add_argument("--video", help="write a silent mp4 here")
    ap.add_argument("--scale", type=float, default=1.0)
    args = ap.parse_args()

    paper = make_paper()
    surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H)
    ctx = cairo.Context(surf)

    if args.stills:
        os.makedirs(args.out, exist_ok=True)
        for s in args.stills.split(","):
            t = float(s)
            render_frame(ctx, paper, t)
            surf.write_to_png(os.path.join(args.out, f"t{t:06.2f}.png"))
        return

    n = int(A.DURATION * FPS)
    cmd = ["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "bgra",
           "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
           "-c:v", "libx264", "-preset", "medium", "-crf", "17", "-pix_fmt", "yuv420p", args.video]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    with mp.Pool(os.cpu_count()) as pool:
        for f, data in enumerate(pool.imap(_frame_bytes, range(n), chunksize=4)):
            proc.stdin.write(data)
            if f % 60 == 0:
                print(f"frame {f}/{n}", file=sys.stderr, flush=True)
    proc.stdin.close()
    proc.wait()


_W = {}


def _frame_bytes(f):
    if not _W:
        _W["paper"] = make_paper()
        _W["surf"] = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H)
        _W["ctx"] = cairo.Context(_W["surf"])
    render_frame(_W["ctx"], _W["paper"], f / FPS)
    _W["surf"].flush()
    return bytes(_W["surf"].get_data())


if __name__ == "__main__":
    main()
