"""Per-frame measurements of the study-2 reference videos (private study; videos stay in study2/vids, never uploaded).

For EVERY frame at 30 fps: change vs previous frame (cut / flash detection), global camera motion between consecutive
frames from tracked features (pan dx/dy in 720p px, zoom as scale ratio, roll in degrees), luminance mean/std/p2/p98,
saturation, hue of the top quarter (sky) and its colour, warm/cool balance. Writes study2/data/<vid>.csv and a summary
in study2/data/summary.json.

    python3 study2/measure.py            # all videos
"""
import csv
import glob
import json
import os
import sys

import cv2
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "data")
os.makedirs(OUT, exist_ok=True)


def measure(path):
    cap = cv2.VideoCapture(path)
    fps = cap.get(cv2.CAP_PROP_FPS)
    rows, prev_g, prev_small, prev_hist = [], None, None, None
    i = 0
    while True:
        ok, fr = cap.read()
        if not ok:
            break
        h, w = fr.shape[:2]
        k = 720 / w
        g = cv2.cvtColor(cv2.resize(fr, (360, 640)), cv2.COLOR_BGR2GRAY)
        small = cv2.resize(fr, (90, 160)).astype(np.float32) / 255
        hsv = cv2.cvtColor(cv2.resize(fr, (180, 320)), cv2.COLOR_BGR2HSV)
        hist = cv2.calcHist([hsv], [0, 1], None, [18, 8], [0, 180, 0, 256]); cv2.normalize(hist, hist)
        lum = (0.2126 * small[..., 2] + 0.7152 * small[..., 1] + 0.0722 * small[..., 0])
        top = small[: 40]  # top quarter: usually sky / background
        tb, tg, tr = [float(x) for x in top.reshape(-1, 3).mean(0)]
        sat = float(hsv[..., 1].mean() / 255)
        warm = float(small[..., 2].mean() - small[..., 0].mean())
        diff = hcorr = 0.0
        dx = dy = 0.0; scale = 1.0; roll = 0.0; npts = 0
        if prev_g is not None:
            diff = float(np.abs(small - prev_small).mean())
            hcorr = float(cv2.compareHist(prev_hist, hist, cv2.HISTCMP_CORREL))
            p0 = cv2.goodFeaturesToTrack(prev_g, 300, 0.01, 8)
            if p0 is not None and len(p0) >= 8:
                p1, st, _ = cv2.calcOpticalFlowPyrLK(prev_g, g, p0, None, winSize=(21, 21), maxLevel=3)
                good = st.reshape(-1) == 1
                if good.sum() >= 8:
                    M, inl = cv2.estimateAffinePartial2D(p0[good], p1[good], method=cv2.RANSAC, ransacReprojThreshold=2.0)
                    if M is not None:
                        s = float(np.hypot(M[0, 0], M[1, 0]))
                        scale = s; roll = float(np.degrees(np.arctan2(M[1, 0], M[0, 0])))
                        # translation of the frame centre, in 720p pixels
                        cx, cy = 180, 320
                        dx = float((M[0, 0] * cx + M[0, 1] * cy + M[0, 2] - cx) * 2)
                        dy = float((M[1, 0] * cx + M[1, 1] * cy + M[1, 2] - cy) * 2)
                        npts = int(inl.sum()) if inl is not None else 0
        rows.append(dict(f=i, t=round(i / fps, 3), diff=round(diff, 4), hcorr=round(hcorr, 3), dx=round(dx, 2), dy=round(dy, 2),
                         scale=round(scale, 5), roll=round(roll, 3), pts=npts,
                         lum=round(float(lum.mean()), 4), lstd=round(float(lum.std()), 4), p2=round(float(np.percentile(lum, 2)), 4),
                         p98=round(float(np.percentile(lum, 98)), 4), sat=round(sat, 4), warm=round(warm, 4),
                         sky=f"#{int(tr * 255):02x}{int(tg * 255):02x}{int(tb * 255):02x}"))
        prev_g, prev_small, prev_hist = g, small, hist
        i += 1
    return fps, rows


