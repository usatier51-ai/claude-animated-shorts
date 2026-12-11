"""Sets, part B: the road tour, the sideshow tent, the desk (magazine, insurance), the Arizona motel at night,
the motel room, the Fruita festival."""
from common import *  # noqa: F401,F403
from common import prim, empty, toon, glow, coll, CUR, text, font, sign, img, curve_tube, math, bpy
from characters import Rooster, Person, dropper
from sets_a import SETX, INK, tree, gable_roof


def mesa_row(name, X, y0, n, col="#c0623a", top="#d8845a", hmin=20, spread=50, c=None, seed=0):
    rock = toon("rk" + col, col, 0.55, 0.12, col2=top, nscale=0.04)
    rock2 = toon("rk2" + top, top, 0.6, 0.1)
    for k in range(n):
        x = X - n * spread / 2 + k * spread + ((k + seed) * 13 % 17)
        h = hmin + ((k + seed) * 37 % 19)
        y = y0 - ((k + seed) * 53 % 30)
        prim("cube", f"{name}{k}", (spread * 0.9, 30, h), (x, y, h / 2 - 2), (0, 0, ((k + seed) % 5 - 2) * 0.05), mat=rock, smooth=False, c=c)
        prim("cube", f"{name}t{k}", (spread * 0.94, 31, 3), (x, y + 0.5, h), (0, 0, ((k + seed) % 5 - 2) * 0.05), mat=rock2, smooth=False, c=c)
        prim("cone", f"{name}s{k}", (spread * 1.3, 44, 9), (x, y + 8, 2.5), mat=rock2, r2=0.6, seg=8, smooth=False, c=c)


def saguaro(name, x, y, s=1.0, c=None):
    g = toon("cactus", "#4f8a4a", 0.55, 0.2, col2="#3f7a3a", nscale=6)
    prim("cyl", name, (0.5 * s, 0.5 * s, 4.2 * s), (x, y, 2.1 * s), mat=g, ink=INK, seg=12, c=c)
    prim("sphere", name + "top", (0.5 * s, 0.5 * s, 0.5 * s), (x, y, 4.2 * s), mat=g, ink=INK, seg=12, ring=6, c=c)
    for sd, h, l in ((-1, 1.8, 1.3), (1, 2.4, 1.0)):
        prim("cyl", f"{name}a{sd}", (0.36 * s, 0.36 * s, 0.7 * s), (x + sd * 0.45 * s, y, h * s), (0, math.pi / 2, 0), mat=g, ink=INK, seg=10, c=c)
        prim("cyl", f"{name}b{sd}", (0.36 * s, 0.36 * s, l * s), (x + sd * 0.8 * s, y, (h + l / 2) * s), mat=g, ink=INK, seg=10, c=c)
        prim("sphere", f"{name}c{sd}", (0.36 * s, 0.36 * s, 0.36 * s), (x + sd * 0.8 * s, y, (h + l) * s), mat=g, seg=10, ring=6, c=c)


