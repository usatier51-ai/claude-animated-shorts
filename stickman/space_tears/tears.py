"""CRYING IN SPACE - a ~29 s stickman explainer about Chris Hadfield's
tears demonstration on the ISS. Ink-on-paper look; water is the only colour.

    python tears.py --stills 1,8.6,17.8 --out stills
    python tears.py --video out/picture.mp4
"""
import argparse
import json
import math
import multiprocessing as mp
import os
import subprocess
import sys

import cairo

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "the_line"))
from render import hrand, Boil, polyline, make_paper, INK, PAPER, FONT  # noqa: E402

W, H, FPS = 1080, 1920, 30
LAY = json.load(open(os.path.join(HERE, "layout.json")))
DUR = LAY["duration"]
WATER = (0.42, 0.72, 0.95)
WATER_DK = (0.12, 0.38, 0.70)
EYE_A = (8.5, -3.0)    # the eye that gets the water (viewer's right)
EYE_B = (-8.5, -3.0)
HEAD_R = 24.0


def C(line, i):
    """Start time of caption chunk i of line (1-based line)."""
    return LAY["lines"][line - 1]["chunks"][i]["t"]


def L(line, k="t0"):
    return LAY["lines"][line - 1][k]


def clamp(v, a=0.0, b=1.0):
    return a if v < a else b if v > b else v


def lerp(a, b, u):
    return a + (b - a) * u


def ease(u):
    u = clamp(u)
    return u * u * (3 - 2 * u)


def eout(u):
    u = clamp(u)
    return 1 - (1 - u) ** 3


def seg(t, a, b):
    return clamp((t - a) / (b - a)) if b > a else float(t >= a)


def back(u):
    """Overshoot ease for pops."""
    u = clamp(u)
    s = 2.2
    return 1 + (s + 1) * (u - 1) ** 3 + s * (u - 1) ** 2


# ------------------------------------------------------------------ timeline
WIDE = (30.0, 70.0, 1.9)
MED = (0.0, 62.0, 3.5)
CLOSE = (0.0, 6.0, 14.0)


def camera(t):
    keys = [
        (0.0, 30.0, 80.0, 1.75),
        (C(1, 1), 25.0, 70.0, 2.0),
        (C(1, 1) + 0.9, *MED),
        (L(1, "t1"), 0.0, 58.0, 3.8),
        (L(2) + 0.1, 0.0, 58.0, 3.8),
        (L(2) + 0.9, *WIDE),
        (L(2, "t1"), 35.0, 60.0, 2.05),
        (L(3) + 0.05, 35.0, 60.0, 2.05),
        (L(3) + 0.8, *CLOSE),
        (L(4, "t1"), 0.0, 6.0, 14.6),
        (L(5) + 0.1, 0.0, 6.0, 14.6),
        (C(5, 3) + 0.3, 0.0, 6.0, 11.5),
        (L(6, "t1"), 0.0, 6.0, 11.5),
        (L(7) + 0.2, 0.0, 4.0, 13.5),
        (L(7, "t1") + 0.1, 0.0, 4.0, 14.5),
        (L(7, "t1") + 1.2, 25.0, 90.0, 2.3),
        (DUR, 25.0, 95.0, 2.15),
    ]
    for (t0, x0, y0, z0), (t1, x1, y1, z1) in zip(keys, keys[1:]):
        if t0 <= t <= t1:
            u = ease((t - t0) / (t1 - t0)) if t1 > t0 else 1
            # zoom interpolated in log space so push-ins feel even
            z = math.exp(lerp(math.log(z0), math.log(z1), u))
            return lerp(x0, x1, u), lerp(y0, y1, u), z
    return keys[-1][1:]


def float_offset(t):
    return 6 * math.sin(t * 0.7), 7 * math.sin(t * 0.9 + 1), 0.07 * math.sin(t * 0.5)


