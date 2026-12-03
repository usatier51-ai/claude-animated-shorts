"""THE LINE - a ~38 s vertical stickman short.

A stick figure walks along the only line on a blank page until the line ends.
Across the gap: a red balloon. He builds a bridge out of the line he already
walked, floats away on the balloon... and the balloon pops.

This module holds the whole timeline as a pure function of time: `scene(t)`
returns everything needed to draw one frame, so the renderer and the sound
generator read the same story.
"""
import math

FPS = 30
DURATION = 38.0
W, H = 1080, 1920

# ---- world layout (world units, y grows downward, ground at y = 0) ----
EDGE_L = 600.0          # left ledge ends here
EDGE_R = 1000.0         # right ledge starts here
LINE_START = -1700.0    # left end of the original line
LINE_END = 1700.0
POST_X = 1090.0
POST_H = 150.0
STRING_LEN = 160.0

# ---- body proportions ----
HEAD_R = 24.0
NECK = 8.0
TORSO = 72.0
UARM = 44.0
FARM = 40.0
THIGH = 52.0
SHIN = 52.0

POSE_KEYS = ["tilt", "head", "ua_l", "fa_l", "ua_r", "fa_r", "th_l", "sh_l", "th_r", "sh_r"]


def clamp(v, a=0.0, b=1.0):
    return a if v < a else b if v > b else v


def lerp(a, b, u):
    return a + (b - a) * u


def ease(u):
    u = clamp(u)
    return u * u * (3 - 2 * u)


def ease_out(u):
    u = clamp(u)
    return 1 - (1 - u) ** 3


def ease_in(u):
    u = clamp(u)
    return u ** 3


def seg(t, a, b):
    """0..1 progress of t through [a, b]."""
    return clamp((t - a) / (b - a))


def pose(**kw):
    p = dict(tilt=0.0, head=0.0, ua_l=0.12, fa_l=0.18, ua_r=-0.10, fa_r=0.15,
             th_l=0.07, sh_l=-0.03, th_r=-0.07, sh_r=-0.03)
    p.update(kw)
    return p


def mix(p, q, u):
    return {k: lerp(p[k], q[k], u) for k in POSE_KEYS}


STAND = pose()


def walk(phase, amp=0.42, run=0.0):
    s, c = math.sin(phase), math.cos(phase)
    a = amp * (1 + 0.5 * run)
    return pose(
        tilt=0.05 + 0.28 * run,
        head=-0.05 - 0.15 * run,
        th_l=a * s, th_r=-a * s,
        sh_l=-0.12 - (0.75 + 0.6 * run) * max(0.0, c),
        sh_r=-0.12 - (0.75 + 0.6 * run) * max(0.0, -c),
        ua_l=-a * s * 1.1, fa_l=0.35 + 0.9 * run,
        ua_r=a * s * 1.1, fa_r=0.35 + 0.9 * run,
    )


def bridge_sag(x, t, load_x=None, load=0.0):
    """Height (positive = down) of the rope bridge at x."""
    u = (x - EDGE_L) / (EDGE_R - EDGE_L)
    if u <= 0 or u >= 1:
        return 0.0
    base = 22.0 * math.sin(math.pi * u)
    # wobble after it is laid down
    tb = t - T_BRIDGE
    if tb > 0:
        base += 26.0 * math.exp(-tb * 3.2) * math.sin(tb * 17.0) * math.sin(math.pi * u)
    if load_x is not None and load:
        u0 = clamp((load_x - EDGE_L) / (EDGE_R - EDGE_L), 0.02, 0.98)
        tri = u / u0 if u < u0 else (1 - u) / (1 - u0)
        smooth = math.sin(math.pi * u) * math.sin(math.pi * u0)
        base += load * (0.6 * tri * 4 * u0 * (1 - u0) + 0.4 * smooth)
    return base


