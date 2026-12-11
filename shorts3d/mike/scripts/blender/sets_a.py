"""Sets, part A: the farm in Fruita (1945), the x-ray stage, the farm kitchen."""
from common import *  # noqa: F401,F403
from common import prim, empty, toon, glow, coll, CUR, text, font, sign, img, curve_tube, math, bpy, Vector
from characters import Rooster, Person, axe, mug, dropper

INK = 0.02
SETX = dict(farm=0, xray=300, kitchen=600, road=900, tent=1500, desk=1800, motel=2100, room=2400, fest=2700)


def gable_roof(name, cx, cy, w, d, z, h, mat, wall=None, over=0.4, c=None):
    """two roof slabs over a box of width w (x) and depth d (y), ridge along y; triangular gable ends in the wall colour"""
    half = w / 2 + over
    a = math.atan2(h, w / 2)
    L = half / math.cos(a)
    for s in (-1, 1):
        prim("cube", f"{name}_r{s}", (L, d + 2 * over, 0.18), (cx + s * half / 2, cy, z + h - (half / 2) * math.tan(a) + 0.09), (0, s * a, 0),
             mat=mat, ink=INK, smooth=False, c=c)
    for s in (-1, 1):
        me = bpy.data.meshes.new(name + f"_g{s}")
        yy = cy + s * d / 2
        me.from_pydata([(cx - w / 2, yy, z), (cx + w / 2, yy, z), (cx, yy, z + h)], [], [(0, 1, 2)])
        ob = bpy.data.objects.new(name + f"_g{s}", me); me.materials.append(wall or mat); (c or CUR["coll"]).objects.link(ob)


def tree(name, x, y, s=1.0, c=None, col="#6f8f3c"):
    tr = toon("bark", "#7a5a3e", 0.55, col2="#5a4430", nscale=12)
    lf = toon("leaf_" + col, col, 0.55, 0.2, col2="#4f6f2c", nscale=3)
    prim("cone", name + "_trunk", (0.6 * s, 0.6 * s, 5 * s), (x, y, 2.5 * s), mat=tr, ink=INK, r2=0.5, seg=10, c=c)
    for k, (dx, dy, dz, r) in enumerate([(0, 0, 5.6, 3.2), (1.4, 0.4, 4.9, 2.4), (-1.3, -0.3, 5.0, 2.5), (0.3, 1.2, 6.4, 2.2), (-0.4, -1.1, 6.3, 2.1)]):
        prim("sphere", f"{name}_b{k}", (r * s, r * s, r * 0.85 * s), (x + dx * s, y + dy * s, dz * s), mat=lf, ink=INK, seg=14, ring=8, c=c)