def water_state(t):
    """List of blobs (x, y, r) in head space, plus vapour and extras."""
    blobs, vapour = [], []
    wob = 0.06
    # 1) "you can cry" - a small tear that just sits there
    if C(1, 1) + 0.25 < t < L(3) + 0.2:
        u = eout(seg(t, C(1, 1) + 0.25, C(1, 1) + 0.9))
        r = 3.4 * u * (1 - seg(t, L(3), L(3) + 0.2))
        if r > 0.1:
            blobs.append((EYE_A[0], EYE_A[1] + 0.5, r))
    # 3) poured water arrives: 8.49 .. ; ball grows in steps with each squeeze
    r = 0.0
    if t > C(3, 3) + 0.25:
        r = 5.6 * eout(seg(t, C(3, 3) + 0.25, C(3, 4) + 0.3))
        r += 1.0 * eout(seg(t, C(4, 3) + 0.3, C(4, 3) + 0.8))          # "sits there"
        r += 2.6 * back(seg(t, C(5, 2), C(5, 2) + 0.35))                 # "bigger"
        r += 3.6 * back(seg(t, C(5, 3), C(5, 3) + 0.4))                  # "and BIGGER"
    if C(4, 4) < t < C(5, 0):
        wob = 0.16 * (0.6 + 0.4 * math.sin(t * 3))                      # "a wobbling"
    if C(5, 2) < t < C(5, 2) + 0.5:
        wob = 0.2 * (1 - seg(t, C(5, 2), C(5, 2) + 0.5))
    if C(5, 3) < t < C(5, 3) + 0.6:
        wob = 0.24 * (1 - seg(t, C(5, 3), C(5, 3) + 0.6))

    big = r
    t6 = [C(6, i) for i in range(6)]
    if t < t6[3]:
        if big > 0.1:
            blobs.append((EYE_A[0], EYE_A[1] + 0.3, big))
        # option 1: across the nose into the other eye
        p = ease(seg(t, t6[0] + 0.1, t6[2] + 0.2))
        if p > 0:
            q = ease(seg(t, t6[2] - 0.1, t6[2] + 0.5))
            blobs[-1] = (EYE_A[0], EYE_A[1] + 0.3, lerp(big, 9.0, p))
            for k in range(1, 6):
                f = k / 6
                if f <= p:
                    x = lerp(EYE_A[0], EYE_B[0], f)
                    y = EYE_A[1] + 1.5 - 3.0 * math.sin(math.pi * f)  # rides over the nose bridge
                    blobs.append((x, y, 6.2 - 1.2 * math.sin(math.pi * f)))
            if q > 0:
                blobs.append((EYE_B[0], EYE_B[1] + 0.3, 8.0 * q))
    elif t < t6[5]:
        # option 2: rewind, then it spreads down over the cheek
        blobs.append((EYE_A[0], EYE_A[1] + 0.3, 9.5))
        p = ease(seg(t, t6[3] + 0.15, t6[4] + 0.45))
        path = [(10.5, 4.0), (12.0, 9.0), (12.8, 14.0), (12.4, 18.5)]
        for k, (x, y) in enumerate(path):
            f = (k + 1) / len(path)
            if f <= p + 0.001:
                blobs.append((x, y, 6.5 - k * 0.6))
            elif f - 1 / len(path) < p:
                s = (p - (f - 1 / len(path))) * len(path)
                blobs.append((x, y, (6.5 - k * 0.6) * s))
    elif t < L(7) - 0.05:
        # option 3: rewind, then it evaporates
        p = seg(t, t6[5] + 0.1, L(6, "t1") + 0.3)
        blobs.append((EYE_A[0], EYE_A[1] + 0.3, lerp(9.5, 3.5, ease(p))))
        for k in range(14):
            age = p * 1.4 - k * 0.06
            if 0 < age < 1:
                x = EYE_A[0] + 7 * hrand(k, 1) + 3 * math.sin(age * 6 + k)
                y = EYE_A[1] - 6 - age * 26
                vapour.append((x, y, (1.2 + 0.8 * hrand(k, 2) ** 2) * (1 - age * 0.5), 1 - age))
    else:
        # verdict + end: a modest ball that stings
        u = eout(seg(t, L(7) - 0.05, L(7) + 0.3))
        blobs.append((EYE_A[0], EYE_A[1] + 0.3, lerp(3.5, 7.5, u)))
        if C(7, 2) < t < C(7, 3):
            wob = 0.12
    return blobs, vapour, wob


def rewind_flash(t):
    """Short 'rewind' swipes between the three alternative outcomes."""
    for tt in (C(6, 3), C(6, 5)):
        if tt - 0.02 < t < tt + 0.16:
            return 1 - seg(t, tt - 0.02, tt + 0.16)
    return 0.0