# ---------------------------------------------------------------- timeline
T_LINE_DRAW = (0.0, 1.8)
T_MAN_DRAW = (1.3, 2.9)
T_WALK = (3.6, 8.2)
WALK_X0, WALK_X1 = -260.0, 500.0
T_Q = 8.6                       # "?" pops
T_BACKUP = (9.4, 10.3)
BACK_X = 400.0
T_RUN = (10.6, 11.4)
RUN_X1 = 578.0
T_WINDMILL = (11.4, 13.0)
T_PEBBLE = 11.55
T_STEPBACK = (13.0, 13.5)
T_SCRATCH = (13.6, 14.9)
T_IDEA = 15.0                   # "!" ding
T_TURN = 15.6
T_CROUCH = (15.8, 16.3)
T_PULL = (16.3, 19.6)
PULL_COUNT = 7
LINE_LEFT_FINAL = 405.0
T_PICKUP = (19.7, 20.3)
T_WINDUP = (20.3, 21.0)
T_THROW = (21.0, 21.75)
T_KNEEL = (21.9, 22.5)
T_BRIDGE = 22.45                # bridge snaps taut
T_TAP = (22.8, 23.6)
T_CROSS = (23.7, 27.0)
CROSS_X0, CROSS_X1 = 520.0, 1038.0
T_UNTIE = (27.2, 28.1)
T_HOP = (28.2, 28.7)
T_LIFT = (28.8, 31.6)
T_POP = 32.4
T_FALL = (32.75, 33.35)
FALL_X = 790.0
T_SIT = 33.9
T_SHRUG = (35.0, 36.0)
T_TITLE = 35.9

# man x during the walk is linear; the walk phase is tied to distance so the
# feet never slide.
STRIDE = 0.0215                 # radians of phase per world unit


def _walk_state(t, t0, t1, x0, x1, amp=0.42, run=0.0, ease_ends=True):
    u = seg(t, t0, t1)
    if ease_ends:
        # gentle start/stop but mostly linear
        k = 0.12
        if u < k:
            d = (u * u) / (2 * k)
        elif u > 1 - k:
            d = (1 - k) - ((1 - u) ** 2) / (2 * k)
        else:
            d = u - k / 2
        d /= (1 - k)
        d = clamp(d)
    else:
        d = u
    x = lerp(x0, x1, d)
    phase = abs(x - x0) * STRIDE * (1 + 0.15 * run)
    # amplitude fades in/out at both ends so the stop lands on a stand
    fade = min(1.0, u / 0.08, (1 - u) / 0.08) if ease_ends else 1.0
    return x, phase, walk(phase, amp * clamp(fade), run)