def summarize(name, fps, rows):
    n = len(rows)
    diff = np.array([r["diff"] for r in rows]); hc = np.array([r["hcorr"] for r in rows]); lum = np.array([r["lum"] for r in rows])
    sp = np.array([np.hypot(r["dx"], r["dy"]) for r in rows]); zoom = np.array([r["scale"] for r in rows]); roll = np.array([r["roll"] for r in rows])
    cuts, flashes = [], []
    for i in range(1, n):
        if diff[i] > 0.12 and hc[i] < 0.6:
            nxt = lum[min(n - 1, i + 4)]
            if abs(nxt - lum[i - 1]) < 0.04 and lum[i] - lum[i - 1] > 0.08:
                flashes.append(i)
            else:
                cuts.append(i)
    # merge cuts within 3 frames
    merged = []
    for c in cuts:
        if not merged or c - merged[-1] > 3:
            merged.append(c)
    shots = np.diff([0] + merged + [n]) / fps
    hold = float((sp < 0.5).mean())
    zin = float((zoom > 1.0015).mean()); zout = float((zoom < 0.9985).mean())
    rolling = float((np.abs(roll) > 0.05).mean())
    # moves: runs of speed > 1.5 px/frame
    moves, run = [], []
    for i, s in enumerate(sp):
        if s > 1.5:
            run.append(i)
        elif run:
            moves.append(run); run = []
    if run:
        moves.append(run)
    peaks = [int(np.argmax(sp[m])) / max(1, len(m) - 1) for m in moves if len(m) >= 4]
    return dict(video=name, frames=n, seconds=round(n / fps, 2), cuts=len(merged), cut_frames=merged, flashes=len(flashes),
                flash_frames=flashes, mean_shot_s=round(float(shots.mean()), 2), median_shot_s=round(float(np.median(shots)), 2),
                hold_frac=round(hold, 3), move_count=len(moves), move_mean_len_frames=round(float(np.mean([len(m) for m in moves])) if moves else 0, 1),
                move_peak_pos_median=round(float(np.median(peaks)), 2) if peaks else None,
                speed_p50=round(float(np.percentile(sp, 50)), 2), speed_p90=round(float(np.percentile(sp, 90)), 2), speed_max=round(float(sp.max()), 1),
                zoom_in_frac=round(zin, 3), zoom_out_frac=round(zout, 3), roll_frac=round(rolling, 3),
                lum_mean=round(float(lum.mean()), 3), lum_std_med=round(float(np.median([r["lstd"] for r in rows])), 3),
                p2_med=round(float(np.median([r["p2"] for r in rows])), 3), p98_med=round(float(np.median([r["p98"] for r in rows])), 3),
                sat_med=round(float(np.median([r["sat"] for r in rows])), 3), warm_med=round(float(np.median([r["warm"] for r in rows])), 3))


if __name__ == "__main__":
    vids = sorted(glob.glob(os.path.join(HERE, "vids", "v*.mp4")))
    if len(sys.argv) > 1:
        vids = [v for v in vids if os.path.basename(v)[:-4] in sys.argv[1:]]
    summ = []
    for v in vids:
        name = os.path.basename(v)[:-4]
        fps, rows = measure(v)
        with open(os.path.join(OUT, name + ".csv"), "w", newline="") as fh:
            wr = csv.DictWriter(fh, fieldnames=list(rows[0].keys())); wr.writeheader(); wr.writerows(rows)
        s = summarize(name, fps, rows)
        summ.append(s)
        print(json.dumps({k: s[k] for k in s if not k.endswith("_frames")}))
    if len(sys.argv) == 1:
        json.dump(summ, open(os.path.join(OUT, "summary.json"), "w"), indent=1)