def face_state(t):
    eyes, mouth, shake = "sad", "sad", 0.0
    look = (0.0, 0.0)
    if t < C(1, 1):
        eyes, mouth = "normal", "flat"
    if L(2) <= t < L(3):
        eyes, mouth = "normal", "smile"
    if L(3) <= t < C(3, 2):
        eyes, mouth, shake = "strain", "grimace", 1.0           # can't cry on command
    elif C(3, 2) <= t < L(4):
        eyes, mouth = "normal", "flat"
        look = (0.6, 0.5) if t > C(3, 2) + 0.2 else (0, 0)     # eyes the pouch
    elif L(4) <= t < L(5):
        eyes, mouth = "normal", "o" if t > C(4, 3) else "flat"
        if C(4, 0) <= t < C(4, 3):
            look = (0.0, 0.8)                                    # looks down: will it fall?
    elif L(5) <= t < L(6):
        eyes, mouth = "wide", "o"
    elif L(6) <= t < L(7):
        eyes, mouth = "wide", "flat"
    elif t >= L(7):
        eyes, mouth = "wince", "grimace" if t > C(7, 4) else "flat"
        if t > C(7, 4):
            shake = 0.5
        if t > L(7, "t1") + 0.4:
            eyes, mouth = "wince", "smile"
    return eyes, mouth, shake, look


# ------------------------------------------------------------------ drawing
class Pen:
    """Line widths in screen pixels whatever the zoom."""

    def __init__(self, ctx, z):
        self.ctx, self.z = ctx, z

    def w(self, px):
        self.ctx.set_line_width(px / self.z)


def draw_station(ctx, pen, boil, t):
    ink = INK
    ctx.set_source_rgb(*ink)
    # module walls
    for y, key in ((-330, 1), (310, 2)):
        pen.w(6)
        polyline(ctx, [boil.j((-420, y), key), boil.j((0, y + 4), key + 1), boil.j((480, y), key + 2)])
        pen.w(3)
        polyline(ctx, [(-420, y + (18 if y < 0 else -18)), (480, y + (18 if y < 0 else -18))])
    # panels
    ctx.set_source_rgba(*ink, 0.55)
    pen.w(3)
    for i, x in enumerate(range(-400, 480, 140)):
        for y0, y1 in ((-300, -200), (212, 292)):
            ctx.rectangle(x + 8, y0, 116, y1 - y0)
            ctx.stroke()
        # handrails
        polyline(ctx, [(x + 30, -180), (x + 30, -170), (x + 110, -170), (x + 110, -180)])
    # stencilled module name
    ctx.select_font_face(FONT, cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD)
    ctx.set_font_size(30)
    ctx.move_to(-360, -228)
    ctx.set_source_rgba(*ink, 0.5)
    ctx.show_text("ISS  •  DESTINY")
    # big round window with the Earth
    wx, wy, wr = 190.0, -90.0, 92.0
    ctx.set_source_rgb(*PAPER)
    ctx.arc(wx, wy, wr, 0, 2 * math.pi)
    ctx.fill()
    ctx.save()
    ctx.arc(wx, wy, wr, 0, 2 * math.pi)
    ctx.clip()
    ctx.set_source_rgb(0.16, 0.17, 0.22)
    ctx.paint()
    # stars
    ctx.set_source_rgb(1, 1, 1)
    for k in range(18):
        ctx.arc(wx + 80 * hrand(k, 3), wy + 80 * hrand(k, 4), 1.4, 0, 2 * math.pi)
        ctx.fill()
    # earth limb, slowly turning
    ctx.set_source_rgb(*PAPER)
    ctx.arc(wx - 20, wy + 200, 170, 0, 2 * math.pi)
    ctx.fill()
    ctx.set_source_rgba(*ink, 0.5)
    pen.w(2.5)
    for k in range(7):
        ox = (k * 46 + t * 6) % 320 - 160
        ctx.save()
        ctx.translate(wx - 20 + ox, wy + 60 + 10 * hrand(k, 5))
        ctx.scale(1.0, 0.45)
        ctx.arc(0, 0, 16 + 8 * hrand(k, 6), 0, 2 * math.pi)
        ctx.restore()
        ctx.stroke()
    ctx.restore()
    ctx.set_source_rgb(*ink)
    pen.w(8)
    ctx.arc(wx, wy, wr, 0, 2 * math.pi)
    ctx.stroke()
    pen.w(3)
    ctx.arc(wx, wy, wr + 12, 0, 2 * math.pi)
    ctx.stroke()
    for k in range(8):
        a = k * math.pi / 4
        ctx.arc(wx + math.cos(a) * (wr + 6), wy + math.sin(a) * (wr + 6), 3, 0, 2 * math.pi)
        ctx.fill()
    # a floating pen, drifting
    px, py = -170 + 10 * math.sin(t * 0.6), 120 + 14 * math.sin(t * 0.8)
    ctx.save()
    ctx.translate(px, py)
    ctx.rotate(t * 0.35)
    pen.w(5)
    polyline(ctx, [(-22, 0), (22, 0)])
    pen.w(2)
    polyline(ctx, [(22, -3), (30, 0), (22, 3)])
    ctx.restore()