def truck(name, c=None):
    """a 1940s pickup with rounded fenders, a sign board on the bed"""
    T = empty(name, c=c)
    body = toon("truckb", "#2f6f8f", 0.55, 0.35)
    dark = toon("tire", "#1e1c1c", 0.7)
    chrome = toon("chrome", "#d8dde0", 0.6, 0.6)
    prim("cube", name + "_hood", (1.3, 1.6, 0.8), (0, 1.5, 0.95), mat=body, parent=T, ink=INK, c=c)
    prim("sphere", name + "_nose", (1.25, 0.8, 0.8), (0, 2.25, 0.95), mat=body, parent=T, ink=INK, c=c)
    prim("cube", name + "_grill", (0.7, 0.06, 0.5), (0, 2.62, 0.9), mat=chrome, parent=T, ink=INK * 0.6, smooth=False, c=c)
    prim("cube", name + "_cab", (1.6, 1.3, 1.25), (0, 0.25, 1.35), mat=body, parent=T, ink=INK, c=c)
    prim("cube", name + "_win", (1.3, 0.05, 0.5), (0, 0.92, 1.68), (0.15, 0, 0), mat=toon("glassw", "#cfe6f0", 0.75, 0.7), parent=T, smooth=False, c=c)
    for s in (-1, 1):
        prim("cube", f"{name}_sw{s}", (0.05, 0.8, 0.45), (s * 0.81, 0.3, 1.68), mat=toon("glassw", "#cfe6f0", 0.75, 0.7), parent=T, smooth=False, c=c)
    prim("cube", name + "_bed", (1.7, 2.2, 0.55), (0, -1.55, 0.85), mat=toon("bedwood", "#8a6440", 0.55), parent=T, ink=INK, smooth=False, c=c)
    for s in (-1, 1):
        for yy in (1.6, -1.6):
            prim("sphere", f"{name}_fender{s}{yy}", (0.5, 1.2, 0.8), (s * 0.78, yy, 0.62), mat=body, parent=T, ink=INK, c=c)
    whs = []
    for s in (-1, 1):
        for yy in (1.6, -1.6):
            w = empty(f"{name}_wh{s}{yy}", (s * 0.82, yy, 0.42), parent=T, c=c)
            prim("cyl", f"{name}_tire{s}{yy}", (0.84, 0.84, 0.28), (0, 0, 0), (0, math.pi / 2, 0), mat=dark, parent=w, ink=INK, seg=20, c=c)
            prim("cyl", f"{name}_hub{s}{yy}", (0.4, 0.4, 0.3), (0, 0, 0), (0, math.pi / 2, 0), mat=toon("hubred", "#c0402a", 0.55), parent=w, seg=12, c=c)
            prim("cube", f"{name}_spoke{s}{yy}", (0.31, 0.06, 0.36), (0, 0, 0), mat=chrome, parent=w, smooth=False, c=c)
            whs.append(w)
    for s in (-1, 1):
        prim("sphere", f"{name}_lamp{s}", (0.26, 0.2, 0.26), (s * 0.55, 2.4, 1.25), mat=chrome, parent=T, ink=INK * 0.6, c=c)
    # a sign standing on the bed, facing both sides
    for s in (-1, 1):
        sign(f"{name}_sign{s}", "trucksign", 2.0, 1.0, (s * 0.87, -1.55, 1.75), (math.pi / 2, 0, s * math.pi / 2), parent=T, c=c, shade=0.8)
    prim("cube", name + "_signb", (0.08, 2.1, 1.1), (0, -1.55, 1.75), mat=toon("bedwood", "#8a6440", 0.55), parent=T, ink=INK, smooth=False, c=c)
    return T, whs


def build_road():
    X = SETX["road"]; c = coll("road"); CUR["coll"] = c
    R = {}
    prim("plane", "rground", (1200, 1200, 1), (X, 0, 0), mat=toon("desert", "#d8b07a", 0.6, 0.05, col2="#c89a64", nscale=0.05), smooth=False)
    prim("plane", "asphalt", (7, 1200, 1), (X, 0, 0.01), mat=toon("asph", "#4a4644", 0.6, 0.05, col2="#3e3a38", nscale=0.3), smooth=False)
    for k in range(-60, 60):
        prim("cube", f"dash{k}", (0.18, 3.0, 0.01), (X, k * 9.0, 0.015), mat=toon("dash", "#f2d23a", 0.75), smooth=False)
    for k in range(-30, 30):
        prim("cyl", f"tpole{k}", (0.22, 0.22, 7), (X + 6.5, k * 30.0, 3.5), mat=toon("pole", "#6a4a30", 0.55), ink=INK, seg=8)
        prim("cube", f"tbar{k}", (1.6, 0.12, 0.12), (X + 6.5, k * 30.0, 6.6), mat=toon("pole", "#6a4a30", 0.55), smooth=False)
    for z in (6.7,):
        for s in (-0.7, 0.7):
            prim("cyl", f"wire{s}", (0.03, 0.03, 1800), (X + 6.5 + s, 0, z), (math.pi / 2, 0, 0), mat=toon("wire", "#2a2a2a", 0.7), seg=6)
    mesa_row("rmesa", X - 40, 260, 12, c=c, hmin=26)
    mesa_row("rmesb", X + 160, 120, 6, c=c, hmin=18, seed=3)
    for k in range(40):
        a = k * 2.399; r = 15 + (k * 31 % 140)
        prim("sphere", f"rsage{k}", (1.4, 1.4, 0.8), (X + math.cos(a) * r + (12 if math.cos(a) > 0 else -12), math.sin(a) * r, 0.2), mat=toon("sage", "#8a9a72", 0.6), seg=8, ring=5)
    # a road sign
    prim("cyl", "rspost", (0.12, 0.12, 2.6), (X - 5, 40, 1.3), mat=toon("pole", "#6a4a30", 0.55), ink=INK, seg=8)
    tr, whs = truck("truck", c=c)
    R["truck"] = tr; R["wheels"] = whs
    R["mike"] = Rooster("rmike", head=False, c=c)
    R["farmer"] = Person("rlloyd", "farmer", c=c)
    return R


