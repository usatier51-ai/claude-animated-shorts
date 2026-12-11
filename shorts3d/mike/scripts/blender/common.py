"""Shared Blender helpers: toon (cel-shaded) materials, ink outlines (inverted hull), mesh primitives built with bmesh,
text, and per-set collections. Everything is created in code; nothing is loaded from a .blend file."""
import math
import bpy  # noqa: F401  (bpy must load before bmesh)
import bmesh
import bpy
from mathutils import Vector, Euler

MATS = {}


def hexcol(h, a=1.0):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    lin = [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c]
    return (*lin, a)


def toon(name, col, shade=0.5, rim=0.25, emit=0.0, tint=(0.78, 0.84, 1.0), steps=True, alpha=1.0, col2=None, nscale=4.0, img=None, rep=1.0):
    """cel shading: light -> ShaderToRGB -> a two/three-step ramp -> mix shadow/lit colour, as emission (flat, inked look)"""
    key = (name, col, shade, rim, emit, alpha, col2, nscale, img, rep)
    if key in MATS:
        return MATS[key]
    m = bpy.data.materials.new(name)
    nt = m.node_tree
    nt.nodes.clear()
    N = nt.nodes.new
    out = N("ShaderNodeOutputMaterial")
    base = hexcol(col)
    if emit > 0:
        em = N("ShaderNodeEmission"); em.inputs[0].default_value = base; em.inputs[1].default_value = emit
        nt.links.new(em.outputs[0], out.inputs[0])
        MATS[key] = m
        return m
    dif = N("ShaderNodeBsdfDiffuse"); dif.inputs[0].default_value = (1, 1, 1, 1)
    s2r = N("ShaderNodeShaderToRGB"); nt.links.new(dif.outputs[0], s2r.inputs[0])
    bw = N("ShaderNodeRGBToBW"); nt.links.new(s2r.outputs[0], bw.inputs[0])
    ramp = N("ShaderNodeValToRGB"); nt.links.new(bw.outputs[0], ramp.inputs[0])
    cr = ramp.color_ramp
    cr.interpolation = "EASE" if not steps else "CONSTANT"
    cr.elements[0].position = 0.0; cr.elements[0].color = (shade * 0.72, shade * 0.72, shade * 0.72, 1)
    cr.elements[1].position = 0.22; cr.elements[1].color = (shade, shade, shade, 1)
    e2 = cr.elements.new(0.42); e2.color = (1, 1, 1, 1)
    if not steps:
        cr.interpolation = "EASE"
    # shadow side gets a cool tint
    sh = N("ShaderNodeMix"); sh.data_type = "RGBA"; sh.blend_type = "MULTIPLY"
    sh.inputs[0].default_value = 1.0
    sh.inputs[6].default_value = base
    if col2:   # break up big flat areas with a soft noise between two colours
        tc = N("ShaderNodeTexCoord"); nz = N("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = nscale; nz.inputs["Detail"].default_value = 3
        nt.links.new(tc.outputs["Object"], nz.inputs["Vector"])
        mx = N("ShaderNodeMix"); mx.data_type = "RGBA"; nt.links.new(nz.outputs["Fac"], mx.inputs[0])
        mx.inputs[6].default_value = base; mx.inputs[7].default_value = hexcol(col2)
        nt.links.new(mx.outputs[2], sh.inputs[6])
    if img:    # an image texture (signs, posters), UV mapped
        it = N("ShaderNodeTexImage"); it.image = img
        if rep != 1.0:
            tc = N("ShaderNodeTexCoord"); mp = N("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (rep, rep, 1)
            nt.links.new(tc.outputs["UV"], mp.inputs["Vector"]); nt.links.new(mp.outputs[0], it.inputs[0])
        nt.links.new(it.outputs["Color"], sh.inputs[6])
    tintc = N("ShaderNodeMix"); tintc.data_type = "RGBA"
    nt.links.new(bw.outputs[0], tintc.inputs[0])
    tintc.inputs[6].default_value = (*tint, 1); tintc.inputs[7].default_value = (1, 1, 1, 1)
    mul = N("ShaderNodeMix"); mul.data_type = "RGBA"; mul.blend_type = "MULTIPLY"; mul.inputs[0].default_value = 1.0
    nt.links.new(ramp.outputs[0], mul.inputs[6]); nt.links.new(tintc.outputs[2], mul.inputs[7])
    nt.links.new(mul.outputs[2], sh.inputs[7])
    col_out = sh.outputs[2]
    if rim > 0:   # a soft fresnel rim light
        fr = N("ShaderNodeLayerWeight"); fr.inputs[0].default_value = 0.25
        rr = N("ShaderNodeMath"); rr.operation = "POWER"; nt.links.new(fr.outputs[1], rr.inputs[0]); rr.inputs[1].default_value = 3.0
        rm = N("ShaderNodeMath"); rm.operation = "MULTIPLY"; nt.links.new(rr.outputs[0], rm.inputs[0]); rm.inputs[1].default_value = rim
        ad = N("ShaderNodeMix"); ad.data_type = "RGBA"; ad.blend_type = "ADD"
        nt.links.new(rm.outputs[0], ad.inputs[0]); nt.links.new(col_out, ad.inputs[6]); ad.inputs[7].default_value = (1, 0.95, 0.85, 1)
        col_out = ad.outputs[2]
    em = N("ShaderNodeEmission"); nt.links.new(col_out, em.inputs[0])
    if alpha < 1:
        tr = N("ShaderNodeBsdfTransparent"); mx = N("ShaderNodeMixShader"); mx.inputs[0].default_value = alpha
        nt.links.new(tr.outputs[0], mx.inputs[1]); nt.links.new(em.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], out.inputs[0])
        m.surface_render_method = "BLENDED"
    else:
        nt.links.new(em.outputs[0], out.inputs[0])
    m.diffuse_color = base
    MATS[key] = m
    return m


def glow(name, col, strength=4.0):
    return toon(name, col, emit=strength)


_INK = None


def ink_mat():
    global _INK
    if _INK is None:
        m = bpy.data.materials.new("INK")
        nt = m.node_tree; nt.nodes.clear()
        em = nt.nodes.new("ShaderNodeEmission"); em.inputs[0].default_value = hexcol("#16120e"); em.inputs[1].default_value = 1
        out = nt.nodes.new("ShaderNodeOutputMaterial")
        # the hull must not cast shadows (it wraps every inked object): transparent to shadow rays
        lp = nt.nodes.new("ShaderNodeLightPath"); tr = nt.nodes.new("ShaderNodeBsdfTransparent"); mx = nt.nodes.new("ShaderNodeMixShader")
        nt.links.new(lp.outputs["Is Shadow Ray"], mx.inputs[0]); nt.links.new(em.outputs[0], mx.inputs[1]); nt.links.new(tr.outputs[0], mx.inputs[2])
        nt.links.new(mx.outputs[0], out.inputs[0])
        m.use_backface_culling = True
        try:
            m.use_transparent_shadow = True
            m.use_backface_culling_shadow = True
        except Exception:
            pass
        _INK = m
    return _INK


def outline(ob, w=0.012):
    """inverted-hull ink line"""
    if ob.type != "MESH":
        return
    if ink_mat().name not in [m.name for m in ob.data.materials if m]:
        ob.data.materials.append(ink_mat())
    md = ob.modifiers.new("ink", "SOLIDIFY")
    md.thickness = -w; md.offset = 1.0; md.use_flip_normals = True; md.use_rim = False
    md.material_offset = len(ob.data.materials) - 1
    md.use_quality_normals = True


COLL = {}


def coll(name):
    if name not in COLL:
        c = bpy.data.collections.new(name)
        bpy.context.scene.collection.children.link(c)
        COLL[name] = c
    return COLL[name]


CUR = {"coll": None}


def link(ob, c=None):
    (c or CUR["coll"] or bpy.context.scene.collection).objects.link(ob)
    return ob


def mesh_from_bm(name, bm):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me); bm.free()
    return me