def draw_body(ctx, pen, boil, t, wave=0.0):
    """Floating stick body below the head (head drawn separately)."""
    ctx.set_source_rgb(*INK)
    ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    ctx.set_line_join(cairo.LINE_JOIN_ROUND)
    pen.w(12)
    s = math.sin
    neck = (0, HEAD_R + 4)
    hip = (2 * s(t * 0.8), HEAD_R + 82)
    sh = (0, HEAD_R + 14)
    polyline(ctx, [neck, boil.j(((neck[0] + hip[0]) / 2, (neck[1] + hip[1]) / 2), 3), hip])
    # arms drift up like they do in microgravity
    el = (-40, 44 + 6 * s(t * 1.1))
    hd = (-62, 22 + 8 * s(t * 1.3))
    polyline(ctx, [sh, boil.j(el, 4), boil.j(hd, 5)])
    if wave > 0:
        a = 0.5 * s(t * 9) * wave
        er = (40, 26)
        hr = (er[0] + 30 * math.cos(-1.2 + a), er[1] + 30 * math.sin(-1.2 + a))
    else:
        er = (42, 46 + 6 * s(t * 1.2 + 1))
        hr = (64, 30 + 8 * s(t * 1.0 + 2))
    polyline(ctx, [sh, boil.j(er, 6), boil.j(hr, 7)])
    # legs, knees a little bent
    kl = (hip[0] - 22, hip[1] + 46 + 5 * s(t * 0.9))
    fl = (hip[0] - 18, hip[1] + 96)
    kr = (hip[0] + 20, hip[1] + 44 + 5 * s(t * 0.9 + 2))
    fr = (hip[0] + 30, hip[1] + 92)
    polyline(ctx, [hip, boil.j(kl, 8), boil.j(fl, 9)])
    polyline(ctx, [hip, boil.j(kr, 10), boil.j(fr, 11)])


def blob_shape(ctx, x, y, r, t, wob, k):
    n = 36
    ctx.new_sub_path()
    for i in range(n + 1):
        a = 2 * math.pi * i / n
        rr = r * (1 + wob * math.sin(3 * a + t * 9 + k) + wob * 0.6 * math.sin(2 * a - t * 7 + k * 2))
        px, py = x + rr * math.cos(a), y + rr * math.sin(a)
        (ctx.move_to if i == 0 else ctx.line_to)(px, py)
    ctx.close_path()


def inside(blobs, p, grow=0.0):
    return any(math.hypot(p[0] - x, p[1] - y) < r + grow for x, y, r in blobs)


def draw_eye(ctx, pen, pos, mode, look, mag, blink, t, which):
    x, y = pos[0] + look[0] * 1.6, pos[1] + look[1] * 1.4
    ctx.set_source_rgb(*INK)
    s = mag
    if blink and mode != "strain":
        pen.w(5 * s)
        polyline(ctx, [(x - 3 * s, y), (x + 3 * s, y)])
        return
    if mode == "strain" or (mode == "wince" and which == "A"):
        # squeezed shut: > <
        d = 1 if which == "A" else -1
        pen.w(5 * s)
        polyline(ctx, [(x + 3.5 * d * s, y - 3 * s), (x - 2.5 * d * s, y), (x + 3.5 * d * s, y + 3 * s)])
        return
    r = 2.6 * s
    if mode == "wide":
        pen.w(3.5 * s)
        ctx.arc(x, y, 4.6 * s, 0, 2 * math.pi)
        ctx.stroke()
        r = 1.9 * s
    ctx.arc(x, y, r, 0, 2 * math.pi)
    ctx.fill()
    if mode == "sad":
        pen.w(4)
        d = 1 if which == "A" else -1
        polyline(ctx, [(x - 4 * d, y - 8.5), (x + 3.5 * d, y - 6)])


