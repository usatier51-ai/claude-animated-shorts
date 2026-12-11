"""Characters built from simple shapes on pivot empties (posed per frame): Mike the rooster (with or without a head),
the farmer and the crowd (one Person class with outfits), plus hand props."""
from common import *  # noqa: F401,F403
from common import prim, empty, toon, Vector, math, curve_tube, glow

INK = 0.012


class Rooster:
    def __init__(self, name, head=False, col="#f3ede0", c=None, ink=INK):
        W, CR = toon(name + "_w", col, 0.62), toon("comb", "#d8322a", 0.55)
        tan = toon(name + "_tan", "#c98f4a", 0.6)
        Y = toon("leg", "#f0b52e", 0.6)
        self.root = empty(name, c=c)
        self.body = empty(name + "_body", (0, 0, 0.32), parent=self.root, c=c)
        b = self.body
        prim("sphere", name + "_torso", (0.34, 0.46, 0.33), (0, -0.01, 0), mat=W, parent=b, ink=ink, c=c)
        prim("sphere", name + "_breast", (0.27, 0.22, 0.27), (0, 0.15, 0.04), mat=W, parent=b, ink=ink, c=c)
        # tail: a fan of curved feathers sweeping up and back
        self.tail = empty(name + "_tailp", (0, -0.19, 0.06), parent=b, c=c)
        for k in range(5):
            a = (k - 2) * 0.22
            f = prim("sphere", f"{name}_tail{k}", (0.07, 0.1, 0.34), (math.sin(a) * 0.05, -0.04, 0.12), (-0.55, a * 0.9, 0),
                     mat=tan if k in (0, 4) else W, parent=self.tail, ink=ink, c=c)
            f.rotation_euler = (-0.6 - 0.08 * abs(k - 2), 0, a)
        self.wings = []
        for s in (-1, 1):
            p = empty(f"{name}_wingp{s}", (s * 0.15, 0.06, 0.06), parent=b, c=c)
            prim("sphere", f"{name}_wing{s}", (0.07, 0.32, 0.19), (s * 0.02, -0.12, -0.03), (0.15, 0, 0), mat=W, parent=p, ink=ink, c=c)
            prim("sphere", f"{name}_wtip{s}", (0.05, 0.12, 0.1), (s * 0.03, -0.26, -0.02), mat=tan, parent=p, ink=0, c=c)
            self.wings.append(p)
        # neck: a feathered column that ends in a rounded, feathered stump (no head)
        self.neck = empty(name + "_neckp", (0, 0.14, 0.1), parent=b, c=c)
        prim("cone", name + "_neck", (0.15, 0.15, 0.24), (0, 0.02, 0.1), (0.25, 0, 0), mat=W, parent=self.neck, ink=ink, r2=0.36, c=c)
        self.top = empty(name + "_top", (0, 0.05, 0.22), parent=self.neck, c=c)
        self.headp = None
        if head:
            h = self.headp = empty(name + "_head", (0, 0, 0.02), parent=self.top, c=c)
            prim("sphere", name + "_hd", (0.13, 0.15, 0.13), (0, 0.02, 0.04), mat=W, parent=h, ink=ink, c=c)
            prim("cone", name + "_beak", (0.05, 0.05, 0.08), (0, 0.11, 0.03), (-math.pi / 2, 0, 0), mat=Y, parent=h, ink=ink, c=c)
            for k in range(3):
                prim("sphere", f"{name}_comb{k}", (0.035, 0.06, 0.07), (0, 0.04 - k * 0.04, 0.12 + 0.01 * (k == 1)), mat=CR, parent=h, ink=ink, c=c)
            prim("sphere", name + "_wat", (0.04, 0.04, 0.07), (0, 0.08, -0.03), mat=CR, parent=h, ink=ink, c=c)
            for s in (-1, 1):
                prim("sphere", f"{name}_eye{s}", (0.03, 0.03, 0.035), (s * 0.06, 0.05, 0.06), mat=toon("pupil", "#141414", 0.9), parent=h, c=c)
        else:
            # the stump: a soft feathered cap (cartoon, nothing graphic)
            prim("sphere", name + "_cap", (0.13, 0.12, 0.08), (0, 0, 0.0), mat=W, parent=self.top, ink=ink, c=c)
            for k in range(4):
                a = k * math.pi / 2 + 0.4
                prim("sphere", f"{name}_tuft{k}", (0.03, 0.03, 0.08), (0.03 * math.cos(a), 0.03 * math.sin(a), 0.04), (0.5 * math.sin(a), -0.5 * math.cos(a), 0),
                     mat=W, parent=self.top, ink=0, c=c)
        # legs: a feathered drumstick, a yellow shank, three toes
        self.legs = []
        for s in (-1, 1):
            hip = empty(f"{name}_hip{s}", (s * 0.075, 0.0, -0.1), parent=b, c=c)
            prim("sphere", f"{name}_thigh{s}", (0.12, 0.14, 0.14), (0, 0, 0.0), mat=W, parent=hip, ink=ink, c=c)
            knee = empty(f"{name}_knee{s}", (0, 0, -0.06), parent=hip, c=c)
            prim("cyl", f"{name}_shank{s}", (0.03, 0.03, 0.17), (0, 0, -0.085), mat=Y, parent=knee, ink=ink * 0.7, seg=10, c=c)
            foot = empty(f"{name}_foot{s}", (0, 0, -0.16), parent=knee, c=c)
            for k in (-1, 0, 1):
                prim("cone", f"{name}_toe{s}{k}", (0.025, 0.025, 0.09), (k * 0.03, 0.04, -0.005), (-math.pi / 2 + 0.05, 0, -k * 0.45), mat=Y,
                     parent=foot, ink=ink * 0.6, seg=8, c=c)
            prim("cone", f"{name}_toeb{s}", (0.02, 0.02, 0.05), (0, -0.03, -0.005), (math.pi / 2, 0, 0), mat=Y, parent=foot, seg=8, c=c)
            self.legs.append((hip, knee, foot))

    def pose(self, t, at=(0, 0, 0), yaw=0.0, speed=0.0, phase=None, peck=0.0, flap=0.0, puff=1.0, lean=0.0, look=0.0, sit=0.0, shake=0.0):
        """speed 0..2 (walk..run), peck 0..1 (neck dips to the ground), flap 0..1, puff = overall size, sit 0..1 (settles down)"""
        R = self.root
        R.location = at; R.rotation_euler = (0, 0, yaw); R.scale = (puff, puff, puff)
        ph = phase if phase is not None else t * (6 + 5 * speed)
        amp = min(1.0, speed) * 0.55 + max(0.0, speed - 1) * 0.2
        bob = abs(math.sin(ph)) * 0.025 * min(1, speed)
        self.body.location = (0.025 * shake * math.sin(t * 60), 0, 0.32 + bob - 0.13 * sit)
        self.body.rotation_euler = (-0.12 * min(1, speed) - 0.35 * peck - lean, 0.05 * math.sin(ph) * min(1, speed) + 0.1 * shake * math.sin(t * 45), 0.0)
        self.neck.rotation_euler = (-1.25 * peck + 0.15 * math.sin(ph * 2) * min(1, speed) * (1 - peck), 0, look)
        for k, (hip, knee, foot) in enumerate(self.legs):
            p = ph + k * math.pi
            hip.rotation_euler = (amp * math.sin(p) + 0.35 * peck + 0.9 * sit, 0, 0)
            knee.rotation_euler = (-max(0.0, math.cos(p)) * amp * 0.9 - 1.6 * sit, 0, 0)
            foot.rotation_euler = (-(amp * math.sin(p)) + max(0.0, math.cos(p)) * amp * 0.6 + 0.7 * sit, 0, 0)
        for k, w in enumerate(self.wings):
            s = 1 if k else -1
            fl = flap * (0.5 + 0.5 * math.sin(t * 38))
            w.rotation_euler = (0, s * 1.2 * fl, s * 0.2 * fl)
        self.tail.rotation_euler = (0.08 * math.sin(ph * 2) * min(1, speed) - 0.15 * peck, 0, 0.06 * math.sin(t * 1.3))