def build_farm():
    X = SETX["farm"]; c = coll("farm"); CUR["coll"] = c
    R = {}
    grass = toon("grass", "#93a35a", 0.55, 0.1, col2="#b0a466", nscale=0.08)
    prim("plane", "ground", (900, 900, 1), (X, 0, 0), mat=grass, smooth=False)
    dirt = toon("dirt", "#b89068", 0.6, 0.05, col2="#9c7650", nscale=0.6)
    prim("cyl", "yard", (24, 20, 0.02), (X + 2, -4, 0.01), mat=dirt, seg=48)
    # the red barn
    red, white = toon("barnred", "#b0362c", 0.55, 0.15, col2="#962a22", nscale=1.5), toon("trim", "#f2ece0", 0.65)
    prim("cube", "barn", (6, 9, 4.2), (X - 7, -6, 2.1), mat=red, ink=INK, smooth=False)
    gable_roof("barnroof", X - 7, -6, 6, 9, 4.2, 2.4, toon("roof", "#4a4440", 0.55, col2="#3a3634", nscale=2), wall=red, c=c)
    for (x, y) in [(-10, -1.5), (-4, -1.5), (-10, -10.5), (-4, -10.5)]:
        prim("cube", f"barncorner{x}{y}", (0.2, 0.2, 4.2), (X + x, y, 2.1), mat=white, smooth=False)
    prim("cube", "barndoor", (3.0, 0.08, 2.8), (X - 7, -1.46, 1.4), mat=toon("barnred2", "#9a2e26", 0.55), ink=INK, smooth=False)
    for s in (-1, 1):
        prim("cube", f"barnx{s}", (0.18, 0.1, 4.0), (X - 7, -1.4, 1.4), (0, s * 0.82, 0), mat=white, smooth=False)
    prim("cube", "barnframe", (3.2, 0.12, 0.2), (X - 7, -1.42, 2.85), mat=white, smooth=False)
    prim("cube", "loft", (1.4, 0.08, 1.2), (X - 7, -1.46, 4.3), mat=white, ink=INK, smooth=False)
    # the farmhouse with its porch; windows glow at dusk
    hw = toon("house", "#efe8d6", 0.62, 0.1, col2="#e2d8c0", nscale=2)
    prim("cube", "house", (7, 5, 3.2), (X + 9, -15, 1.6), mat=hw, ink=INK, smooth=False)
    gable_roof("houseroof", X + 9, -15, 7, 5, 3.2, 1.8, toon("roof2", "#5a4a44", 0.55), wall=hw, c=c)
    prim("cube", "porchroof", (7.4, 2.2, 0.12), (X + 9, -11.4, 2.7), (-0.12, 0, 0), mat=toon("roof2", "#5a4a44", 0.55), ink=INK, smooth=False)
    prim("cube", "porchfloor", (7.4, 2.2, 0.25), (X + 9, -11.4, 0.12), mat=toon("boards", "#9a7a56", 0.55), ink=INK, smooth=False)
    for k in range(4):
        prim("cube", f"post{k}", (0.14, 0.14, 2.6), (X + 5.6 + k * 2.27, -10.45, 1.4), mat=white, smooth=False)
    prim("cube", "door", (1.0, 0.06, 2.1), (X + 9, -12.47, 1.3), mat=toon("door", "#4a6a5a", 0.55), ink=INK, smooth=False)
    R["windows"] = []
    for k, x in enumerate((6.9, 11.1)):
        prim("cube", f"winframe{k}", (1.2, 0.06, 1.2), (X + x, -12.48, 1.7), mat=white, smooth=False)
        w = prim("cube", f"win{k}", (0.95, 0.07, 0.95), (X + x, -12.47, 1.7), mat=glow("winglow", "#ffd98a", 0.0), smooth=False)
        R["windows"].append(w)
    R["winmat"] = R["windows"][0].data.materials[0]
    # chicken coop
    wood = toon("wood", "#a07a50", 0.55, col2="#8a6640", nscale=6)
    prim("cube", "coop", (2.4, 1.8, 1.4), (X + 3.8, -7.4, 0.95), mat=wood, ink=INK, smooth=False)
    for s in (-1, 1):
        prim("cube", f"cooplegs{s}", (0.1, 0.1, 0.3), (X + 3.8 + s, -7.4, 0.15), mat=wood, smooth=False)
    prim("cube", "cooproof", (2.8, 2.2, 0.1), (X + 3.8, -7.4, 1.75), (0.2, 0, 0), mat=toon("roof", "#4a4440", 0.55), ink=INK, smooth=False)
    prim("cube", "coopramp", (0.5, 1.2, 0.05), (X + 3.3, -6.1, 0.3), (0.45, 0, 0), mat=wood, ink=INK, smooth=False)
    prim("cube", "coophole", (0.45, 0.05, 0.5), (X + 3.3, -6.48, 0.85), mat=toon("dark", "#2a2018", 0.8), smooth=False)
    # the chopping block by the barn wall
    prim("cyl", "block", (0.62, 0.62, 0.5), (X - 2.7, -5.2, 0.25), mat=toon("stump", "#8a6a48", 0.55), ink=INK, seg=20)
    prim("cyl", "blocktop", (0.58, 0.58, 0.02), (X - 2.7, -5.2, 0.505), mat=toon("stumptop", "#d8b888", 0.65), seg=20)
    R["blockaxe"] = axe("blockaxe", c=c)
    # fence along the yard
    for k in range(9):
        x = X + 1 + k * 2
        prim("cube", f"fpost{k}", (0.14, 0.14, 1.2), (x, -1.0, 0.6), mat=wood, ink=INK, smooth=False)
    for z in (0.45, 0.95):
        prim("cube", f"frail{z}", (16.2, 0.07, 0.12), (X + 9, -0.97, z), mat=wood, ink=INK, smooth=False)
    # hay bales, a bucket, a wagon wheel against the barn
    hay = toon("hay", "#e0c070", 0.6, col2="#c8a858", nscale=8)
    for k, (x, y, z) in enumerate([(-3.4, -9.0, 0.3), (-3.4, -8.0, 0.3), (-3.4, -8.5, 0.9)]):
        prim("cube", f"hay{k}", (0.9, 0.95, 0.55), (X + x, y, z), mat=hay, ink=INK, smooth=False)
    prim("cone", "bucket", (0.4, 0.4, 0.42), (X + 6.5, -3.5, 0.21), mat=toon("tin", "#a8b0b4", 0.6, 0.4), ink=INK, r2=1.25, seg=18)
    prim("torus", "wheel", (1.3, 1.3, 1.3), (X - 3.95, -3.2, 0.68), (math.pi / 2, 0, math.pi / 2 + 0.1), mat=wood, ink=INK, r2=0.05, seg=28, ring=6)
    # cottonwoods
    for k, (x, y, s) in enumerate([(-16, -16, 1.3), (17, -22, 1.2), (-20, 4, 1.1), (24, -6, 1.0), (-13, -30, 1.4), (30, -30, 1.3)]):
        tree(f"tree{k}", X + x, y, s, c=c)
    # the red cliffs of the Colorado National Monument behind the farm, the grey Book Cliffs far off
    rock = toon("rock", "#c0623a", 0.55, 0.15, col2="#a04a2a", nscale=0.05)
    rock2 = toon("rock2", "#d8845a", 0.6, 0.1, col2="#c06a44", nscale=0.05)
    for k in range(14):
        x = X - 260 + k * 40 + (k % 3) * 9  # 56 wide: neighbours overlap, no sky gaps
        h = 24 + (k * 37 % 19)
        y = -240 - (k * 53 % 30)
        prim("cube", f"mesa{k}", (56, 30, h), (x, y, h / 2 - 2), (0, 0, (k % 5 - 2) * 0.06), mat=rock, smooth=False)
        prim("cube", f"mesatop{k}", (58, 31, 4), (x, y + 0.5, h), (0, 0, (k % 5 - 2) * 0.06), mat=rock2, smooth=False)
        prim("cone", f"talus{k}", (60, 44, 10), (x, y + 6, 3), mat=rock2, r2=0.6, seg=8, smooth=False)
    for k in range(10):
        prim("sphere", f"book{k}", (120, 40, 50), (X - 500 + k * 110, -420, 0), mat=toon("haze", "#b8b4b8", 0.75, 0.05), seg=10, ring=6)
    # scrub
    for k in range(60):
        a = k * 2.399
        r = 30 + (k * 17 % 110)
        prim("sphere", f"sage{k}", (1.6, 1.6, 0.9), (X + math.cos(a) * r, -abs(math.sin(a)) * r - 10, 0.2), mat=toon("sage", "#8a9a72", 0.6), seg=8, ring=5)
    # the people and the birds
    R["farmer"] = Person("lloyd", "farmer", c=c)
    R["mike"] = Rooster("mike", head=False, c=c)
    R["hen"] = Rooster("hen", head=True, c=c, col="#f3ede0")
    R["hens"] = [Rooster(f"hen{k}", head=True, c=c, col=col) for k, col in enumerate(["#c98f4a", "#8a5a34", "#f3ede0"])]
    R["axe"] = axe("axe", parent=R["farmer"].grip(1), c=c)
    R["mug"] = mug("mug", c=c)
    # a spot light behind the farmer throws his shadow on the barn wall
    ld = bpy.data.lights.new("shadowspot", "SPOT"); ld.energy = 0; ld.spot_size = 1.2; ld.shadow_soft_size = 0.05; ld.color = (1, 0.8, 0.55)
    sp = bpy.data.objects.new("shadowspot", ld); c.objects.link(sp); sp.location = (X + 0.2, -5.3, 1.2)
    sp.rotation_euler = Vector((-1, 0, 0)).to_track_quat("-Z", "Y").to_euler()
    R["spot"] = sp
    return R