def string_lights(name, p0, p1, n, sag=0.4, c=None, cols=("#ffd84a", "#ff6a4a", "#6ad0ff", "#9aff6a")):
    out = []
    pts = []
    for k in range(n + 1):
        u = k / n
        p = [p0[i] + (p1[i] - p0[i]) * u for i in range(3)]
        p[2] -= sag * 4 * u * (1 - u)
        pts.append(p)
    curve_tube(name + "_w", [pts[0], pts[n // 2], pts[-1]], 0.01, toon("wire", "#2a2a2a", 0.7), c=c)
    for k, p in enumerate(pts[1:-1]):
        out.append(prim("sphere", f"{name}{k}", (0.12, 0.12, 0.15), (p[0], p[1], p[2] - 0.08), mat=glow("bulb" + cols[k % 4], cols[k % 4], 3.0), seg=8, ring=6, c=c))
    return out


def build_tent():
    X = SETX["tent"]; c = coll("tent"); CUR["coll"] = c
    R = {}
    prim("plane", "tground", (300, 300, 1), (X, 0, 0), mat=toon("tdirt", "#b89068", 0.6, 0.05, col2="#a07a52", nscale=0.4), smooth=False)
    # a striped sideshow tent behind the booth
    stripes = [toon("tstr_r", "#c0302a", 0.55, 0.2), toon("tstr_w", "#f4ecd8", 0.62, 0.2)]
    for k in range(16):
        a = k / 16 * 2 * math.pi
        prim("cube", f"twall{k}", (1.62, 0.1, 3.2), (X + 4 * math.sin(a), -9 + 4 * math.cos(a), 1.6), (0, 0, -a), mat=stripes[k % 2], ink=INK, smooth=False)
    for k in range(16):   # striped conical roof: 16 thin cone wedges
        pass
    rf = prim("cone", "troofc", (9.0, 9.0, 3.4), (X, -9, 4.9), mat=stripes[0], ink=INK, r2=0.0, seg=16, smooth=False)
    rf.data.materials.append(stripes[1])
    for i, poly in enumerate(rf.data.polygons):
        poly.material_index = i % 2 if len(poly.vertices) <= 4 else 0
    prim("cyl", "tpole", (0.12, 0.12, 1.4), (X, -9, 6.9), mat=toon("pole", "#6a4a30", 0.55), seg=8)
    prim("cone", "tflag", (0.06, 0.7, 0.45), (X, -8.7, 7.4), (0, math.pi / 2, 0), mat=toon("flagy", "#ffd84a", 0.6), seg=3)
    # the booth: a wooden stage, a banner, a little pedestal for Mike
    wood = toon("wood", "#a07a50", 0.55, col2="#8a6640", nscale=6)
    prim("cube", "booth", (4.4, 2.2, 0.9), (X, -3.6, 0.45), mat=wood, ink=INK, smooth=False)
    prim("cube", "boothskirt", (4.5, 0.05, 0.85), (X, -2.48, 0.43), mat=toon("skirt", "#c0302a", 0.55), smooth=False)
    for s in (-1, 1):
        prim("cyl", f"bpost{s}", (0.16, 0.16, 3.6), (X + s * 2.1, -2.9, 2.6), mat=wood, ink=INK, seg=10)
    sign("banner", "banner", 4.4, 1.32, (X, -2.79, 3.7), (math.pi / 2, 0, math.pi), c=c, shade=0.85, ink=INK)
    prim("cube", "bannerback", (4.5, 0.04, 1.42), (X, -2.84, 3.7), mat=toon("dark", "#2a2018", 0.8), smooth=False)
    prim("cyl", "pedestal", (0.7, 0.7, 0.4), (X, -3.3, 1.1), mat=toon("ped", "#e8c44a", 0.6, 0.3), ink=INK, seg=24)
    prim("cyl", "pedtop", (0.75, 0.75, 0.06), (X, -3.3, 1.33), mat=toon("pedr", "#c0302a", 0.55), ink=INK, seg=24)
    # the ticket stand with a coin box, string lights, the queue
    prim("cube", "tstand", (0.9, 0.6, 1.1), (X + 3.1, -1.8, 0.55), mat=toon("tstand", "#f4ecd8", 0.62), ink=INK, smooth=False)
    prim("cube", "tstandtop", (1.0, 0.7, 0.06), (X + 3.1, -1.8, 1.12), mat=toon("pedr", "#c0302a", 0.55), ink=INK, smooth=False)
    text("25¢", "tprice", 0.32, (X + 3.1, -1.49, 0.7), (math.pi / 2, 0, math.pi), mat=toon("pricet", "#c0302a", 0.6), extrude=0.01, font=font(), c=c)
    R["coinbox"] = prim("cube", "coinbox", (0.34, 0.26, 0.2), (X + 3.1, -1.8, 1.25), mat=toon("tin", "#a8b0b4", 0.6, 0.4), ink=INK, smooth=False)
    R["coins"] = [prim("cyl", f"coin{k}", (0.08, 0.08, 0.012), (X, 0, -5), mat=toon("coin", "#d8dde0", 0.6, 0.8), ink=INK * 0.4, seg=14) for k in range(6)]
    R["lights"] = string_lights("sl1", (X - 2.1, -2.9, 4.4), (X - 7, 3, 3.6), 10, c=c) + string_lights("sl2", (X + 2.1, -2.9, 4.4), (X + 7, 3, 3.6), 10, c=c) + \
        string_lights("sl3", (X - 7, 3, 3.6), (X + 7, 3, 3.6), 14, 0.6, c=c)
    for s in (-1, 1):
        prim("cyl", f"lpole{s}", (0.14, 0.14, 3.8), (X + s * 7, 3, 1.9), mat=wood, ink=INK, seg=8)
    R["mike"] = Rooster("tmike", head=False, c=c)
    R["farmer"] = Person("tlloyd", "farmer", c=c)
    R["crowd"] = [Person(f"tq{k}", o, c=c) for k, o in enumerate(["man1", "woman1", "kid", "man2", "woman2", "man1", "wife"])]
    # night: a single work lamp over the pedestal and the forgotten syringe-dropper on the stage
    R["dropper"] = dropper("tdrop", c=c, size=3.2)
    lamp = bpy.data.lights.new("tentspot", "SPOT"); lamp.energy = 0; lamp.spot_size = 0.7; lamp.spot_blend = 0.4; lamp.color = (1, 0.85, 0.6)
    sp = bpy.data.objects.new("tentspot", lamp); c.objects.link(sp); sp.location = (X + 0.2, -1.6, 4.4); sp.rotation_euler = (0.5, 0, 0)
    R["spot"] = sp
    return R


def build_desk():
    X = SETX["desk"]; c = coll("desk"); CUR["coll"] = c
    R = {}
    prim("plane", "dtop", (6, 6, 1), (X, 0, 0), mat=toon("desk", "#8a5a34", 0.6, 0.05, col2="#7a4a2a", nscale=3), smooth=False)
    prim("cube", "blotter", (1.4, 1.0, 0.01), (X + 0.1, 0.1, 0.005), mat=toon("blot", "#3a5a4a", 0.6), smooth=False)
    R["mag"] = empty("magp", (X - 0.15, 0.1, 0.02))
    sign("magcover", "magazine", 0.6, 0.8, (0, 0, 0.012), (0, 0, 0), parent=R["mag"], c=c, shade=0.85, ink=INK * 0.5)
    prim("cube", "magpages", (0.6, 0.8, 0.02), (0, 0, 0), mat=toon("pages", "#f4f0e4", 0.7), parent=R["mag"], ink=INK * 0.5, smooth=False)
    R["cert"] = empty("certp", (X + 0.2, 0.05, 0.01))
    sign("certpaper", "certificate", 0.7, 0.92, (0, 0, 0.004), (0, 0, 0), parent=R["cert"], c=c, shade=0.85, ink=INK * 0.5)
    R["stamp"] = empty("stampp", (X + 0.35, -0.2, 0.6))
    prim("cyl", "stamph", (0.08, 0.08, 0.2), (0, 0, 0.18), mat=toon("haft", "#a8783e", 0.55), parent=R["stamp"], ink=INK, seg=12, c=c)
    prim("sphere", "stampk", (0.13, 0.13, 0.11), (0, 0, 0.3), mat=toon("haft", "#a8783e", 0.55), parent=R["stamp"], ink=INK, seg=12, c=c)
    prim("cube", "stampb", (0.26, 0.16, 0.08), (0, 0, 0.04), mat=toon("iron", "#2e2e30", 0.6, 0.4), parent=R["stamp"], ink=INK, smooth=False, c=c)
    m = bpy.data.materials.new("stampink"); nt = m.node_tree; nt.nodes.clear()
    it = nt.nodes.new("ShaderNodeTexImage"); it.image = img("stamp")
    em = nt.nodes.new("ShaderNodeEmission"); tr = nt.nodes.new("ShaderNodeBsdfTransparent"); mx = nt.nodes.new("ShaderNodeMixShader")
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    nt.links.new(it.outputs["Color"], em.inputs[0]); nt.links.new(it.outputs["Alpha"], mx.inputs[0])
    nt.links.new(tr.outputs[0], mx.inputs[1]); nt.links.new(em.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], out.inputs[0])
    m.surface_render_method = "BLENDED"
    R["mark"] = prim("plane", "stampmark", (0.36, 0.22, 1), (0.12, -0.25, 0.007), (0, 0, 0.12), mat=m, parent=R["cert"], smooth=False, c=c)
    # a fountain pen, a coffee cup, a pair of glasses, a lamp pool
    prim("cyl", "pen", (0.025, 0.025, 0.36), (X + 0.75, 0.3, 0.02), (math.pi / 2, 0, 0.5), mat=toon("penb", "#1e1e24", 0.6, 0.5), ink=INK * 0.5, seg=10)
    prim("cyl", "dcup", (0.2, 0.2, 0.2), (X - 0.75, 0.55, 0.1), mat=toon("enamel", "#e8e8e0", 0.6), ink=INK, seg=16)
    prim("cyl", "dcof", (0.18, 0.18, 0.005), (X - 0.75, 0.55, 0.2), mat=toon("coffee", "#3a2214", 0.7), seg=16)
    for s in (-1, 1):
        prim("torus", f"glass{s}", (0.14, 0.14, 0.14), (X + 0.62 + s * 0.08, -0.45, 0.01), mat=toon("iron", "#2e2e30", 0.6, 0.4), r2=0.02, seg=20, ring=5)
    R["coins"] = [prim("cyl", f"dcoin{k}", (0.09, 0.09, 0.012), (X - 0.6 + (k % 4) * 0.05, -0.4 + k * 0.03, 0.006 + k * 0.012), mat=toon("coin", "#d8dde0", 0.6, 0.8), ink=INK * 0.4, seg=14) for k in range(5)]
    return R


def build_motel():
    X = SETX["motel"]; c = coll("motel"); CUR["coll"] = c
    R = {}
    prim("plane", "mground", (800, 800, 1), (X, 0, 0), mat=toon("ndesert", "#c8a070", 0.55, 0.05, col2="#b08a5a", nscale=0.05), smooth=False)
    prim("plane", "mlot", (26, 12, 1), (X, -2, 0.01), mat=toon("asph", "#4a4644", 0.6, 0.05, col2="#3e3a38", nscale=0.3), smooth=False)
    wall = toon("mwall", "#e8d8b8", 0.6, 0.15, col2="#d8c4a0", nscale=2)
    prim("cube", "motel", (22, 5, 3.0), (X, -10, 1.5), mat=wall, ink=INK, smooth=False)
    prim("cube", "mroof", (23, 6.4, 0.3), (X, -9.4, 3.1), (0.05, 0, 0), mat=toon("mroofc", "#3a7a7a", 0.55), ink=INK, smooth=False)
    prim("cube", "mwalk", (22, 1.6, 0.2), (X, -6.8, 0.1), mat=toon("walk", "#b8b0a0", 0.6), ink=INK, smooth=False)
    R["windows"] = []
    for k in range(7):
        x = X - 9 + k * 3
        prim("cube", f"mdoor{k}", (0.9, 0.06, 2.0), (X - 9.6 + k * 3, -7.47, 1.1), mat=toon("mdoorc", "#3a7a7a" if k % 2 else "#c86a4a", 0.55), ink=INK, smooth=False)
        w = prim("cube", f"mwin{k}", (1.1, 0.06, 0.8), (x + 0.6, -7.47, 1.6), mat=glow(f"mwin{k % 3}", ["#ffd98a", "#ffc070", "#2a3040"][k % 3] if k != 3 else "#ffd98a", 1.5 if k % 3 != 2 else 0.4), smooth=False)
        prim("cube", f"mnum{k}", (0.24, 0.04, 0.24), (X - 9.6 + k * 3, -7.44, 2.3), mat=toon("brass", "#d8b050", 0.6, 0.5), smooth=False)
        R["windows"].append(w)
    for k in range(8):
        prim("cyl", f"mpost{k}", (0.12, 0.12, 2.8), (X - 10.5 + k * 3, -6.1, 1.5), mat=toon("trim", "#f2ece0", 0.65), seg=8)
    # the neon sign on a tall post: the word MOTEL glows pink, an arrow blinks
    prim("cyl", "spost", (0.3, 0.3, 7.5), (X + 9, -3, 3.75), mat=toon("pole2", "#5a5a5a", 0.6), ink=INK, seg=10)
    prim("cube", "sbox", (4.8, 0.4, 1.6), (X + 9, -3, 7.4), mat=toon("sboxc", "#1e2a3a", 0.7), ink=INK, smooth=False)
    R["neon"] = text("MOTEL", "neon", 1.05, (X + 9, -2.77, 7.38), (math.pi / 2, 0, math.pi), mat=glow("neonpink", "#ff4aa0", 6.0), extrude=0.03, font=font(), c=c)
    R["neon2"] = text("VACANCY", "neon2", 0.42, (X + 9, -2.83, 6.25), (math.pi / 2, 0, math.pi), mat=glow("neongreen", "#5aff9a", 5.0), extrude=0.02, font=font(), c=c)
    prim("cube", "sbox2", (3.4, 0.3, 0.7), (X + 9, -3, 6.25), mat=toon("sboxc", "#1e2a3a", 0.7), ink=INK, smooth=False)
    R["neonmat"] = R["neon"].data.materials[0]
    for k in range(5):
        saguaro(f"sag{k}", X - 30 + k * 14 + (k % 2) * 4, -22 - (k * 7 % 9), 1.0 + (k % 3) * 0.25, c=c)
    for k in range(4):
        saguaro(f"sagf{k}", X - 18 + k * 13, 10 + (k % 2) * 6, 1.1, c=c)
    mesa_row("mmesa", X, -230, 10, col="#5a3a5a", top="#7a4a6a", c=c, hmin=24)
    prim("sphere", "moon", (14, 14, 14), (X - 60, -320, 90), mat=glow("moon", "#fff4d8", 2.5), seg=24, ring=12)
    R["truck"], R["wheels"] = truck("mtruck", c=c)
    R["stars"] = []
    return R


def build_room():
    X = SETX["room"]; c = coll("room"); CUR["coll"] = c
    R = {}
    prim("plane", "rfloor", (8, 8, 1), (X, 0, 0), mat=toon("carpet", "#6a4a5a", 0.55, 0.05, col2="#5a3a4a", nscale=4), smooth=False)
    wall = toon("rwall", "#c8b898", 0.6, 0.05, col2="#b8a888", nscale=3)
    prim("plane", "rback", (8, 3.2, 1), (X, -2.4, 1.6), (math.pi / 2, 0, 0), mat=wall, smooth=False)
    prim("plane", "rside", (8, 3.2, 1), (X + 2.6, 0, 1.6), (math.pi / 2, 0, math.pi / 2), mat=wall, smooth=False)
    # the window with neon light coming through blinds
    prim("cube", "rwin", (1.4, 0.04, 1.2), (X + 2.58, -0.4, 1.7), (0, 0, math.pi / 2), mat=glow("rwing", "#ff6ab8", 1.2), smooth=False)
    for k in range(7):
        prim("cube", f"blind{k}", (1.45, 0.06, 0.06), (X + 2.5, -0.4, 1.2 + k * 0.17), (0, 0, math.pi / 2), mat=toon("blind", "#e8dcc0", 0.6), smooth=False)
    # bed with a sleeping Lloyd; a nightstand lamp; a crate with Mike
    bed = toon("bedf", "#7a4a2a", 0.55)
    prim("cube", "bedframe", (2.2, 1.6, 0.45), (X - 0.6, -1.4, 0.22), mat=bed, ink=INK, smooth=False)
    prim("cube", "bedhead", (0.1, 1.6, 1.0), (X - 1.7, -1.4, 0.6), mat=bed, ink=INK, smooth=False)
    prim("cube", "mattress", (2.1, 1.5, 0.22), (X - 0.6, -1.4, 0.55), mat=toon("sheet", "#e8e4dc", 0.65), ink=INK, smooth=False)
    R["blanket"] = prim("cube", "blanket", (1.6, 1.56, 0.2), (X - 0.25, -1.4, 0.7), mat=toon("blanket", "#4a6a9a", 0.55, col2="#3a5a8a", nscale=5), ink=INK)
    prim("sphere", "pillow", (0.4, 0.9, 0.22), (X - 1.4, -1.4, 0.74), mat=toon("sheet", "#e8e4dc", 0.65), ink=INK)
    prim("cube", "nstand", (0.5, 0.5, 0.6), (X - 1.6, 0.05, 0.3), mat=bed, ink=INK, smooth=False)
    R["lamp"] = prim("cone", "lampshade", (0.4, 0.4, 0.3), (X - 1.6, 0.05, 0.98), mat=glow("lampg", "#ffd98a", 0.0), ink=INK, r2=0.6, seg=16)
    prim("cyl", "lampbase", (0.08, 0.08, 0.3), (X - 1.6, 0.05, 0.72), mat=toon("brass", "#d8b050", 0.6, 0.5), seg=10)
    prim("cube", "crate", (0.9, 0.7, 0.45), (X + 1.2, 0.3, 0.23), mat=toon("wood", "#a07a50", 0.55, col2="#8a6640", nscale=6), ink=INK, smooth=False)
    prim("cube", "crateh", (0.92, 0.72, 0.02), (X + 1.2, 0.3, 0.46), mat=toon("straw", "#e0c070", 0.6), smooth=False)
    R["mike"] = Rooster("rmmike", head=False, c=c)
    R["farmer"] = Person("rmlloyd", "farmer", c=c)
    lt = bpy.data.lights.new("roomlamp", "POINT"); lt.energy = 0; lt.color = (1, 0.8, 0.5); lt.shadow_soft_size = 0.2
    lo = bpy.data.objects.new("roomlamp", lt); c.objects.link(lo); lo.location = (X - 1.6, 0.05, 1.15); R["lampl"] = lo
    nl = bpy.data.lights.new("neonl", "AREA"); nl.energy = 0; nl.color = (1, 0.35, 0.7); nl.size = 1.2
    no = bpy.data.objects.new("neonl", nl); c.objects.link(no); no.location = (X + 2.4, -0.4, 1.7); no.rotation_euler = (0, -math.pi / 2, 0); R["neonl"] = no
    return R


def build_fest():
    X = SETX["fest"]; c = coll("fest"); CUR["coll"] = c
    R = {}
    prim("plane", "fground", (900, 900, 1), (X, 0, 0), mat=toon("grass", "#93a35a", 0.55, 0.1, col2="#b0a466", nscale=0.08), smooth=False)
    prim("plane", "fstreet", (10, 300, 1), (X, 0, 0.01), mat=toon("asph", "#4a4644", 0.6, 0.05, col2="#3e3a38", nscale=0.3), smooth=False)
    # main-street storefronts on both sides
    cols = ["#d8845a", "#e8c070", "#8ab0a0", "#c86a5a", "#e8dcc0", "#a07aa0"]
    for s in (-1, 1):
        for k in range(8):
            h = 4.5 + (k * 7 % 3) * 1.2
            prim("cube", f"store{s}{k}", (0.2 + 6, 7.4, h), (X + s * 8.5, -20 + k * 7.6, h / 2), mat=toon("store" + cols[(k + s) % 6], cols[(k + s) % 6], 0.6, 0.15), ink=INK, smooth=False)
            prim("cube", f"awn{s}{k}", (1.6, 6.4, 0.12), (X + s * 5.2, -20 + k * 7.6, 2.8), (0, -s * 0.35, 0), mat=toon("awn" + str(k % 2), ["#c0302a", "#2a6a9a"][k % 2], 0.55), ink=INK, smooth=False)
            prim("cube", f"swin{s}{k}", (0.06, 3.6, 1.4), (X + s * 5.48, -20 + k * 7.6, 1.5), mat=toon("glassw", "#cfe6f0", 0.75, 0.7), smooth=False)
    # bunting across the street
    flags = ["#ffd84a", "#c0302a", "#2a8ad8", "#f4ecd8"]
    R["bunting"] = []
    for j in range(5):
        y = -14 + j * 8
        for k in range(12):
            u = (k + 0.5) / 12
            x = X - 5.5 + u * 11
            z = 5.4 - 0.9 * 4 * u * (1 - u)
            f = prim("cone", f"flag{j}{k}", (0.5, 0.06, 0.6), (x, y, z - 0.3), (math.pi, 0, 0), mat=toon("fl" + flags[k % 4], flags[k % 4], 0.6, 0.2), seg=3, ink=INK * 0.5)
            R["bunting"].append(f)
        curve_tube(f"fline{j}", [(X - 5.5, y, 5.4), (X, y, 4.5), (X + 5.5, y, 5.4)], 0.015, toon("wire", "#2a2a2a", 0.7), c=c)
    sign("festbanner", "festbanner", 9.0, 2.2, (X, 18, 6.2), (math.pi / 2, 0, 0), c=c, shade=0.85, ink=INK)
    for s in (-1, 1):
        prim("cyl", f"fbpost{s}", (0.2, 0.2, 7.4), (X + s * 4.6, 18.05, 3.7), mat=toon("pole", "#6a4a30", 0.55), ink=INK, seg=8)
    # balloons
    R["balloons"] = []
    for k in range(14):
        col = ["#ff4a4a", "#ffd84a", "#4ab0ff", "#6ae06a", "#ff8ad8"][k % 5]
        b = empty(f"bal{k}", (X + ((k * 37) % 11) - 5.5, -6 + (k * 53 % 20), 0))
        prim("sphere", f"balb{k}", (0.55, 0.55, 0.68), (0, 0, 0), mat=toon("bal" + col, col, 0.6, 0.5), parent=b, ink=INK, c=c)
        R["balloons"].append(b)
    # the statue: a metal Mike on a stone plinth, at the end of the street
    prim("cube", "plinth", (1.8, 1.8, 1.6), (X, 12, 0.8), mat=toon("stone", "#b8b0a0", 0.6, 0.1, col2="#a8a090", nscale=3), ink=INK, smooth=False)
    prim("cube", "plinthtop", (2.0, 2.0, 0.2), (X, 12, 1.7), mat=toon("stone", "#b8b0a0", 0.6, 0.1, col2="#a8a090", nscale=3), ink=INK, smooth=False)
    text("MIKE", "plaque", 0.4, (X, 11.09, 0.95), (math.pi / 2, 0, 0), mat=toon("brass", "#d8b050", 0.6, 0.5), extrude=0.02, font=font(), c=c)
    st = Rooster("statue", head=False, c=c, col="#9aa4ae")
    for ob in st.root.children_recursive:
        if ob.type == "MESH" and ob.data.materials:
            ob.data.materials[0] = toon("metal", "#a8b4be", 0.5, 0.7)
    R["statue"] = st
    R["mike"] = Rooster("fmike", head=False, c=c)
    R["crowd"] = [Person(f"fc{k}", o, c=c) for k, o in enumerate(["runner1", "runner2", "runner3", "man1", "woman1", "kid", "man2", "woman2", "wife", "runner1", "runner3", "kid"])]
    for k, (x, y) in enumerate([(-14, -30), (16, -26), (-18, 30), (18, 34)]):
        tree(f"ftree{k}", X + x, y, 1.2, c=c)
    mesa_row("fmesa", X, 220, 12, c=c, hmin=30)
    return R