def prim(kind, name="p", size=(1, 1, 1), loc=(0, 0, 0), rot=(0, 0, 0), mat=None, parent=None, smooth=True, ink=0.0, seg=24, ring=12,
         r2=None, subd=0, c=None):
    """kind: sphere, cube, cyl, cone, torus, plane. size = full extents (x, y, z); cyl/cone along z."""
    bm = bmesh.new()
    if kind == "sphere":
        bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=ring, radius=0.5)
    elif kind == "cube":
        bmesh.ops.create_cube(bm, size=1.0)
    elif kind in ("cyl", "cone"):
        rb = 0.5
        rt = 0.5 if kind == "cyl" else (r2 if r2 is not None else 0.0)
        bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=seg, radius1=rb, radius2=rt, depth=1.0)
    elif kind == "torus":
        me0 = bpy.data.meshes.new("tmp")
        rr = r2 if r2 is not None else 0.12
        verts, faces = [], []
        for i in range(seg):
            a = 2 * math.pi * i / seg
            for j in range(ring):
                b = 2 * math.pi * j / ring
                R = 0.5 - rr
                verts.append(((R + rr * math.cos(b)) * math.cos(a), (R + rr * math.cos(b)) * math.sin(a), rr * math.sin(b)))
        for i in range(seg):
            for j in range(ring):
                faces.append((i * ring + j, ((i + 1) % seg) * ring + j, ((i + 1) % seg) * ring + (j + 1) % ring, i * ring + (j + 1) % ring))
        me0.from_pydata(verts, [], faces); bm.from_mesh(me0); bpy.data.meshes.remove(me0)
    elif kind == "plane":
        bm.loops.layers.uv.new("UVMap")
        bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=0.5, calc_uvs=True)
    bmesh.ops.scale(bm, vec=Vector(size), verts=bm.verts)
    if subd:
        bmesh.ops.subdivide_edges(bm, edges=bm.edges, cuts=subd, use_grid_fill=True, smooth=1.0)
    me = mesh_from_bm(name, bm)
    if smooth:
        for p in me.polygons:
            p.use_smooth = True
    ob = bpy.data.objects.new(name, me)
    ob.location = loc; ob.rotation_euler = rot
    if mat:
        me.materials.append(mat)
    if parent:
        ob.parent = parent
    link(ob, c)
    if ink:
        outline(ob, ink)
    return ob


