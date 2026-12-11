"""Per-frame direction: for film time t, show the right set, pose every character, place the camera and set the light.
Shots and word times come from ../timing.py so picture, captions and sound stay locked to the narration."""
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(HERE, ".."))
import stage  # noqa: E402
from stage import aim, sun_dir, set_sky, set_emit, only  # noqa: E402
from common import Vector, bpy  # noqa: E402
import timing  # noqa: E402
from timing import T, clamp, lerp, seg, ease, eout, back  # noqa: E402
from sets_a import SETX  # noqa: E402

S = {}
HIDE = (0, 0, -50)


def face(dx, dy):
    """yaw that turns a character's +y front towards the direction (dx, dy)"""
    return math.atan2(-dx, dy)


def L(*v):
    return Vector(v)


def wpos(ob):
    bpy.context.view_layer.update()
    return ob.matrix_world.translation.copy()


def mix3(a, b, u):
    return Vector(a).lerp(Vector(b), u)


def path(t, keys):
    """keys: [(t, value)], value a number or a tuple; eased between keys"""
    if t <= keys[0][0]:
        return keys[0][1]
    for (t0, v0), (t1, v1) in zip(keys, keys[1:]):
        if t < t1:
            u = ease(seg(t, t0, t1))
            if isinstance(v0, (tuple, list, Vector)):
                return tuple(lerp(a, b, u) for a, b in zip(v0, v1))
            return lerp(v0, v1, u)
    return keys[-1][1]


def build():
    import sets_a
    import sets_b
    sc, sky, sun, cam = stage.setup()
    S.update(sc=sc, sky=sky, sun=sun, cam=cam)
    S["farm"] = sets_a.build_farm(); S["xray"] = sets_a.build_xray(); S["kitchen"] = sets_a.build_kitchen()
    S["road"] = sets_b.build_road(); S["tent"] = sets_b.build_tent(); S["desk"] = sets_b.build_desk()
    S["motel"] = sets_b.build_motel(); S["room"] = sets_b.build_room(); S["fest"] = sets_b.build_fest()
    return S


