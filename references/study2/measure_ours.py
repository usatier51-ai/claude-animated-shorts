"""Run the same per-frame measurements on our own finished shorts, for a like-for-like comparison."""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from measure import measure, summarize, OUT
S = "/home/user/claude-animated-shorts/shorts3d"
OURS = {"forest": f"{S}/forest_man/out/forest_man.mp4", "mountain": f"{S}/mountain_man/out/mountain_man.mp4", "beach": f"{S}/beach_back/out/beach_back.mp4",
        "wells": f"{S}/wells_boy/out/wells_boy.mp4", "trees": f"{S}/million_trees/out/million_trees.mp4"}
res = []
for k, p in OURS.items():
    if not os.path.exists(p):
        print("missing", p); continue
    fps, rows = measure(p); s = summarize("ours_" + k, fps, rows); res.append(s)
    print(json.dumps({a: s[a] for a in s if not a.endswith("_frames")}))
json.dump(res, open(os.path.join(OUT, "summary_ours.json"), "w"), indent=1)