OUTFITS = {
    "farmer": dict(shirt="#b8433a", pants="#3f5f8f", bib=True, hat="fedora", hatc="#6b4a2f", skin="#f0c29c", hair="#5a3a24", boots="#3a2a1e", stache="#5a3a24"),
    "wife": dict(shirt="#e8d6a8", pants="#6a8f6a", bib=False, hat="hair", hatc="#7a4a2a", skin="#f5d0b0", hair="#7a4a2a", boots="#3a2a1e", dress=True),
    "kid": dict(shirt="#e0a030", pants="#3a4a7a", bib=False, hat="cap", hatc="#c0302a", skin="#f2c8a2", hair="#3a2a1a", boots="#2a2a2a", scale=0.7),
    "man1": dict(shirt="#dcd6c8", pants="#4a4038", bib=False, hat="fedora", hatc="#3a3a3a", skin="#e8b890", hair="#2a2018", boots="#2a2018", tie="#a03030"),
    "man2": dict(shirt="#6a8aa8", pants="#5a4a3a", bib=False, hat="cap", hatc="#4a4a3a", skin="#c89070", hair="#1a1410", boots="#2a2018"),
    "woman1": dict(shirt="#c86a8a", pants="#c86a8a", bib=False, hat="hair", hatc="#d8b060", skin="#ffe0c4", hair="#d8b060", boots="#7a3a3a", dress=True),
    "woman2": dict(shirt="#4a8a8a", pants="#4a8a8a", bib=False, hat="hair", hatc="#3a2418", skin="#a8724e", hair="#2a1a10", boots="#2a1a10", dress=True),
    "runner1": dict(shirt="#2a9ad8", pants="#2a2a2a", bib=False, hat="cap", hatc="#f2d23a", skin="#f0c29c", hair="#5a3a24", boots="#f4f4f4"),
    "runner2": dict(shirt="#e85a3a", pants="#3a3a5a", bib=False, hat="hair", hatc="#2a1a10", skin="#8a5a3a", hair="#1a1010", boots="#f4f4f4"),
    "runner3": dict(shirt="#f2d23a", pants="#2a4a2a", bib=False, hat="hair", hatc="#c87a3a", skin="#ffe0c4", hair="#c87a3a", boots="#f4f4f4", dress=False),
}