# ------------------------------------------------------------------ farm
def farm(t, name, t0, t1):
    X = SETX["farm"]; R = S["farm"]; cam = S["cam"]; sun = S["sun"]; sky = S["sky"]
    mk, hen, fa = R["mike"], R["hen"], R["farmer"]
    for k, h in enumerate(R["hens"]):
        hx, hy = [(4.6, -5.2), (5.6, -6.6), (1.8, -8.4)][k]
        h.pose(t, at=(X + hx + 0.3 * math.sin(t * 0.4 + k), hy + 0.2 * math.cos(t * 0.5 + k), 0), yaw=1.5 * math.sin(t * 0.3 + k * 2),
               peck=clamp(math.sin(t * 2.2 + k * 1.7) * 2 - 0.6), speed=0.0)
    R["spot"].data.energy = 0
    set_emit(R["winmat"], 0.0)
    R["mug"].location = HIDE
    R["blockaxe"].location = (X - 2.55, -5.0, 0.5); R["blockaxe"].rotation_euler = (0.4, 0.5, 0.3)
    hen.root.location = HIDE; mk.root.location = HIDE; fa.root.location = HIDE
    R["axe"].location = (0, 0, 0); R["axe"].rotation_euler = (0, 0, 0)
    R["axe"].hide_render = False
    for ch in R["axe"].children:
        ch.hide_render = False

    if name in ("hook", "strut"):
        sun_dir(sun, 150, 38, 3.2); set_sky(sky, "#f6e7c8", "#5aa8e0")
        if name == "hook":
            # Mike struts straight at a low camera; the camera backs away with him, then he stops and puffs up
            u = seg(t, 0, 2.3)
            y = lerp(-6.2, -3.4, u)
            sp = 1.0 if t < 2.3 else lerp(1.0, 0.0, seg(t, 2.3, 2.6))
            mk.pose(t, at=(X + 0.6, y, 0), yaw=0.0, speed=sp, puff=1.0 + 0.12 * back(seg(t, 2.35, 2.8)), flap=0.8 * seg(t, 2.4, 2.5) * (1 - seg(t, 2.8, 3.0)))
            cz = lerp(0.32, 0.42, u)
            aim(cam, (X + 0.6 + lerp(1.5, 1.0, ease(seg(t, 0, 3))), y + lerp(1.9, 1.3, ease(seg(t, 0, 3))), cz), (X + 0.55, y, 0.48), lens=28)
        else:
            # a side-on travelling shot across the yard past the coop, the hens scatter
            u = seg(t, t0, t1)
            x = lerp(-0.8, 3.0, u)
            mk.pose(t, at=(X + x, -4.2, 0), yaw=face(1, 0), speed=0.9)
            aim(cam, (X + x - 0.3 + 0.8 * u, -1.9 + 0.3 * u, 0.6 + 0.5 * u), (X + x + 0.4, -4.5, 0.55), lens=lerp(36, 30, u))
    elif name == "dusk":
        # golden hour: crane down from above the yard, mesas behind; Lloyd walks out and picks up a white chicken
        sun_dir(sun, 250, 12, 2.6, (1, 0.78, 0.55)); set_sky(sky, "#ffb070", "#6a78c0")
        set_emit(R["winmat"], 1.6)
        # both hands carry the hen here: the axe is already waiting on the block, so it is not in his hand
        R["axe"].location = HIDE
        hx, hy = 2.6, -5.6
        tp = T["picked"]
        # Lloyd: porch -> hen -> crouch, lift -> walks toward the chopping block
        if t < tp:
            u = seg(t, T["lloyd"] - 0.6, tp)
            p = mix3((X + 7.0, -10.4, 0), (X + hx + 0.55, hy - 0.05, 0), u)
            fa.pose(t, at=p, yaw=face(-1, 1), walk=1.0 if 0 < u < 1 else 0.0, expr="neutral")
        else:
            cr = clamp(math.sin(math.pi * seg(t, tp, tp + 0.9)) * 1.2)
            u2 = seg(t, tp + 0.9, t1)
            p = mix3((X + hx + 0.55, hy - 0.05, 0), (X + 0.4, -5.2, 0), u2)
            yaw = face(-1, 1) if u2 <= 0 else face(-1, 0)
            held = (1.6, 0.25, -0.3)
            fa.pose(t, at=p, yaw=yaw, walk=1.0 if 0 < u2 < 1 else 0.0, crouch=cr, arms=[held, held], expr="smile", head=(0.25 * cr, 0, 0))
        if t < tp + 0.45:
            hen.pose(t, at=(X + hx, hy, 0), yaw=face(1, 0.3), peck=clamp(math.sin(t * 2.5) * 2 - 0.3), speed=0)
        else:
            bpy.context.view_layer.update()
            g = (fa.grip(0).matrix_world.translation + fa.grip(1).matrix_world.translation) / 2
            hen.pose(t, at=(g.x, g.y, g.z - 0.35), yaw=fa.root.rotation_euler.z, flap=0.6 * (1 - seg(t, tp + 0.5, tp + 1.4)), speed=0)
        u = ease(seg(t, t0, T["lloyd"] + 0.4))
        cp = mix3((X + 3.0, 16.0, 11.0), (X + 4.8, -1.8, 1.9), u)
        tg = mix3((X + 0.0, -14, 2.5), (X + 3.6, -6.4, 0.9), u)
        if t > tp + 0.6:
            tg = mix3(tg, Vector(fa.root.location) + L(0, 0, 1.0), ease(seg(t, tp + 0.6, tp + 1.4)))
        aim(cam, tuple(cp), tuple(tg), lens=lerp(30, 34, u))
    elif name == "shadow":
        # only shadows: Lloyd raises the axe, it falls on the stroke of "axe" (block hidden by the shot, nothing shown)
        sun_dir(sun, 250, 6, 0.15, (1, 0.6, 0.4)); set_sky(sky, "#c86a4a", "#2a3060")
        set_emit(R["winmat"], 2.0)
        R["spot"].data.energy = 9000
        R["blockaxe"].location = HIDE
        lift = ease(seg(t, t0, T["axe"] - 0.25))
        down = eout(seg(t, T["axe"] - 0.12, T["axe"] + 0.02))
        sx = lerp(0.2, 3.0, lift) - 2.3 * down
        fa.pose(t, at=(X - 1.9, -5.25, 0), yaw=face(-1, 0), arms=[(sx, 0.15, 0.2), (sx, 0.15, 0.2)], lean=0.25 * down, expr="worried")
        if t < T["axe"]:
            hen.pose(t, at=(X - 2.75, -5.2, 0.5), yaw=face(1, 0), sit=1.0)
        else:
            mk.pose(t, at=(X - 2.75, -5.2, 0.5), yaw=face(1, 0), sit=1.0 - seg(t, T["axe"] + 0.3, t1), shake=1.0)
        R["axe"].rotation_euler = (math.pi, 0, 0)
        shake = 0.04 * math.exp(-10 * max(0.0, t - T["axe"])) * (t > T["axe"])
        aim(cam, (X + 0.6 + shake * math.sin(t * 90), -2.0, 1.6), (X - 4.0, -5.7, 2.0), lens=28)
    elif name == "shock":
        # comedy beat: the chicken shakes it off, flaps and hops down; Lloyd's jaw drops
        sun_dir(sun, 250, 6, 1.4, (1, 0.6, 0.4)); set_sky(sky, "#c86a4a", "#2a3060")
        set_emit(R["winmat"], 2.0)
        R["spot"].data.energy = 300
        R["blockaxe"].location = HIDE
        hop = seg(t, T["die"] + 0.2, T["die"] + 0.65)
        y = 0.5 * (1 - hop) + 0.35 * math.sin(math.pi * hop)
        x = lerp(-2.7, -1.95, hop)
        wk = seg(t, T["die"] + 0.65, t1)
        mk.pose(t, at=(X + x + 0.6 * wk, -5.0 + 0.9 * wk, y), yaw=face(0.6, 1) if hop > 0 else face(1, 0.6), speed=0.9 * (wk > 0),
                flap=1.0 if t > T["die"] - 0.15 and wk == 0 else 0.0, shake=1.0 - seg(t, t0, t0 + 0.5), puff=1 + 0.1 * back(seg(t, T["die"] - 0.2, T["die"] + 0.2)))
        fa.pose(t, at=(X - 1.15, -5.9, 0), yaw=face(-0.6, 1), arms=[(0.3, 0.2, 0.3), (0.9, 0.15, 0.6)], expr="shock",
                lean=-0.15 * eout(seg(t, t0, t0 + 0.3)), head=(-0.1, 0.0, 0.0), look=(-0.6, -0.3))
        R["axe"].rotation_euler = (math.pi, 0, 0)
        aim(cam, (X - 0.6, -1.6, 1.25), (X - 1.8, -5.4, 1.0 - 0.15 * seg(t, T["die"], t1)), lens=lerp(26, 29, seg(t, t0, t1)))
    elif name == "morning":
        # sunrise; Mike walks the yard, trying to peck. Lloyd steps out with his coffee and drops it.
        sun_dir(sun, 80, 14, 2.8, (1, 0.88, 0.72)); set_sky(sky, "#ffd0b0", "#8ab8e8")
        set_emit(R["winmat"], 0.6)
        R["axe"].location = HIDE
        for ch in R["axe"].children:
            ch.hide_render = True
        tsw = T["walking"] + 0.3
        if t < tsw + 0.4:
            # close and low: Mike pecking at the dirt
            u = seg(t, t0, tsw + 0.4)
            mk.pose(t, at=(X + 2.2 + 0.6 * u, -4.4, 0), yaw=face(1, 0.2), speed=0.5 * (math.sin(t * 2) > -0.3),
                    peck=clamp(math.sin(t * 6.0) * 1.5 - 0.3))
            aim(cam, (X + 3.7, -2.6, 0.45), (X + 2.6 + 0.4 * u, -4.4, 0.35), lens=30)
        else:
            mk.pose(t, at=(X + 6.0, -8.0, 0), yaw=face(1, -2.6), peck=clamp(math.sin((t - tsw) * 6.5) * 1.6 - 0.2), speed=0)
            drop = seg(t, T["peck"], T["peck"] + 0.4)
            fa.pose(t, at=(X + 7.0, -10.6, 0.25), yaw=face(-1, 2.6), arms=[None, (1.3 - 0.9 * drop, 0.1, 1.0 - 0.6 * drop)],
                    expr="shock" if t > T["peck"] - 0.2 else "neutral", look=(-0.4, -0.4), lean=-0.1 * drop)
            bpy.context.view_layer.update()
            g = fa.grip(1).matrix_world.translation
            if drop <= 0:
                R["mug"].location = (g.x, g.y, g.z - 0.06)
                R["mug"].rotation_euler = (0, 0, 0)
            else:
                ff = seg(t, T["peck"], T["peck"] + 0.45)
                R["mug"].location = (g.x, g.y + 0.1 * ff, max(0.27, g.z - 0.06 - 4.9 * (ff * 0.45) ** 2))
                R["mug"].rotation_euler = (2.2 * ff, 0, 0.8 * ff)
            # over Mike's shoulder towards the porch, then a quick push on Lloyd
            push = ease(seg(t, T["peck"] - 0.3, T["peck"] + 0.2))
            aim(cam, tuple(mix3((X + 6.0, -5.4, 0.8), (X + 6.4, -6.2, 1.35), push)), tuple(mix3((X + 6.8, -10.4, 1.1), (X + 7.0, -10.6, 1.95), push)),
                lens=lerp(32, 31, push))