def scene(t):
    """Everything one frame needs, as plain data."""
    S = dict(t=t, man_draw=1.0, line_draw=1.0, x=WALK_X0, lift=0.0, dir=1.0,
             look=1.0, blink=False, mouth=None, pose=dict(STAND), phase=None,
             surface="line", coil=0.0, coil_in_hand=False, rope=None,
             bridge=False, load=0.0, line_left=LINE_START,
             marks=[], pebble=None, balloon="post", sit=False,
             scrap=False, confetti=0.0, title=0.0, speed_lines=0.0,
             hand_hold_line=None)

    # blinks (skipped during busy beats)
    for bt in (3.2, 6.1, 9.0, 14.2, 18.0, 24.5, 30.0, 34.6, 37.2):
        if bt <= t < bt + 0.1:
            S["blink"] = True

    S["line_draw"] = ease_out(seg(t, *T_LINE_DRAW))
    S["man_draw"] = seg(t, *T_MAN_DRAW)

    if t < T_WALK[0]:
        S["x"] = WALK_X0
        # a little look around before setting off
        S["look"] = 1.0 if t < 3.0 else (0.0 if t < 3.3 else 1.0)
        if 2.9 < t < 3.6:
            S["mouth"] = "smile"
    elif t < T_WALK[1]:
        x, ph, p = _walk_state(t, *T_WALK, WALK_X0, WALK_X1)
        S.update(x=x, phase=ph, pose=p, mouth="smile")
    elif t < T_BACKUP[0]:
        S["x"] = WALK_X1
        u = ease(seg(t, T_WALK[1] + 0.1, T_WALK[1] + 0.5))
        S["pose"] = mix(STAND, pose(tilt=0.14, head=0.45), u)
        S["look"] = 1.0
        S["mouth"] = "o" if t > T_Q else None
        if t > T_Q:
            S["marks"].append(("?", T_Q))
    elif t < T_BACKUP[1]:
        # walks backwards for a run-up, still facing the gap
        x, ph, p = _walk_state(t, *T_BACKUP, WALK_X1, BACK_X, amp=0.3)
        S.update(x=x, phase=ph, pose=p)
        S["mouth"] = "flat"
    elif t < T_RUN[0]:
        S["x"] = BACK_X
        u = ease(seg(t, T_BACKUP[1], T_RUN[0]))
        S["pose"] = mix(STAND, pose(tilt=0.35, head=-0.25, th_l=0.5, sh_l=-0.9, th_r=-0.3,
                                     sh_r=-0.5, ua_l=-0.8, fa_l=1.2, ua_r=0.7, fa_r=1.2), u)
        S["mouth"] = "flat"
    elif t < T_RUN[1]:
        u = seg(t, *T_RUN)
        x = lerp(BACK_X, RUN_X1, u ** 1.3)
        ph = (x - BACK_X) * STRIDE * 1.35
        S.update(x=x, phase=ph, pose=walk(ph, 0.55, run=1.0), mouth="flat")
        S["speed_lines"] = u
    elif t < T_WINDMILL[1]:
        # skid to a halt at the very edge and windmill the arms
        tw = t - T_WINDMILL[0]
        skid = ease_out(seg(t, T_WINDMILL[0], T_WINDMILL[0] + 0.25))
        S["x"] = lerp(RUN_X1, 592.0, skid)
        a = tw * 13.0
        wob = math.sin(tw * 7.5)
        S["pose"] = pose(tilt=0.32 + 0.18 * wob, head=0.3, ua_l=a, fa_l=0.3,
                         ua_r=a + math.pi, fa_r=0.3, th_l=0.04, sh_l=0.0,
                         th_r=-0.75 - 0.25 * wob, sh_r=-0.7)
        S["mouth"] = "o"
        if tw > 0.15:
            S["pebble"] = t - T_PEBBLE
    elif t < T_STEPBACK[1]:
        u = ease(seg(t, *T_STEPBACK))
        S["x"] = lerp(592.0, 520.0, u)
        S["pose"] = mix(pose(tilt=-0.25, ua_l=1.2, ua_r=-1.1, fa_l=0.4, fa_r=0.4), STAND, u)
        S["mouth"] = "flat"
        S["pebble"] = t - T_PEBBLE
    elif t < T_TURN:
        S["x"] = 520.0
        u = ease(seg(t, T_SCRATCH[0], T_SCRATCH[0] + 0.3)) * (1 - ease(seg(t, T_IDEA - 0.05, T_IDEA + 0.2)))
        scr = 0.12 * math.sin(t * 28) * (T_SCRATCH[0] + 0.3 < t < T_SCRATCH[1])
        scratch = pose(head=-0.15, ua_r=2.55 + scr, fa_r=2.0, ua_l=0.1, fa_l=0.2)
        S["pose"] = mix(STAND, scratch, u)
        S["pebble"] = t - T_PEBBLE
        # glance back over his shoulder at the line
        if T_SCRATCH[1] - 0.4 < t:
            S["look"] = -1.0
        if t > T_IDEA:
            S["marks"].append(("!", T_IDEA))
            S["mouth"] = "o"
            S["pose"] = mix(STAND, pose(ua_l=0.4, fa_l=2.2, ua_r=-0.3, fa_r=0.3), ease(seg(t, T_IDEA, T_IDEA + 0.15)))
    elif t < T_PULL[0]:
        # turn round (face left) and crouch to grab the line
        S["x"] = 520.0
        S["dir"] = -1.0
        S["look"] = 1.0
        u = ease(seg(t, *T_CROUCH))
        S["pose"] = mix(STAND, CROUCH, u)
        S["mouth"] = "smile"
    elif t < T_PULL[1]:
        S["x"] = 520.0
        S["dir"] = -1.0
        u = seg(t, *T_PULL)
        k = u * PULL_COUNT
        c = k % 1.0
        # hand-over-hand
        r1 = math.sin(c * math.pi)
        r2 = math.sin(((c + 0.5) % 1.0) * math.pi)
        S["pose"] = mix(CROUCH, CROUCH, 0)
        S["pose"].update(ua_l=0.9 - 1.1 * r1, fa_l=0.4 + 1.2 * r1,
                         ua_r=0.9 - 1.1 * r2, fa_r=0.4 + 1.2 * r2,
                         tilt=CROUCH["tilt"] - 0.1 * max(r1, r2))
        pulled = ease(u * 1.02)
        S["line_left"] = lerp(LINE_START, LINE_LEFT_FINAL, pulled)
        S["coil"] = pulled
        S["mouth"] = "flat"
        S["hand_hold_line"] = True
    elif t < T_THROW[0]:
        S["x"] = 520.0
        S["line_left"] = LINE_LEFT_FINAL
        S["coil"] = 1.0
        if t < T_PICKUP[1]:
            S["dir"] = -1.0 if t < (T_PICKUP[0] + T_PICKUP[1]) / 2 else 1.0
            u = ease(seg(t, *T_PICKUP))
            S["pose"] = mix(CROUCH, pose(ua_l=0.9, fa_l=0.8, ua_r=0.7, fa_r=0.9), u)
            S["coil_in_hand"] = u > 0.5
        else:
            S["coil_in_hand"] = True
            u = seg(t, *T_WINDUP)
            swing = 2.0 * math.pi * u * 1.5
            S["pose"] = pose(tilt=-0.15, head=-0.1, ua_l=-0.8 - 1.6 * ease(u) + 0.3 * math.sin(swing),
                             fa_l=0.3, ua_r=0.3, fa_r=0.4, th_l=0.25, sh_l=-0.05, th_r=-0.3, sh_r=-0.1)
            S["mouth"] = "flat"
    elif t < T_KNEEL[0]:
        S["x"] = 520.0
        S["line_left"] = LINE_LEFT_FINAL
        u = seg(t, *T_THROW)
        su = ease_out(seg(t, T_THROW[0], T_THROW[0] + 0.2))
        S["pose"] = mix(pose(tilt=-0.15, ua_l=-2.4, fa_l=0.3, ua_r=0.3, th_l=0.25, th_r=-0.3, sh_r=-0.1),
                        pose(tilt=0.3, head=-0.2, ua_l=1.7, fa_l=0.1, ua_r=-0.4, th_l=0.35, sh_l=-0.2,
                             th_r=-0.45, sh_r=-0.3), su)
        S["coil"] = 1.0 - u
        S["rope"] = ("fly", u)
        S["mouth"] = "smile"
    elif t < T_TAP[0]:
        S["x"] = 520.0
        S["line_left"] = LINE_LEFT_FINAL
        u = ease(seg(t, *T_KNEEL))
        S["pose"] = mix(pose(tilt=0.3, ua_l=1.0, fa_l=0.2, th_l=0.35, th_r=-0.45, sh_r=-0.3),
                        KNEEL, u)
        if t < T_BRIDGE:
            S["rope"] = ("hold", u)
        else:
            S["bridge"] = True
            S["marks"].append(("spark", T_BRIDGE))
        S["mouth"] = "smile"
    elif t < T_CROSS[0]:
        S["x"] = 520.0
        S["line_left"] = LINE_LEFT_FINAL
        S["bridge"] = True
        u = ease(seg(t, T_TAP[0] - 0.3, T_TAP[0]))
        tap = math.sin(seg(t, *T_TAP) * math.pi * 2) ** 2
        S["pose"] = mix(KNEEL, pose(tilt=-0.05, head=0.25, th_l=0.55 - 0.15 * tap, sh_l=-0.15, th_r=-0.05),
                        u)
        S["load"] = 18.0 * tap * u
        S["load_x"] = 640.0
        S["mouth"] = "flat"
    elif t < T_UNTIE[0]:
        S["line_left"] = LINE_LEFT_FINAL
        S["bridge"] = True
        x, ph, p = _walk_state(t, *T_CROSS, CROSS_X0, CROSS_X1, amp=0.36)
        S.update(x=x, phase=ph, pose=p, mouth="smile")
        on = EDGE_L - 30 < x < EDGE_R + 30
        S["load"] = 55.0 * clamp(min((x - EDGE_L + 30) / 60, (EDGE_R + 30 - x) / 60)) if on else 0.0
        S["load_x"] = x
        S["surface"] = "bridge" if EDGE_L < x < EDGE_R else "line"
        # little arms-out balance on the rope
        if on:
            b = clamp(min((x - EDGE_L + 30) / 60, (EDGE_R + 30 - x) / 60))
            S["pose"]["ua_l"] = lerp(p["ua_l"], 1.4 + 0.15 * math.sin(t * 6), b)
            S["pose"]["ua_r"] = lerp(p["ua_r"], -1.4 + 0.15 * math.sin(t * 6), b)
            S["pose"]["fa_l"] = lerp(p["fa_l"], 0.15, b)
            S["pose"]["fa_r"] = lerp(p["fa_r"], -0.15, b)
    elif t < T_LIFT[0]:
        S["line_left"] = LINE_LEFT_FINAL
        S["bridge"] = True
        S["x"] = CROSS_X1
        if t < T_UNTIE[1]:
            u = ease(seg(t, T_UNTIE[0], T_UNTIE[0] + 0.3))
            fid = 0.15 * math.sin(t * 25) * (t > T_UNTIE[0] + 0.3)
            S["pose"] = mix(STAND, pose(head=-0.35, ua_l=2.35 + fid, fa_l=0.35, ua_r=2.2 - fid, fa_r=0.5), u)
            S["mouth"] = "flat"
            S["balloon"] = "post"
        else:
            S["balloon"] = "hand"
            u = seg(t, *T_HOP)
            S["lift"] = 55.0 * math.sin(math.pi * u)
            S["pose"] = mix(pose(head=-0.3, ua_l=2.9, fa_l=0.1, ua_r=-1.6, fa_r=-0.8),
                            pose(head=-0.3, ua_l=2.9, fa_l=0.1, ua_r=-2.0, fa_r=-1.0,
                                 th_l=0.5, sh_l=-1.2, th_r=-0.2, sh_r=-0.9), math.sin(math.pi * u))
            S["mouth"] = "smile"
    elif t < T_FALL[0]:
        S["line_left"] = LINE_LEFT_FINAL
        S["bridge"] = True
        S["balloon"] = "hand"
        u = seg(t, *T_LIFT)
        S["x"] = lerp(CROSS_X1, 930.0, ease(u))
        S["lift"] = 1700.0 * (u ** 1.8) if t < T_LIFT[1] else 1700.0 + 300 * (t - T_LIFT[1])
        dang = math.sin(t * 5.0)
        S["pose"] = pose(head=0.3, ua_l=2.95, fa_l=0.05, ua_r=-0.5 + 0.9 * u, fa_r=0.6,
                         th_l=0.15 + 0.2 * dang, sh_l=-0.25, th_r=-0.1 - 0.2 * dang, sh_r=-0.2)
        S["look"] = 0.0 if u > 0.35 else 1.0
        S["mouth"] = "smile"
        S["wave"] = u > 0.35
        if u > 0.35:
            S["pose"]["ua_r"] = 2.4 + 0.35 * math.sin(t * 14)
            S["pose"]["fa_r"] = 0.4
    else:
        S["line_left"] = LINE_LEFT_FINAL
        S["bridge"] = True
        S["balloon"] = None
        S["confetti"] = max(0.0, t - T_POP)
        S["x"] = FALL_X
        S["dir"] = 1.0
        S["look"] = 0.0
        if t < T_FALL[1]:
            u = seg(t, *T_FALL)
            S["lift"] = lerp(1650.0, 0.0, u ** 2)
            S["pose"] = pose(head=0.2, ua_l=2.7 + 0.3 * math.sin(t * 30), fa_l=0.3,
                             ua_r=-2.7 - 0.3 * math.sin(t * 30), fa_r=-0.3,
                             th_l=0.5, sh_l=-0.6, th_r=-0.5, sh_r=-0.6)
            S["mouth"] = "o"
            S["speed_lines"] = -1.0
            S["scrap"] = True
        else:
            tl = t - T_FALL[1]
            # boing: the bridge throws him back up a little, twice
            hop = abs(math.sin(tl * 7.5)) * 120 * math.exp(-tl * 4.0) if tl < 0.85 else 0.0
            S["lift"] = hop
            S["load"] = 140.0 * math.exp(-tl * 3.0) * math.cos(tl * 13.0) + 40.0
            S["load_x"] = FALL_X
            S["scrap"] = True
            if t < T_SIT:
                S["pose"] = pose(head=0.1, ua_l=1.9, fa_l=0.4, ua_r=-1.9, fa_r=-0.4,
                                 th_l=0.9, sh_l=-1.4, th_r=-0.4, sh_r=-1.2)
                S["mouth"] = "o"
            else:
                S["sit"] = True
                sh = math.sin(math.pi * seg(t, *T_SHRUG))
                S["pose"] = mix(SIT, pose(tilt=-0.05, head=0.25, ua_l=1.25, fa_l=-1.6, ua_r=-1.25, fa_r=1.6,
                                          th_l=0.55, sh_l=-0.45, th_r=0.35, sh_r=-0.35), ease(sh))
                # legs swing a little under the rope
                sw = 0.18 * math.sin((t - T_SIT) * 3.2)
                S["pose"]["th_l"] += sw
                S["pose"]["th_r"] -= sw * 0.8
                S["mouth"] = "flat"
                S["shrug"] = sh
            S["title"] = ease(seg(t, T_TITLE, T_TITLE + 1.0))
    return S


