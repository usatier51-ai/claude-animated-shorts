"""Scene setup: Eevee toon look, world colour per shot, sun, camera. Builds every set once."""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *  # noqa
from common import bpy, math, Vector, hexcol, COLL


def setup(w=720, h=1280):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = "BLENDER_EEVEE"
    sc.eevee.taa_render_samples = int(os.environ.get("TAA", "8"))
    sc.render.resolution_x, sc.render.resolution_y = w, h
    sc.render.fps = 30
    sc.view_settings.view_transform = "Standard"
    sc.render.film_transparent = False
    try:
        sc.eevee.use_shadows = True
        sc.eevee.shadow_ray_count = 1; sc.eevee.shadow_step_count = 4
    except Exception:
        pass
    wd = bpy.data.worlds.new("world"); sc.world = wd
    wd.use_nodes = True if hasattr(wd, "use_nodes") else None
    nt = wd.node_tree; nt.nodes.clear()
    tc = nt.nodes.new("ShaderNodeTexCoord"); sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    rp = nt.nodes.new("ShaderNodeValToRGB"); bg = nt.nodes.new("ShaderNodeBackground"); out = nt.nodes.new("ShaderNodeOutputWorld")
    nt.links.new(tc.outputs["Generated"], sep.inputs[0]); nt.links.new(sep.outputs[2], rp.inputs[0])
    nt.links.new(rp.outputs[0], bg.inputs[0]); nt.links.new(bg.outputs[0], out.inputs[0])
    rp.color_ramp.elements[0].position = 0.5; rp.color_ramp.elements[1].position = 0.75
    # the sky shows at full strength to the camera but lights the scene only faintly, so the sun shapes the cel shading
    lp = nt.nodes.new("ShaderNodeLightPath"); sv = nt.nodes.new("ShaderNodeValue"); sv.outputs[0].default_value = 1.0
    mr = nt.nodes.new("ShaderNodeMapRange"); mr.inputs["To Min"].default_value = 0.22; mr.inputs["To Max"].default_value = 1.0
    nt.links.new(lp.outputs["Is Camera Ray"], mr.inputs["Value"])
    ml = nt.nodes.new("ShaderNodeMath"); ml.operation = "MULTIPLY"
    nt.links.new(mr.outputs[0], ml.inputs[0]); nt.links.new(sv.outputs[0], ml.inputs[1]); nt.links.new(ml.outputs[0], bg.inputs[1])
    sky = {"ramp": rp, "bg": bg, "str": sv}
    ld = bpy.data.lights.new("sun", "SUN"); ld.energy = 3.0; ld.angle = 0.05
    sun = bpy.data.objects.new("sun", ld); sc.collection.objects.link(sun)
    cd = bpy.data.cameras.new("cam"); cd.lens = 35; cd.clip_end = 2000; cd.clip_start = 0.05
    cam = bpy.data.objects.new("cam", cd); sc.collection.objects.link(cam); sc.camera = cam
    return sc, sky, sun, cam


def set_sky(sky, bottom, top, strength=1.0):
    sky["ramp"].color_ramp.elements[0].color = hexcol(bottom)
    sky["ramp"].color_ramp.elements[1].color = hexcol(top)
    sky["str"].outputs[0].default_value = strength


def only(name):
    for k, c in COLL.items():
        c.hide_render = (k != name)
        c.hide_viewport = (k != name)


def aim(cam, pos, target, lens=35, roll=0.0):
    cam.location = pos
    d = Vector(target) - Vector(pos)
    cam.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    if roll:
        cam.rotation_euler.rotate_axis("Z", roll)
    cam.data.lens = lens


def sun_dir(sun, az, el, energy=3.0, col=(1, 0.95, 0.85)):
    """az: compass degrees light comes FROM (0 = +y), el: elevation degrees"""
    a, e = math.radians(az), math.radians(el)
    d = Vector((-math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), -math.sin(e)))
    sun.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    sun.data.energy = energy; sun.data.color = col


def set_emit(mat, v):
    for n in mat.node_tree.nodes:
        if n.type == "EMISSION":
            n.inputs[1].default_value = v