class Person:
    """A stylised toon human ~1.8 m: big head, capsule body, two-segment arms and legs on pivots."""

    def __init__(self, name, outfit="farmer", c=None, ink=INK):
        o = dict(OUTFITS[outfit]); self.o = o
        sk, sh, pa = toon(name + "_skin", o["skin"], 0.66, 0.15), toon(name + "_shirt", o["shirt"], 0.55), toon(name + "_pants", o["pants"], 0.55)
        hc, bo = toon(name + "_hat", o["hatc"], 0.55), toon(name + "_boot", o["boots"], 0.55)
        dark = toon("pupil", "#141414", 0.9); white = toon("eyew", "#fbfaf6", 0.85, 0)
        self.root = empty(name, c=c)
        self.hips = empty(name + "_hips", (0, 0, 0.9), parent=self.root, c=c)
        self.legs = []
        for s in (-1, 1):
            hp = empty(f"{name}_hip{s}", (s * 0.11, 0, 0), parent=self.hips, c=c)
            prim("cyl", f"{name}_thigh{s}", (0.17, 0.17, 0.46), (0, 0, -0.23), mat=pa, parent=hp, ink=ink, seg=14, c=c)
            kn = empty(f"{name}_knee{s}", (0, 0, -0.44), parent=hp, c=c)
            prim("cyl", f"{name}_shin{s}", (0.155, 0.155, 0.42), (0, 0, -0.21), mat=pa, parent=kn, ink=ink, seg=14, c=c)
            prim("sphere", f"{name}_boot{s}", (0.17, 0.3, 0.13), (0, 0.06, -0.42), mat=bo, parent=kn, ink=ink, c=c)
            self.legs.append((hp, kn))
        self.torso = empty(name + "_torso", (0, 0, 0.0), parent=self.hips, c=c)
        T = self.torso
        if o.get("dress"):
            prim("cone", name + "_skirt", (0.62, 0.5, 0.62), (0, 0, -0.18), mat=pa, parent=T, ink=ink, r2=0.62, seg=20, c=c)
        prim("sphere", name + "_belly", (0.52, 0.38, 0.62), (0, 0, 0.26), mat=pa if o.get("bib") else sh, parent=T, ink=ink, c=c)
        prim("sphere", name + "_chest", (0.5, 0.36, 0.42), (0, 0, 0.5), mat=sh, parent=T, ink=ink, c=c)
        if o.get("bib"):
            prim("cube", name + "_bib", (0.3, 0.05, 0.26), (0, 0.155, 0.42), (-0.12, 0, 0), mat=pa, parent=T, ink=ink * 0.7, c=c)
            for s in (-1, 1):
                prim("cube", f"{name}_strap{s}", (0.06, 0.38, 0.03), (s * 0.12, 0.0, 0.62), (0.0, 0, 0), mat=pa, parent=T, c=c)
                prim("sphere", f"{name}_btn{s}", (0.04, 0.02, 0.04), (s * 0.12, 0.185, 0.52), mat=toon("brass", "#d8b04a", 0.7), parent=T, c=c)
        if o.get("tie"):
            prim("cube", name + "_tie", (0.06, 0.03, 0.3), (0, 0.18, 0.46), mat=toon(name + "_tie", o["tie"], 0.55), parent=T, c=c)
        self.arms = []
        for s in (-1, 1):
            sp = empty(f"{name}_sh{s}", (s * 0.27, 0, 0.6), parent=T, c=c)
            prim("cyl", f"{name}_up{s}", (0.13, 0.13, 0.36), (0, 0, -0.17), mat=sh, parent=sp, ink=ink, seg=12, c=c)
            prim("sphere", f"{name}_shb{s}", (0.15, 0.15, 0.15), (0, 0, 0), mat=sh, parent=sp, c=c)
            el = empty(f"{name}_el{s}", (0, 0, -0.34), parent=sp, c=c)
            prim("cyl", f"{name}_fo{s}", (0.115, 0.115, 0.3), (0, 0, -0.15), mat=sh, parent=el, ink=ink, seg=12, c=c)
            prim("sphere", f"{name}_hand{s}", (0.12, 0.1, 0.13), (0, 0, -0.33), mat=sk, parent=el, ink=ink, c=c)
            hand = empty(f"{name}_grip{s}", (0, 0.02, -0.35), parent=el, c=c)
            self.arms.append((sp, el, hand))
        self.head = empty(name + "_headp", (0, 0, 0.74), parent=T, c=c)
        H = self.head
        prim("cyl", name + "_neck", (0.14, 0.14, 0.14), (0, 0, 0.0), mat=sk, parent=H, c=c, seg=12)
        prim("sphere", name + "_head", (0.44, 0.42, 0.48), (0, 0, 0.24), mat=sk, parent=H, ink=ink, c=c)
        prim("sphere", name + "_nose", (0.11, 0.11, 0.12), (0, 0.22, 0.2), mat=sk, parent=H, ink=ink * 0.8, c=c)
        for s in (-1, 1):
            prim("sphere", f"{name}_ear{s}", (0.06, 0.08, 0.12), (s * 0.22, 0, 0.23), mat=sk, parent=H, ink=ink * 0.8, c=c)
        self.eyes, self.pupils, self.brows = [], [], []
        for s in (-1, 1):
            e = empty(f"{name}_eyep{s}", (s * 0.085, 0.175, 0.3), parent=H, c=c)
            prim("sphere", f"{name}_eyew{s}", (0.085, 0.06, 0.11), (0, 0, 0), mat=white, parent=e, ink=ink * 0.6, c=c)
            pu = prim("sphere", f"{name}_pupil{s}", (0.045, 0.03, 0.055), (0, 0.03, 0), mat=dark, parent=e, c=c)
            br = prim("cube", f"{name}_brow{s}", (0.1, 0.025, 0.025), (s * 0.09, 0.205, 0.4), mat=toon(name + "_hair", o["hair"], 0.5), parent=H, c=c)
            self.eyes.append(e); self.pupils.append(pu); self.brows.append(br)
        self.mouth = prim("sphere", name + "_mouth", (0.13, 0.04, 0.05), (0, 0.2, 0.1), mat=toon("mouth", "#5a1e1a", 0.8), parent=H, c=c)
        if o.get("stache"):
            prim("sphere", name + "_stache", (0.2, 0.06, 0.06), (0, 0.215, 0.145), mat=toon(name + "_hair", o["hair"], 0.5), parent=H, ink=ink * 0.6, c=c)
        hat = o["hat"]
        if hat == "fedora":
            prim("cyl", name + "_brim", (0.74, 0.74, 0.025), (0, 0, 0.44), (0.05, 0, 0), mat=hc, parent=H, ink=ink, seg=28, c=c)
            prim("cone", name + "_crown", (0.4, 0.38, 0.15), (0, 0, 0.53), mat=hc, parent=H, ink=ink, r2=0.82, seg=24, c=c)
            prim("cyl", name + "_band", (0.385, 0.365, 0.05), (0, 0, 0.475), mat=toon("band", "#2a2018", 0.6), parent=H, seg=24, c=c)
        elif hat == "cap":
            prim("sphere", name + "_cap", (0.45, 0.43, 0.3), (0, 0, 0.41), mat=hc, parent=H, ink=ink, c=c)
            prim("cyl", name + "_peak", (0.3, 0.22, 0.02), (0, 0.22, 0.4), (0.15, 0, 0), mat=hc, parent=H, ink=ink, seg=20, c=c)
        else:
            hm = toon(name + "_hairm", o["hair"], 0.5)
            prim("sphere", name + "_hair", (0.47, 0.45, 0.34), (0, -0.02, 0.38), mat=hm, parent=H, ink=ink, c=c)
            if o.get("dress"):
                prim("sphere", name + "_bun", (0.2, 0.2, 0.2), (0, -0.2, 0.42), mat=hm, parent=H, ink=ink, c=c)
        s = o.get("scale", 1.0)
        self.root.scale = (s, s, s); self.s = s

    def pose(self, t, at=(0, 0, 0), yaw=0.0, walk=0.0, phase=None, arms=None, expr="neutral", look=(0.0, 0.0), head=(0.0, 0.0, 0.0),
             lean=0.0, sit=0.0, blink=True, crouch=0.0):
        """arms: [(shoulder_x, shoulder_y, elbow_x)] for left (-x) and right (+x); x>0 swings the arm forward/up.
        expr: neutral, smile, shock, worried, sad, grin, sleep. look = pupil offset (x, z)."""
        R = self.root
        R.location = at; R.rotation_euler = (0, 0, yaw)
        ph = phase if phase is not None else t * 7.5
        amp = 0.5 * min(1, walk)
        self.hips.location = (0, 0, 0.9 + abs(math.sin(ph)) * 0.03 * min(1, walk) - 0.43 * sit - 0.25 * crouch)
        self.torso.rotation_euler = (lean + 0.1 * crouch, 0, 0.04 * math.sin(ph) * min(1, walk))
        for k, (hp, kn) in enumerate(self.legs):
            p = ph + k * math.pi
            hp.rotation_euler = (amp * math.sin(p) + 1.5 * sit + 0.6 * crouch, 0, 0)
            kn.rotation_euler = (-max(0.0, -math.cos(p)) * amp * 1.2 - 1.5 * sit - 1.1 * crouch, 0, 0)
        default = [(-amp * math.sin(ph) * 0.8, 0.12, 0.25), (amp * math.sin(ph) * 0.8, 0.12, 0.25)]
        for k, (sp, el, hand) in enumerate(self.arms):
            a = (arms[k] if arms and arms[k] is not None else default[k])
            s = 1 if k else -1
            sp.rotation_euler = (a[0], 0, s * a[1])
            el.rotation_euler = (a[2], 0, 0)
        self.head.rotation_euler = (head[0], head[2], head[1])
        bl = blink and ((t * 0.9 + hash(self.root.name) % 7 * 0.13) % 3.1) < 0.12
        eye = {"neutral": (1, 1), "smile": (1, 0.85), "shock": (1.35, 1.35), "worried": (1.05, 1.1), "sad": (1, 0.8), "grin": (1, 0.7), "sleep": (1, 0.08)}.get(expr, (1, 1))
        for k, e in enumerate(self.eyes):
            e.scale = (eye[0], 1, 0.08 if bl and expr != "shock" else eye[1])
            self.pupils[k].location = (look[0] * 0.03, 0.03, look[1] * 0.035)
            s = 1 if k else -1
            ang = {"shock": 0.0, "worried": -0.35, "sad": -0.4, "grin": 0.15, "smile": 0.1}.get(expr, 0.0)
            self.brows[k].rotation_euler = (0, s * ang, 0)
            self.brows[k].location = (s * 0.09, 0.205, 0.4 + (0.05 if expr == "shock" else 0.02 if expr == "worried" else 0))
        mo = {"neutral": (1, 1, 0.6), "smile": (1.3, 1, 0.7), "shock": (0.8, 1, 2.6), "worried": (0.8, 1, 0.8), "sad": (0.9, 1, 0.5), "grin": (1.6, 1, 1.4),
              "sleep": (0.6, 1, 0.5)}.get(expr, (1, 1, 1))
        self.mouth.scale = mo

    def grip(self, k):
        return self.arms[k][2]