def draw_head(ctx, pen, boil, t, detail):
    """Head at the origin. detail = 0 (wide) .. 1 (close-up: nose, brows)."""
    eyes, mouth, shake, look = face_state(t)
    blobs, vapour, wob = water_state(t)
    blink = any(bt <= t < bt + 0.1 for bt in (2.2, 5.0, 12.4, 16.0, 28.3))
    ctx.save()
    if shake:
        ctx.translate(0.8 * shake * math.sin(t * 60), 0.4 * shake * math.cos(t * 47))
    # skull
    ctx.set_source_rgb(*PAPER)
    ctx.arc(0, 0, HEAD_R, 0, 2 * math.pi)
    ctx.fill()
    ctx.set_source_rgb(*INK)
    pen.w(12)
    ctx.new_path()
    a0 = -math.pi / 2 - 0.3
    pts = []
    for i in range(41):
        a = a0 + 2 * math.pi * i / 40 + 0.08 * (i == 40)
        rr = HEAD_R + 0.5 * hrand(boil.s, i % 40, 4)
        pts.append((rr * math.cos(a), rr * math.sin(a)))
    polyline(ctx, pts)
    # nose (only reads in close-up)
    if detail > 0.3:
        ctx.set_source_rgba(*INK, clamp((detail - 0.3) / 0.4))
        pen.w(5)
        polyline(ctx, [(0.3, 0.5), (-1.6, 6.0), (1.2, 6.8)])
        ctx.set_source_rgb(*INK)
    # mouth
    pen.w(5)
    ctx.new_path()
    if mouth == "smile":
        ctx.arc(0, 9, 6, 0.4, math.pi - 0.4)
        ctx.stroke()
    elif mouth == "sad":
        ctx.arc(0, 17, 5, math.pi + 0.5, 2 * math.pi - 0.5)
        ctx.stroke()
    elif mouth == "o":
        ctx.arc(0, 13.5, 2.6, 0, 2 * math.pi)
        ctx.stroke()
    elif mouth == "grimace":
        polyline(ctx, [(-6, 13), (-3, 11.5), (0, 13), (3, 11.5), (6, 13)])
    else:
        polyline(ctx, [(-4.5, 13), (4.5, 13)])
    # strain lines
    if eyes == "strain":
        pen.w(4)
        for k in range(3):
            a = -2.4 + k * 0.4
            r0, r1 = HEAD_R + 4, HEAD_R + 9 + 2 * math.sin(t * 30 + k)
            polyline(ctx, [(math.cos(a) * r0, math.sin(a) * r0), (math.cos(a) * r1, math.sin(a) * r1)])
    # eyes (under the water they are magnified)
    for pos, which in ((EYE_A, "A"), (EYE_B, "B")):
        mag = 1.5 if inside(blobs, pos) else 1.0
        draw_eye(ctx, pen, pos, eyes, look, mag, blink, t, which)

    # --- water: ink outline of the union, then the fill on top
    if blobs:
        ctx.set_source_rgb(*WATER_DK)
        pen.w(9)
        for k, (x, y, r) in enumerate(blobs):
            blob_shape(ctx, x, y, r, t, wob, k)
        ctx.stroke()
        ctx.push_group()
        ctx.set_source_rgb(*WATER)
        for k, (x, y, r) in enumerate(blobs):
            blob_shape(ctx, x, y, r, t, wob, k)
        ctx.fill()
        ctx.pop_group_to_source()
        ctx.paint_with_alpha(0.78)
        # eyes show through, magnified
        for pos, which in ((EYE_A, "A"), (EYE_B, "B")):
            if inside(blobs, pos):
                ctx.push_group()
                draw_eye(ctx, pen, pos, eyes, look, 1.5, blink, t, which)
                ctx.pop_group_to_source()
                ctx.paint_with_alpha(0.8)
        # highlights
        ctx.set_source_rgba(1, 1, 1, 0.85)
        for x, y, r in blobs[:1] + [b for b in blobs[1:] if b[2] > 7]:
            ctx.save()
            ctx.translate(x - r * 0.4, y - r * 0.45)
            ctx.rotate(-0.6)
            ctx.scale(r * 0.16, r * 0.3)
            ctx.arc(0, 0, 1, 0, 2 * math.pi)
            ctx.restore()
            ctx.fill()
    for x, y, r, a in vapour:
        ctx.set_source_rgba(*WATER, 0.75 * a)
        ctx.arc(x, y, r, 0, 2 * math.pi)
        ctx.fill()
        ctx.set_source_rgba(*WATER_DK, 0.6 * a)
        pen.w(2.5)
        ctx.arc(x, y, r, 0, 2 * math.pi)
        ctx.stroke()
    ctx.restore()
    return blobs