CROUCH = pose(tilt=0.95, head=-0.6, th_l=1.25, sh_l=-2.1, th_r=0.85, sh_r=-1.9,
              ua_l=0.9, fa_l=0.4, ua_r=0.7, fa_r=0.5)
KNEEL = pose(tilt=0.8, head=-0.4, th_l=1.3, sh_l=-2.2, th_r=-0.1, sh_r=-1.45,
             ua_l=0.35, fa_l=0.1, ua_r=0.2, fa_r=0.3)
SIT = pose(tilt=-0.1, head=0.15, th_l=0.55, sh_l=-0.45, th_r=0.35, sh_r=-0.35,
           ua_l=0.4, fa_l=0.8, ua_r=-0.3, fa_r=0.6)


def camera(t, S):
    """(cx, cy, zoom) keyframed per beat."""
    keys = [
        (0.0, -120.0, -240.0, 1.55),
        (3.6, -120.0, -240.0, 1.55),
        (8.2, 600.0, -210.0, 1.35),
        (9.2, 780.0, -230.0, 1.30),
        (11.0, 780.0, -230.0, 1.30),
        (11.5, 640.0, -170.0, 1.55),   # punch in on the windmill
        (12.9, 640.0, -170.0, 1.55),
        (13.6, 780.0, -230.0, 1.30),
        (15.4, 780.0, -230.0, 1.30),
        (16.4, 500.0, -190.0, 1.75),
        (19.4, 520.0, -190.0, 1.75),
        (20.6, 780.0, -240.0, 1.28),
        (23.6, 780.0, -240.0, 1.25),
        (27.0, 930.0, -260.0, 1.30),
        (28.8, 930.0, -280.0, 1.30),
        (31.0, 900.0, -760.0, 1.20),
        (31.9, 820.0, -300.0, 1.25),
        (33.9, 800.0, -300.0, 1.25),
        (37.6, 790.0, -190.0, 2.0),
    ]
    for (t0, x0, y0, z0), (t1, x1, y1, z1) in zip(keys, keys[1:]):
        if t0 <= t <= t1:
            u = ease((t - t0) / (t1 - t0))
            cx, cy, z = lerp(x0, x1, u), lerp(y0, y1, u), lerp(z0, z1, u)
            break
    else:
        cx, cy, z = keys[-1][1:]
    # follow during the first walk so he stays slightly left of centre
    if T_WALK[0] < t < T_WALK[1] + 0.5:
        follow = S["x"] + 140
        w = min(1.0, seg(t, T_WALK[0], T_WALK[0] + 1.2), 1 - seg(t, T_WALK[1] - 0.4, T_WALK[1] + 0.5))
        cx = lerp(cx, follow, ease(w))
    # landing shake
    if T_FALL[1] < t < T_FALL[1] + 0.4:
        k = (1 - seg(t, T_FALL[1], T_FALL[1] + 0.4)) * 14
        cy += k * math.sin(t * 90)
        cx += k * 0.6 * math.cos(t * 77)
    if T_BRIDGE < t < T_BRIDGE + 0.25:
        cy += (1 - seg(t, T_BRIDGE, T_BRIDGE + 0.25)) * 6 * math.sin(t * 80)
    return cx, cy, z