def build_xray():
    X = SETX["xray"]; c = coll("xray"); CUR["coll"] = c
    R = {}
    bg = bpy.data.materials.new("xbg"); nt = bg.node_tree; nt.nodes.clear()
    tc = nt.nodes.new("ShaderNodeTexCoord"); gr = nt.nodes.new("ShaderNodeTexGradient"); gr.gradient_type = "SPHERICAL"
    rp = nt.nodes.new("ShaderNodeValToRGB"); rp.color_ramp.elements[0].color = hexcol("#050a1a"); rp.color_ramp.elements[1].color = hexcol("#1a4a7a")
    em = nt.nodes.new("ShaderNodeEmission"); out = nt.nodes.new("ShaderNodeOutputMaterial")
    mp = nt.nodes.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (0.08, 0.08, 0.08)
    nt.links.new(tc.outputs["Object"], mp.inputs[0]); nt.links.new(mp.outputs[0], gr.inputs[0]); nt.links.new(gr.outputs[1], rp.inputs[0])
    nt.links.new(rp.outputs[0], em.inputs[0]); nt.links.new(em.outputs[0], out.inputs[0])
    prim("sphere", "xdome", (30, 30, 30), (X, 0, 0), mat=bg, seg=32, ring=16)
    # a glowing floor grid
    gm = glow("grid", "#2a8ad8", 1.2)
    for k in range(-8, 9):
        prim("cube", f"gx{k}", (16, 0.012, 0.004), (X, k * 1.0, 0), mat=gm, smooth=False)
        prim("cube", f"gy{k}", (0.012, 16, 0.004), (X + k * 1.0, 0, 0), mat=gm, smooth=False)
    mk = Rooster("xmike", head=False, c=c, ink=0)
    glass = toon("xglass", "#7ac8ff", 0.8, 0.9, alpha=0.18)
    for ob in mk.root.children_recursive:
        if ob.type == "MESH":
            ob.data.materials.clear(); ob.data.materials.append(glass)
    R["mike"] = mk
    # inside the neck: vertebrae, the jugular vein (missed), the brain stem (left behind)
    nk = mk.neck
    for k in range(6):
        prim("sphere", f"vert{k}", (0.032, 0.032, 0.024), (0, 0.0 + k * 0.009, 0.02 + k * 0.038), mat=glow("bone", "#e8f4ff", 1.6), parent=nk, c=c)
    R["jug"] = curve_tube("jugular", [(0.045, 0.06, -0.06), (0.05, 0.05, 0.1), (0.04, 0.06, 0.26)], 0.012, glow("vein", "#3a8aff", 3.0), parent=nk, c=c)
    R["stem"] = prim("sphere", "stem", (0.07, 0.06, 0.09), (0, 0.045, 0.235), mat=glow("stemg", "#ffa030", 3.5), parent=nk, c=c)
    R["cut"] = prim("torus", "cutring", (0.2, 0.2, 0.2), (0, 0.05, 0.27), (0.25, 0, 0), mat=glow("cutg", "#ff4a4a", 3.0), parent=nk, r2=0.04, seg=32, ring=6, c=c)
    b = mk.body
    R["lungs"] = [prim("sphere", f"lung{s}", (0.08, 0.15, 0.12), (s * 0.06, 0.02, 0.04), mat=glow("lungg", "#ff8ab0", 2.5), parent=b, c=c) for s in (-1, 1)]
    R["heart"] = prim("sphere", "heart", (0.07, 0.07, 0.08), (0.0, 0.11, -0.02), mat=glow("heartg", "#ff3a3a", 3.5), parent=b, c=c)
    R["legglow"] = []
    for hip, knee, foot in mk.legs:
        R["legglow"].append(prim("cyl", hip.name + "_bone", (0.02, 0.02, 0.17), (0, 0, -0.085), mat=glow("legg", "#7affb0", 3.0), parent=knee, seg=8, c=c))
    return R