# ------------------------------------------------------------------ x-ray
def xray(t, t0, t1):
    X = SETX["xray"]; R = S["xray"]; cam = S["cam"]
    set_sky(S["sky"], "#050a1a", "#050a1a", 0.0); sun_dir(S["sun"], 160, 40, 2.0, (0.7, 0.85, 1.0))
    mk = R["mike"]
    walk = seg(t, T["walking2"] - 0.1, T["walking2"] + 0.2)
    mk.pose(t, at=(X, 0, 0), yaw=0.35 * math.sin(t * 0.3), speed=0.7 * walk, phase=t * 9)
    pulse = lambda a: seg(t, a - 0.05, a + 0.25) * (0.75 + 0.25 * math.sin(t * 9))  # noqa: E731
    set_emit(R["jug"].data.materials[0], 0.4 + 3.5 * pulse(T["jugular"]))
    set_emit(R["stem"].data.materials[0], 0.4 + 4.5 * pulse(T["brain"]))
    cut = seg(t, T["jugular"] + 0.3, T["jugular"] + 0.6) * (1 - seg(t, T["brain"] - 0.3, T["brain"]))
    R["cut"].scale = (cut, cut, cut)
    br = 1 + 0.15 * math.sin(t * 5)
    for lg in R["lungs"]:
        lg.scale = (br, br, br) if t > T["breathing"] else (0.6, 0.6, 0.6)
    set_emit(R["lungs"][0].data.materials[0], 3.0 * seg(t, T["breathing"] - 0.05, T["breathing"] + 0.2))
    hb = 1 + 0.25 * max(0.0, math.sin(t * 9)) ** 8
    R["heart"].scale = (hb, hb, hb)
    set_emit(R["heart"].data.materials[0], 0.3 + 4.0 * seg(t, T["heartbeat"] - 0.05, T["heartbeat"] + 0.2))
    set_emit(R["legglow"][0].data.materials[0], 0.2 + 3.5 * walk)
    # camera: close on the neck for the jugular and brain stem, then pull back to the whole bird
    near = (X + 0.35, 0.95, 0.95); neart = (X, 0.12, 0.62)
    far = (X + 0.9, 1.9, 0.75); fart = (X, 0.0, 0.42)
    u = ease(seg(t, T["thats"] - 0.4, T["breathing"]))
    orb = 0.25 * math.sin(t * 0.35)
    p = mix3(near, far, u)
    p = Vector((X + (p.x - X) * math.cos(orb) - p.y * math.sin(orb), (p.x - X) * math.sin(orb) + p.y * math.cos(orb), p.z))
    st = ease(seg(t, t0, t0 + 1.2))
    p = mix3((X + 0.6, 2.6, 1.1), p, st)
    aim(cam, tuple(p), tuple(mix3(neart, fart, u)), lens=lerp(40, 34, u))