def draw_pouch(ctx, pen, boil, t):
    """Hand and drink pouch: in at 'so he poured', squeezes, out after 'bigger'."""
    t_in, t_out = C(3, 2) - 0.05, L(5, "t1") + 0.1
    if not (t_in < t < t_out + 0.5):
        return
    slide = eout(seg(t, t_in, t_in + 0.45)) * (1 - ease(seg(t, t_out, t_out + 0.5)))
    # step out of the way for the gravity arrow, come back for "keep crying"
    slide *= 1 - ease(seg(t, C(4, 0) - 0.3, C(4, 0) + 0.1)) * (1 - ease(seg(t, L(5) - 0.35, L(5) + 0.05)))
    squeezes = [C(3, 3), C(3, 3) + 0.38, C(5, 0) + 0.1, C(5, 2) - 0.12, C(5, 3) - 0.12]
    sq = 0.0
    for s0 in squeezes:
        if s0 <= t < s0 + 0.35:
            sq = math.sin(math.pi * (t - s0) / 0.35)
    ox, oy = lerp(40, 0, slide), lerp(40, 0, slide)
    cx, cy = 31 + ox, 25 + oy
    ctx.save()
    ctx.translate(cx, cy)
    ctx.rotate(-0.55)
    w_ = 7.5 * (1 - 0.28 * sq)
    # arm from off-frame and a hand gripping the pouch
    ctx.set_source_rgb(*INK)
    pen.w(12)
    polyline(ctx, [(4, 60), boil.j((3, 30), 21), (2, 14)])
    # pouch body
    ctx.new_path()
    ctx.move_to(-w_, -10)
    ctx.line_to(w_, -10)
    ctx.line_to(w_ + 1, 12)
    ctx.line_to(-w_ - 1, 12)
    ctx.close_path()
    ctx.set_source_rgb(*PAPER)
    ctx.fill_preserve()
    ctx.set_source_rgb(*INK)
    pen.w(6)
    ctx.stroke()
    # water inside
    ctx.rectangle(-w_ + 1.2, -3 + 4 * sq, 2 * w_ - 2.4, 13.5 - 4 * sq)
    ctx.set_source_rgb(*WATER)
    ctx.fill()
    ctx.set_source_rgb(*INK)
    pen.w(3)
    ctx.move_to(-w_ * 0.6, -6.5)
    ctx.show_text("")
    polyline(ctx, [(-3, -6), (3, -6)])
    # straw
    pen.w(5)
    polyline(ctx, [(0, -10), (0, -20), (-3.5, -24)])
    # fingers squeezing
    pen.w(6)
    for fy in (-4, 1, 6):
        polyline(ctx, [(w_ + 1, fy), (w_ + 4 - 2 * sq, fy + 1)])
        polyline(ctx, [(-w_ - 1, fy), (-w_ - 4 + 2 * sq, fy + 1)])
    ctx.restore()
    # droplets flying from the straw to the eye
    tip = (cx + (-3.5 * math.cos(-0.55) - (-24) * math.sin(-0.55)),
           cy + (-3.5 * math.sin(-0.55) + (-24) * math.cos(-0.55)))
    for s0 in squeezes:
        for k in range(3):
            a = (t - s0 - 0.07 * k) / 0.32
            if 0 < a < 1:
                x = lerp(tip[0], EYE_A[0] + 3, a)
                y = lerp(tip[1], EYE_A[1] + 2, a) - 4 * math.sin(math.pi * a)
                r = 1.4 + 0.4 * k
                ctx.set_source_rgb(*WATER)
                ctx.arc(x, y, r, 0, 2 * math.pi)
                ctx.fill_preserve()
                ctx.set_source_rgb(*WATER_DK)
                pen.w(3)
                ctx.stroke()