def build_kitchen():
    X = SETX["kitchen"]; c = coll("kitchen"); CUR["coll"] = c
    R = {}
    prim("plane", "kfloor", (10, 10, 1), (X, 0, 0), mat=toon("kfl", "#ffffff", 0.6, 0, img=img("checker"), rep=5), smooth=False)
    wp = toon("kwall", "#ffffff", 0.66, 0, img=img("wallpaper"), rep=6)
    prim("plane", "kback", (10, 4, 1), (X, -2.6, 2), (math.pi / 2, 0, 0), mat=wp, smooth=False)
    prim("plane", "kside", (10, 4, 1), (X - 3.2, 0, 2), (math.pi / 2, 0, -math.pi / 2), mat=wp, smooth=False)
    prim("cube", "kwains", (10, 0.06, 0.9), (X, -2.56, 0.45), mat=toon("wains", "#c8a878", 0.6), smooth=False)
    # window with daylight, gingham curtains
    prim("cube", "kwin", (1.6, 0.04, 1.3), (X + 1.0, -2.57, 2.0), mat=glow("kwing", "#fff2cc", 2.2), smooth=False)
    prim("cube", "kwinf", (1.75, 0.05, 1.45), (X + 1.0, -2.58, 2.0), mat=toon("trim", "#f2ece0", 0.65), smooth=False)
    prim("cube", "kwinx", (0.06, 0.06, 1.3), (X + 1.0, -2.54, 2.0), mat=toon("trim", "#f2ece0", 0.65), smooth=False)
    for s in (-1, 1):
        prim("cube", f"curt{s}", (0.45, 0.05, 1.4), (X + 1.0 + s * 0.85, -2.5, 2.05), mat=toon("curt", "#ffffff", 0.65, 0, img=img("gingham"), rep=2), ink=INK, smooth=False)
    # the wood stove, a shelf of jars
    prim("cube", "stove", (1.1, 0.7, 0.85), (X - 2.2, -2.1, 0.43), mat=toon("iron", "#2e2e30", 0.6, 0.4), ink=INK, smooth=False)
    prim("cyl", "pipe", (0.16, 0.16, 2.6), (X - 2.4, -2.3, 2.1), mat=toon("iron", "#2e2e30", 0.6, 0.4), ink=INK, seg=12)
    prim("cyl", "kettle", (0.3, 0.3, 0.22), (X - 2.0, -2.0, 0.97), mat=toon("enamelb", "#3a6a9a", 0.6, 0.3), ink=INK, seg=16)
    prim("cube", "shelf", (1.8, 0.3, 0.05), (X - 0.9, -2.45, 2.4), mat=wood if (wood := toon("wood", "#a07a50", 0.55, col2="#8a6640", nscale=6)) else None, ink=INK, smooth=False)
    for k, col in enumerate(["#d86a3a", "#e8c44a", "#7aa04a", "#c0402a", "#e8e0c8"]):
        prim("cyl", f"jar{k}", (0.18, 0.18, 0.26), (X - 1.6 + k * 0.35, -2.42, 2.56), mat=toon("jar" + col, col, 0.6, 0.4), ink=INK * 0.6, seg=14)
    # the table with oilcloth
    T = empty("ktable", (X, -0.6, 0))
    prim("cube", "ktop", (1.8, 1.1, 0.06), (0, 0, 0.78), mat=toon("oil", "#ffffff", 0.66, 0.05, img=img("gingham"), rep=3), parent=T, ink=INK, smooth=False)
    for sx in (-1, 1):
        for sy in (-1, 1):
            prim("cube", f"kleg{sx}{sy}", (0.07, 0.07, 0.76), (sx * 0.8, sy * 0.48, 0.38), mat=wood, parent=T, ink=INK, smooth=False)
    prim("cube", "chair", (0.5, 0.5, 0.05), (X - 1.3, -0.4, 0.48), mat=wood, ink=INK, smooth=False)
    prim("cube", "chairb", (0.5, 0.05, 0.6), (X - 1.3, -0.65, 0.8), mat=wood, ink=INK, smooth=False)
    prim("cyl", "milkjug", (0.18, 0.18, 0.26), (X + 0.55, -0.85, 0.94), mat=toon("enamel", "#e8e8e0", 0.6), ink=INK * 0.6, seg=16)
    prim("cyl", "saucer", (0.22, 0.22, 0.02), (X - 0.45, -0.85, 0.82), mat=toon("enamel", "#e8e8e0", 0.6), ink=INK * 0.6, seg=16)
    # the kitchen scale: a dial in front, a platform on top; Mike stands on it
    S = empty("kscale", (X + 0.25, -0.55, 0.81))
    prim("cube", "scbody", (0.5, 0.36, 0.42), (0, 0, 0.21), mat=toon("scalered", "#c0402a", 0.55, 0.3), parent=S, ink=INK, smooth=False)
    prim("cyl", "scplate", (0.56, 0.56, 0.03), (0, 0, 0.44), mat=toon("tin", "#a8b0b4", 0.6, 0.4), parent=S, ink=INK, seg=24)
    sign("scdial", "dial", 0.32, 0.32, (0, 0.185, 0.22), (math.pi / 2, 0, math.pi), parent=S, c=c, shade=0.8)
    nd = empty("needle", (0, 0.19, 0.22), parent=S)
    prim("cube", "needlem", (0.008, 0.004, 0.13), (0, 0, 0.055), mat=toon("needlec", "#c0201a", 0.7), parent=nd, smooth=False)
    R["needle"] = nd; R["scale"] = S
    R["mike"] = Rooster("kmike", head=False, c=c)
    R["farmer"] = Person("klloyd", "farmer", c=c)
    R["dropper"] = dropper("kdrop", c=c, size=1.6)
    R["drop"] = prim("sphere", "milkdrop", (0.025, 0.025, 0.035), (X, 0, -5), mat=toon("milk", "#fbf8f0", 0.85))
    # a name tag on a string
    tag = empty("tag")
    prim("cube", "tagcard", (0.2, 0.01, 0.12), (0, 0, 0), mat=toon("tagc", "#f6e6b0", 0.7), parent=tag, ink=INK * 0.5, smooth=False)
    text("MIKE", "tagtxt", 0.07, (0, 0.007, -0.005), (math.pi / 2, 0, math.pi), mat=toon("tagt", "#b0241c", 0.6), parent=tag, extrude=0.002, font=font(), c=c)
    R["tag"] = tag
    return R