# ------------------------------------------------------------------ kitchen
def kitchen(t, name, t0, t1):
    X = SETX["kitchen"]; R = S["kitchen"]; cam = S["cam"]
    set_sky(S["sky"], "#f6e7c8", "#f6e7c8", 0.6); sun_dir(S["sun"], 200, 35, 2.8, (1, 0.93, 0.8))
    mk, fa = R["mike"], R["farmer"]
    R["drop"].location = HIDE; R["tag"].location = HIDE
    fa.root.location = HIDE
    R["dropper"].location = HIDE
    top = 0.81
    if name == "feed":
        mk.pose(t, at=(X - 0.25, -0.5, top), yaw=face(-1, 0.25), shake=0.0, puff=0.95)
        fa.pose(t, at=(X - 1.3, -0.4, 0), yaw=face(1, -0.15), sit=1.0, arms=[(0.6, 0.15, 0.6), (1.45, 0.05, 0.75)], expr="smile",
                look=(0.5, -0.4), head=(0.15, 0, 0))
        bpy.context.view_layer.update()
        g = fa.grip(1).matrix_world.translation
        nk = mk.top.matrix_world.translation
        R["dropper"].location = (nk.x + 0.02, nk.y, nk.z + 0.36)
        R["dropper"].rotation_euler = (0, 0.15, 0)
        # Lloyd's hand is on the bulb: point the arm at it (cheat the reach)
        sq = 0.5 + 0.5 * math.sin(t * 5)
        R["dropper"].scale = (1, 1, 1)
        ph = (t * 5 / (2 * math.pi)) % 1
        if ph < 0.4:
            R["drop"].location = (nk.x + 0.02, nk.y, nk.z + 0.16 - 0.5 * ph)
        _ = g, sq
        u = seg(t, t0, t1)
        aim(cam, (X + 0.55 - 0.2 * u, 1.05 - 0.15 * u, 1.35), (X - 0.45, -0.5, 1.15), lens=lerp(30, 34, u))
    elif name == "named":
        mk.pose(t, at=(X - 0.25, -0.5, top), yaw=face(0, 1), puff=1.0 + 0.12 * back(seg(t, T["mike"], T["mike"] + 0.35)),
                flap=0.7 * seg(t, T["mike"], T["mike"] + 0.1) * (1 - seg(t, T["mike"] + 0.5, T["mike"] + 0.7)))
        bpy.context.view_layer.update()
        nk = mk.neck.matrix_world.translation
        dn = eout(seg(t, t0 + 0.1, T["mike"]))
        R["tag"].location = (nk.x, nk.y + 0.2, nk.z + 0.45 * (1 - dn) + 0.06)
        R["tag"].rotation_euler = (0, 0.15 * math.sin(t * 7) * (1 - seg(t, T["mike"], t1)), 0)
        aim(cam, (X - 0.1, 1.15, 1.2), (X - 0.25, -0.5, 1.1), lens=lerp(34, 38, seg(t, t0, t1)))
    elif name == "scale":
        g = ease(seg(t, T["two"] + 0.2, T["eight"] + 0.2))
        wt = lerp(2.5, 8.0, g)
        sc = R["scale"].location
        mk.pose(t, at=(sc.x, sc.y, sc.z + 0.455), yaw=face(-0.3, 1), puff=lerp(0.75, 1.15, g) + 0.03 * math.sin(t * 3),
                flap=0.6 * seg(t, T["eight"], T["eight"] + 0.1) * (1 - seg(t, T["eight"] + 0.6, T["eight"] + 0.8)))
        R["needle"].rotation_euler = (0, -math.radians((wt - 5) * 27) + 0.02 * math.sin(t * 20) * (0 < g < 1), 0)
        R["tag"].location = HIDE
        if t < T["two"] - 0.2:
            # Mike hops up onto the scale
            u = ease(seg(t, T["two"] - 0.9, T["two"] - 0.25))
            aim(cam, (X + 0.6, 1.6, 1.5), (X - 0.05, -0.55, 1.1), lens=30)
            mk.root.location = (lerp(X - 0.35, sc.x, u), sc.y, top + (sc.z + 0.455 - top) * u + 0.25 * math.sin(math.pi * u))
        else:
            u = ease(seg(t, T["two"] - 0.2, T["two"] + 0.4))
            up = ease(seg(t, T["eight"] - 0.4, T["eight"] + 0.4))
            cp = mix3((X + 0.6, 1.6, 1.5), (sc.x + 0.05, sc.y + 0.75, sc.z + 0.3), u)
            cp = mix3(cp, (sc.x + 0.35, sc.y + 1.45, sc.z + 0.6), up)
            tg = mix3((X - 0.05, -0.55, 1.1), (sc.x, sc.y + 0.19, sc.z + 0.23), u)
            tg = mix3(tg, (sc.x, sc.y, sc.z + 0.65), up)
            aim(cam, tuple(cp), tuple(tg), lens=lerp(32, 38, u))