def draw_gravity_arrow(ctx, pen, t):
    a_in = eout(seg(t, C(4, 0), C(4, 0) + 0.35))
    a_out = 1 - seg(t, C(4, 3) + 0.2, C(4, 3) + 0.5)
    if a_in <= 0 or a_out <= 0:
        return
    al = a_in * a_out
    x, y0 = 22.0, 2.0
    y1 = y0 + 26 * a_in
    ctx.set_source_rgba(*INK, al)
    pen.w(5)
    ctx.set_dash([2.2, 2.4])
    polyline(ctx, [(x, y0), (x, y1)])
    ctx.set_dash([])
    polyline(ctx, [(x - 3.5, y1 - 4), (x, y1), (x + 3.5, y1 - 4)])
    # a little falling drop drawn in ink at the top
    ctx.arc(x, y0 - 3, 1.6, 0, 2 * math.pi)
    ctx.fill()
    xs = back(seg(t, C(4, 2), C(4, 2) + 0.25))
    if xs > 0:
        ctx.set_source_rgba(0.78, 0.15, 0.12, al)
        pen.w(10)
        s = 7 * xs
        cy = (y0 + y1) / 2
        polyline(ctx, [(x - s, cy - s), (x + s, cy + s)])
        polyline(ctx, [(x - s, cy + s), (x + s, cy - s)])


def draw_sting(ctx, pen, t):
    if t < C(7, 4) - 0.05:
        return
    age = t - C(7, 4)
    a = clamp(1 - (age - 1.6) / 0.6) if age > 1.6 else 1.0
    ctx.set_source_rgba(*INK, a)
    pen.w(4.5)
    for k in range(6):
        ang = -0.3 + k * (2 * math.pi / 6) + 0.2 * math.sin(age * 8)
        r0 = 11 + 1.2 * math.sin(age * 20 + k)
        r1 = r0 + 6
        p0 = (EYE_A[0] + math.cos(ang) * r0, EYE_A[1] + math.sin(ang) * r0)
        mid = (EYE_A[0] + math.cos(ang + 0.18) * (r0 + 3), EYE_A[1] + math.sin(ang + 0.18) * (r0 + 3))
        p1 = (EYE_A[0] + math.cos(ang) * r1, EYE_A[1] + math.sin(ang) * r1)
        polyline(ctx, [p0, mid, p1])


def caption(ctx, t):
    cur = None
    for i, line in enumerate(LAY["lines"]):
        if line["t0"] - 0.02 <= t < line["t1"] + 0.25:
            for c in line["chunks"]:
                if c["t"] - 0.02 <= t:
                    cur = c
    if not cur:
        return
    pop = back(seg(t, cur["t"] - 0.02, cur["t"] + 0.12))
    parts = cur["text"].split("*")
    ctx.save()
    ctx.select_font_face(FONT, cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD)
    ctx.set_font_size(88)
    widths = [ctx.text_extents(p).x_advance for p in parts]
    total = sum(widths)
    cx, cy = W / 2, 1570
    ctx.translate(cx, cy)
    s = 0.82 + 0.18 * pop
    ctx.scale(s, s)
    x = -total / 2
    for pass_ in (0, 1):
        xx = x
        for i, (p, w) in enumerate(zip(parts, widths)):
            ctx.move_to(xx, 30)
            ctx.text_path(p)
            if pass_ == 0:
                ctx.set_source_rgb(*PAPER)
                ctx.set_line_width(16)
                ctx.set_line_join(cairo.LINE_JOIN_ROUND)
                ctx.stroke()
            else:
                ctx.set_source_rgb(*(WATER_DK if i % 2 else INK))
                ctx.fill()
            xx += w
    ctx.restore()