def empty(name="e", loc=(0, 0, 0), rot=(0, 0, 0), parent=None, c=None):
    ob = bpy.data.objects.new(name, None)
    ob.location = loc; ob.rotation_euler = rot
    if parent:
        ob.parent = parent
    link(ob, c)
    return ob


def text(body, name="txt", size=0.3, loc=(0, 0, 0), rot=(math.pi / 2, 0, 0), mat=None, parent=None, extrude=0.01, align="CENTER",
         font=None, c=None):
    cu = bpy.data.curves.new(name, "FONT")
    cu.body = body; cu.size = size; cu.extrude = extrude; cu.align_x = align; cu.align_y = "CENTER"
    if font:
        cu.font = font
    ob = bpy.data.objects.new(name, cu)
    ob.location = loc; ob.rotation_euler = rot
    if mat:
        cu.materials.append(mat)
    if parent:
        ob.parent = parent
    link(ob, c)
    return ob


IMGS = {}


def img(name):
    """an image from out/tex"""
    import os
    if name not in IMGS:
        p = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "out", "tex", name + ".png")
        IMGS[name] = bpy.data.images.load(os.path.abspath(p))
    return IMGS[name]


def sign(name, image, w, h, loc, rot, parent=None, c=None, shade=0.7, ink=0.0, emit=0.0):
    """a flat textured board (w x h metres) standing upright facing -y before rotation"""
    m = toon(name + "_m", "#ffffff", shade, 0.0, img=img(image)) if not emit else None
    if emit:
        m = bpy.data.materials.new(name + "_em"); nt = m.node_tree; nt.nodes.clear()
        it = nt.nodes.new("ShaderNodeTexImage"); it.image = img(image)
        em = nt.nodes.new("ShaderNodeEmission"); em.inputs[1].default_value = emit
        out = nt.nodes.new("ShaderNodeOutputMaterial"); nt.links.new(it.outputs[0], em.inputs[0]); nt.links.new(em.outputs[0], out.inputs[0])
    ob = prim("plane", name, (w, h, 1), loc, rot, mat=m, parent=parent, smooth=False, c=c)
    return ob


FONTS = {}


def font(path="/usr/share/fonts/opentype/inter/InterDisplay-Black.otf"):
    if path not in FONTS:
        FONTS[path] = bpy.data.fonts.load(path)
    return FONTS[path]


def curve_tube(name, pts, radius=0.02, mat=None, parent=None, c=None, res=8):
    cu = bpy.data.curves.new(name, "CURVE"); cu.dimensions = "3D"; cu.bevel_depth = radius; cu.bevel_resolution = 3
    cu.resolution_u = res
    sp = cu.splines.new("BEZIER"); sp.bezier_points.add(len(pts) - 1)
    for bp, p in zip(sp.bezier_points, pts):
        bp.co = p; bp.handle_left_type = bp.handle_right_type = "AUTO"
    ob = bpy.data.objects.new(name, cu)
    if mat:
        cu.materials.append(mat)
    if parent:
        ob.parent = parent
    link(ob, c)
    return ob


def look_at(ob, target, roll=0.0):
    d = Vector(target) - ob.matrix_world.translation if ob.parent is None else Vector(target) - Vector(ob.location)
    q = d.to_track_quat("-Z", "Y")
    ob.rotation_euler = q.to_euler()
    if roll:
        ob.rotation_euler.rotate_axis("Z", roll)


__all__ = ["img", "sign", "hexcol", "toon", "glow", "ink_mat", "outline", "coll", "link", "prim", "empty", "text", "font", "curve_tube", "look_at", "CUR",
           "Vector", "Euler", "math", "bpy"]