# ------------------------------------------------------------------ road
def road(t, t0, t1):
    X = SETX["road"]; R = S["road"]; cam = S["cam"]
    set_sky(S["sky"], "#ffe2b0", "#4a9ae0"); sun_dir(S["sun"], 220, 30, 3.2)
    R["farmer"].root.location = HIDE
    y = (t - t0) * 14.0 - 10
    tr = R["truck"]
    tr.location = (X + 1.8, y, 0.03 * math.sin(t * 13)); tr.rotation_euler = (0.005 * math.sin(t * 9), 0, 0)
    for w in R["wheels"]:
        w.rotation_euler = (-(t - t0) * 14.0 / 0.42, 0, 0)
    # Mike rides on the cab roof like a hood ornament, wings out in the wind
    mk = R["mike"]
    bpy.context.view_layer.update()
    mk.pose(t, at=(X + 1.8, y + 0.25, 2.0 + 0.03 * math.sin(t * 13)), yaw=0, flap=0.35 + 0.15 * math.sin(t * 3), lean=-0.1, puff=1.0)
    u = seg(t, t0, t1)
    aim(cam, (X - 3.2 + 1.2 * u, y + lerp(6.5, 1.8, ease(u)), lerp(1.4, 2.6, u)), (X + 1.8, y - 0.5, 1.6), lens=lerp(26, 30, u))


