"""Render frames: bvenv/bin/python render.py OUTDIR FIRST LAST [STEP] [W H]  (frame f shows film time f/30 s)"""
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import direct  # noqa: E402

out = sys.argv[1]
if "," in sys.argv[2]:
    FR = [int(x) for x in sys.argv[2].split(",")]
else:
    FR = list(range(int(sys.argv[2]), int(sys.argv[3]) + 1, int(sys.argv[4]) if len(sys.argv) > 4 else 1))
S = direct.build()
sc = S["sc"]
if len(sys.argv) > 6:
    sc.render.resolution_x, sc.render.resolution_y = int(sys.argv[5]), int(sys.argv[6])
os.makedirs(out, exist_ok=True)
for f in FR:
    p = os.path.join(out, f"f{f:05d}.png")
    if os.path.exists(p):
        continue
    t0 = time.time()
    i, name = direct.apply(f / 30.0)
    sc.frame_set(f)
    sc.render.filepath = p
    direct.bpy.ops.render.render(write_still=True)
    print(f"frame {f} shot {i} {name} {time.time() - t0:.1f}s", flush=True)