def title(ctx, t):
    a = seg(t, L(7, "t1") + 0.5, L(7, "t1") + 1.3)
    if a <= 0:
        return
    ctx.save()
    ctx.select_font_face(FONT, cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD)
    for txt, size, y, k in (("CRYING", 150, 1450, 0), ("IN SPACE", 118, 1590, 1)):
        u = clamp(a * 1.6 - k * 0.5)
        if u <= 0:
            continue
        ctx.set_font_size(size)
        e = ctx.text_extents(txt)
        ctx.move_to(W / 2 - e.x_advance / 2, y - 40 * (1 - eout(u)))
        ctx.text_path(txt)
        ctx.set_source_rgba(*PAPER, ease(u))
        ctx.set_line_width(20)
        ctx.set_line_join(cairo.LINE_JOIN_ROUND)
        ctx.stroke_preserve()
        ctx.set_source_rgba(*(INK if k == 0 else WATER_DK), ease(u))
        ctx.fill()
    ul = eout(seg(a, 0.55, 1.0))
    if ul > 0:
        ctx.set_source_rgb(*WATER)
        ctx.set_line_width(14)
        ctx.set_line_cap(cairo.LINE_CAP_ROUND)
        polyline(ctx, [(W / 2 - 300, 1635), (W / 2 - 300 + 600 * ul, 1635 + 4 * math.sin(ul * 7))])
    ctx.restore()


def render_frame(ctx, paper, t):
    cx, cy, z = camera(t)
    fx, fy, rot = float_offset(t)
    boil = Boil(t, amp=1.2 / max(z / 2.0, 1.0))
    ctx.set_source_surface(paper, 0, 0)
    ctx.paint()
    ctx.save()
    ctx.translate(W / 2, H / 2 - 120)
    ctx.scale(z, z)
    # the camera rides along with the floating astronaut when it is close
    follow = clamp((z - 2.0) / 4.0)
    ctx.translate(-cx - fx * follow, -cy - fy * follow)
    ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    ctx.set_line_join(cairo.LINE_JOIN_ROUND)
    pen = Pen(ctx, z)
    if z < 7:
        draw_station(ctx, pen, boil, t)
    ctx.translate(fx, fy)
    ctx.rotate(rot * (1 - follow))
    wave = seg(t, L(2) + 0.6, L(2) + 1.0) * (1 - seg(t, L(2, "t1") - 0.4, L(2, "t1"))) + \
        seg(t, L(7, "t1") + 0.7, L(7, "t1") + 1.1)
    if z < 9:
        draw_body(ctx, pen, boil, t, wave)
    detail = clamp((z - 4) / 6)
    draw_head(ctx, pen, boil, t, detail)
    draw_gravity_arrow(ctx, pen, t)
    draw_pouch(ctx, pen, boil, t)
    draw_sting(ctx, pen, t)
    ctx.restore()
    # rewind swipes between the three outcomes
    rf = rewind_flash(t)
    if rf > 0:
        ctx.set_source_rgba(*INK, 0.35 * rf)
        for k in range(9):
            y = 200 + k * 190 + 40 * hrand(k, int(t * 30))
            ctx.set_line_width(10)
            polyline(ctx, [(W * (1 - rf) - 200, y), (W * (1 - rf) + 500, y)])
        ctx.set_source_rgba(*PAPER, 0.35 * rf)
        ctx.paint()
    caption(ctx, t)
    title(ctx, t)
    fade = max(1 - seg(t, 0, 0.35), seg(t, DUR - 0.45, DUR))
    if fade > 0:
        ctx.set_source_surface(paper, 0, 0)
        ctx.paint_with_alpha(fade)


_W = {}


def _frame(f):
    if not _W:
        _W["paper"] = make_paper()
        _W["surf"] = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H)
        _W["ctx"] = cairo.Context(_W["surf"])
    render_frame(_W["ctx"], _W["paper"], f / FPS)
    _W["surf"].flush()
    return bytes(_W["surf"].get_data())


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--stills")
    ap.add_argument("--out", default="stills")
    ap.add_argument("--video")
    a = ap.parse_args()
    if a.stills:
        os.makedirs(a.out, exist_ok=True)
        paper = make_paper()
        surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H)
        ctx = cairo.Context(surf)
        for s in a.stills.split(","):
            render_frame(ctx, paper, float(s))
            surf.write_to_png(os.path.join(a.out, f"t{float(s):06.2f}.png"))
        return
    n = int(DUR * FPS)
    cmd = ["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "bgra", "-s", f"{W}x{H}",
           "-r", str(FPS), "-i", "-", "-c:v", "libx264", "-preset", "medium", "-crf", "17",
           "-pix_fmt", "yuv420p", a.video]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    with mp.Pool(os.cpu_count()) as pool:
        for f, data in enumerate(pool.imap(_frame, range(n), chunksize=4)):
            proc.stdin.write(data)
    proc.stdin.close()
    proc.wait()


if __name__ == "__main__":
    main()