# ------------------------------------------------------------------ tent
def tent(t, name, t0, t1):
    X = SETX["tent"]; R = S["tent"]; cam = S["cam"]
    mk, fa = R["mike"], R["farmer"]
    for c in R["coins"]:
        c.location = HIDE
    if name == "tent":
        set_sky(S["sky"], "#ffb880", "#5a6ab0"); sun_dir(S["sun"], 240, 18, 2.6, (1, 0.82, 0.62))
        for k, b in enumerate(R["lights"]):
            set_emit(b.data.materials[0], 2.5 + 1.0 * math.sin(t * 6 + k))
        R["spot"].data.energy = 0
        R["dropper"].location = HIDE
        mk.pose(t, at=(X, -3.3, 1.36), yaw=0.4 * math.sin(t * 0.9), puff=1.05, peck=0.0, flap=0.6 * (math.sin(t * 1.7) > 0.85), speed=0.0)
        fa.pose(t, at=(X - 1.4, -3.4, 0.9), yaw=face(0.5, 1), arms=[None, (2.4, 0.5, 0.3)], expr="grin")
        for k, p in enumerate(R["crowd"]):
            base = (X + 2.6 - k * 0.15 + 0.35 * (k % 2), -0.9 + k * 1.05)
            step = clamp(t - t0 - 0.25 * k, 0, 9)
            p.pose(t, at=(base[0], base[1] - 0.25 * seg(step, 0, 0.6), 0), yaw=face(-0.3 - 0.1 * k, -1), walk=0.0,
                   expr=["smile", "shock", "grin", "smile", "shock", "grin", "smile"][k], look=(0, 0.4))
        # coins drop into the box on "25 cents"
        bpy.context.view_layer.update()
        cb = R["coinbox"].location
        for k, c in enumerate(R["coins"]):
            ta = T["cents"] - 0.25 + k * 0.32
            if t > ta:
                f = seg(t, ta, ta + 0.35)
                c.location = (cb.x + 0.02 * k - 0.05, cb.y, cb.z + 0.8 * (1 - f) ** 2 + 0.11 + 0.012 * k * (f >= 1))
                c.rotation_euler = (6 * (1 - f), 0, k)
        u = seg(t, t0, t1)
        if t < T["cents"] - 0.4:
            aim(cam, (X + 1.2 - 1.0 * u, 4.6 - 1.2 * u, 1.65), (X, -3.3, 2.0), lens=26)
        else:
            v = ease(seg(t, T["cents"] - 0.4, T["cents"]))
            aim(cam, tuple(mix3((X + 0.5, 3.6, 1.65), (X + 0.9, 2.6, 1.8), v)), tuple(mix3((X, -3.3, 2.0), (X + 1.6, -2.6, 1.5), v)),
                lens=lerp(28, 30, v))
    else:   # "dropper": the empty stage at night, one work light on the eyedropper left on the pedestal
        set_sky(S["sky"], "#141a30", "#05060f", 1.0); sun_dir(S["sun"], 240, 30, 0.25, (0.55, 0.65, 1.0))
        for k, b in enumerate(R["lights"]):
            set_emit(b.data.materials[0], 0.0)
        R["spot"].data.energy = 260
        mk.root.location = HIDE; fa.root.location = HIDE
        for p in R["crowd"]:
            p.root.location = HIDE
        R["dropper"].location = (X + 0.05, -3.3, 1.4); R["dropper"].rotation_euler = (0, math.pi / 2 - 0.08, 0.5)
        u = ease(seg(t, t0, t1))
        aim(cam, tuple(mix3((X + 1.6, 2.4, 2.1), (X + 0.9, -1.5, 2.4), u)), tuple(mix3((X, -3.3, 1.9), (X + 0.05, -3.3, 1.42), u)),
            lens=lerp(30, 34, u))