def axe(name, parent=None, c=None):
    p = empty(name, parent=parent, c=c)
    prim("cyl", name + "_haft", (0.045, 0.045, 0.85), (0, 0, 0.3), mat=toon("haft", "#a8783e", 0.55), parent=p, ink=INK * 0.7, seg=10, c=c)
    prim("cube", name + "_blade", (0.03, 0.2, 0.16), (0, 0.1, 0.66), mat=toon("steel", "#9aa4ae", 0.55, 0.5), parent=p, ink=INK * 0.7, c=c)
    return p


def mug(name, parent=None, c=None):
    p = empty(name, parent=parent, c=c)
    prim("cyl", name + "_cup", (0.09, 0.09, 0.11), (0, 0.05, 0), mat=toon("enamel", "#e8e8e0", 0.6), parent=p, ink=INK * 0.6, seg=16, c=c)
    prim("cyl", name + "_coffee", (0.08, 0.08, 0.005), (0, 0.05, 0.052), mat=toon("coffee", "#3a2214", 0.7), parent=p, seg=16, c=c)
    return p


def dropper(name, parent=None, c=None, size=1.0):
    p = empty(name, parent=parent, c=c)
    prim("cyl", name + "_glass", (0.025 * size, 0.025 * size, 0.14 * size), (0, 0, -0.07 * size), mat=toon("glass", "#cfe6ee", 0.75, 0.6), parent=p, ink=INK * 0.5, seg=12, c=c)
    prim("cone", name + "_tip", (0.025 * size, 0.025 * size, 0.04 * size), (0, 0, -0.16 * size), (math.pi, 0, 0), mat=toon("glass", "#cfe6ee", 0.75, 0.6), parent=p, r2=0.2, seg=12, c=c)
    prim("sphere", name + "_bulb", (0.045 * size, 0.045 * size, 0.07 * size), (0, 0, 0.02 * size), mat=toon("rubber", "#c0302a", 0.55), parent=p, ink=INK * 0.5, c=c)
    prim("cyl", name + "_milk", (0.02 * size, 0.02 * size, 0.08 * size), (0, 0, -0.1 * size), mat=toon("milk", "#fbf8f0", 0.85), parent=p, seg=12, c=c)
    return p