# ------------------------------------------------------------------ desk
def desk(t, name, t0, t1):
    X = SETX["desk"]; R = S["desk"]; cam = S["cam"]
    set_sky(S["sky"], "#f6e7c8", "#f6e7c8", 0.6); sun_dir(S["sun"], 200, 55, 3.0, (1, 0.93, 0.8))
    if name == "magazine":
        R["cert"].location = HIDE
        u = eout(seg(t, t0, t0 + 0.45))
        R["mag"].location = (X - 0.05 + 0.9 * (1 - u), 0.05 - 0.4 * (1 - u), 0.03); R["mag"].rotation_euler = (0, 0, 0.12 - 0.6 * (1 - u))
        aim(cam, (X - 0.05, 0.02, lerp(1.35, 1.15, seg(t, t0, t1))), (X - 0.05, 0.05, 0), lens=35)
        R["stamp"].location = HIDE
    else:
        R["mag"].location = (X - 0.6, 0.35, 0.02); R["mag"].rotation_euler = (0, 0, 0.35)
        u = eout(seg(t, t0, t0 + 0.4))
        R["cert"].location = (X + 0.15 - 0.8 * (1 - u), 0.0 + 0.3 * (1 - u), 0.04); R["cert"].rotation_euler = (0, 0, -0.06 + 0.5 * (1 - u))
        ts = T["tenk"]
        d = seg(t, ts - 0.35, ts - 0.05); up = seg(t, ts + 0.15, ts + 0.5)
        h = 0.6 * (1 - eout(d)) + 0.55 * ease(up)
        R["stamp"].location = (X + 0.15 + 0.12, -0.25 + 0.0, 0.05 + h); R["stamp"].rotation_euler = (0, 0, 0.12)
        R["mark"].scale = (1, 1, 1) if t > ts - 0.05 else (0, 0, 0)
        sh = 0.012 * math.exp(-12 * max(0.0, t - ts)) * (t > ts - 0.05)
        aim(cam, (X + 0.15 + sh * math.sin(t * 80), 0.0, lerp(1.45, 1.25, seg(t, t0, t1))), (X + 0.15, 0.02, 0), lens=35)


# ------------------------------------------------------------------ motel / room
def motel(t, t0, t1):
    X = SETX["motel"]; R = S["motel"]; cam = S["cam"]
    set_sky(S["sky"], "#2a2050", "#05061a", 1.0); sun_dir(S["sun"], 200, 35, 0.35, (0.55, 0.65, 1.0))
    fl = 0.0 if (int(t * 7) % 11 == 3) else 1.0
    set_emit(R["neonmat"], 6.0 * fl)
    tr = R["truck"]; tr.location = (X + 4.5, -3.0, 0); tr.rotation_euler = (0, 0, math.pi / 2 + 0.2)
    u = ease(seg(t, t0, t1))
    aim(cam, tuple(mix3((X - 3.0, 16, 2.5), (X - 0.5, 6.5, 2.0), u)), tuple(mix3((X + 5.0, -6, 4.5), (X + 6.0, -5, 3.8), u)), lens=24)


def room(t, t0, t1):
    X = SETX["room"]; R = S["room"]; cam = S["cam"]
    set_sky(S["sky"], "#05060f", "#05060f", 0.0); sun_dir(S["sun"], 200, 35, 0.0)
    fl = 0.7 + 0.3 * (int(t * 9) % 5 != 0)
    R["neonl"].data.energy = 160 * fl
    on = seg(t, T["night"] - 0.1, T["night"] + 0.05)
    R["lampl"].data.energy = 70 * on
    set_emit(R["lamp"].data.materials[0], 3.0 * on)
    mk, fa = R["mike"], R["farmer"]
    mk.pose(t, at=(X + 1.2, 0.3, 0.47), yaw=face(-1, 0.4), shake=1.0 * (t < T["night"] + 0.6), flap=0.8 * (math.sin(t * 3) > 0.3) * (t < T["night"] + 0.6),
            sit=0.0, peck=0.25)
    wake = seg(t, T["choked"] + 0.4, T["choked"] + 0.8)
    fa.pose(t, at=(X - 0.6, -1.4, 0.15 + 0.35 * wake), yaw=face(1, 0) if wake < 0.5 else face(1, 0.6), sit=1.0, lean=lerp(-1.45, -0.1, eout(wake)),
            expr="sleep" if wake < 0.3 else "shock", arms=[(0.3, 0.2, 0.3), (0.5 + 1.0 * wake, 0.15, 0.5)])
    R["blanket"].location = (X - 0.25 + 0.2 * wake, -1.4, 0.7)
    u = ease(seg(t, t0, t1))
    aim(cam, tuple(mix3((X + 0.4, 2.6, 1.6), (X + 0.3, 1.8, 1.25), u)), (X + 0.4, -0.6, 0.75), lens=26)


# ------------------------------------------------------------------ fest
def fest(t, name, t0, t1):
    X = SETX["fest"]; R = S["fest"]; cam = S["cam"]
    mk, st = R["mike"], R["statue"]
    st.pose(0, at=(X, 12, 1.8), yaw=face(0, -1), puff=2.4, flap=0.0)
    st.wings[0].rotation_euler = (0, -0.9, -0.2); st.wings[1].rotation_euler = (0, 0.9, 0.2)
    for k, b in enumerate(R["balloons"]):
        rise = max(0.0, t - T["festival"] + 0.2 - k * 0.12) * 1.6
        b.location.z = 0.8 + (k % 3) * 0.4 + rise + 0.1 * math.sin(t * 2 + k)
    for k, f in enumerate(R["bunting"]):
        f.rotation_euler = (math.pi + 0.15 * math.sin(t * 4 + k * 0.7), 0, 0)
    mk.root.location = HIDE
    if name == "fest":
        set_sky(S["sky"], "#fff0c8", "#4aa0e8"); sun_dir(S["sun"], 160, 40, 3.2)
        for k, p in enumerate(R["crowd"]):
            if k < 3 or k in (9, 10):
                sp = 3.2 + 0.3 * k
                y = -24 + ((t - t0) * sp + k * 2.7) % 30
                p.pose(t, at=(X - 2.4 + (k % 3) * 1.6, y, 0), yaw=0.0, walk=1.0, phase=t * 11 + k, arms=[(0.8 * math.sin(t * 11 + k), 0.2, 1.4), (-0.8 * math.sin(t * 11 + k), 0.2, 1.4)],
                       expr="grin", lean=0.15)
            else:
                side = 1 if k % 2 else -1
                p.pose(t, at=(X + side * 4.2, -10 + k * 1.6, 0), yaw=face(-side, 0), expr=["smile", "grin"][k % 2],
                       arms=[(2.6 + 0.3 * math.sin(t * 7 + k), 0.4, 0.4), (2.6 + 0.3 * math.cos(t * 7 + k), 0.4, 0.4)] if k % 3 == 0 else None)
        u = ease(seg(t, t0, t1))
        aim(cam, tuple(mix3((X + 1.0, -26, 1.4), (X + 0.6, -21, 6.5), u)), tuple(mix3((X, -14, 1.6), (X, 0, 3.0), u)), lens=lerp(26, 24, u))
    else:
        set_sky(S["sky"], "#ffb070", "#5a68b8"); sun_dir(S["sun"], 250, 15, 2.8, (1, 0.8, 0.58))
        for p in R["crowd"]:
            p.root.location = HIDE
        if name == "end":
            # the live (cartoon) Mike struts in under his statue and flaps
            u = seg(t, t0, t0 + 1.6)
            mk.pose(t, at=(X + lerp(-0.4, 1.7, u), 8.4, 0), yaw=face(1, -0.6) if u < 1 else face(0, -1), speed=1.0 if u < 1 else 0.0,
                    flap=0.9 * (t > t0 + 1.8) * (math.sin(t * 2.2) > 0), puff=1.2)
        a = lerp(-0.5, 0.35, ease(seg(t, t0, t1))) if name == "legend" else lerp(0.35, 0.55, seg(t, t0, t1))
        if name == "legend":
            aim(cam, (X + 5.2 * math.sin(a), 12 - 5.2 * math.cos(a), 0.9), (X, 11.4, 2.9), lens=26)
        else:
            # pulled back so the live Mike stands whole in the lower third, his statue above him
            aim(cam, (X + 6.6 * math.sin(a), 12 - 6.6 * math.cos(a), 1.1), (X + 0.15, 10.9, 1.55), lens=27)


def apply(t):
    i, (t0, t1, setn, name) = timing.shot_at(t)
    only(setn)
    S["sc"].view_settings.exposure = {"shadow": -0.4, "shock": -0.2, "motel": -0.9, "room": -0.8, "dropper": -1.4}.get(name, 0.0)
    if setn == "farm":
        farm(t, name, t0, t1)
    elif setn == "xray":
        xray(t, t0, t1)
    elif setn == "kitchen":
        kitchen(t, name, t0, t1)
    elif setn == "road":
        road(t, t0, t1)
    elif setn == "tent":
        tent(t, name, t0, t1)
    elif setn == "desk":
        desk(t, name, t0, t1)
    elif setn == "motel":
        motel(t, t0, t1)
    elif setn == "room":
        room(t, t0, t1)
    elif setn == "fest":
        fest(t, name, t0, t1)
    return i, name
