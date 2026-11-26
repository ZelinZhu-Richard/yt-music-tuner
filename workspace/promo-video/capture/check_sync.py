"""Click-sync check: the frame where a button region changes most should match the logged click time (±1 f)."""
import json, subprocess, numpy as np
d = json.load(open('public/capture/clicks.json'))
S = d['videoW'] / d['viewportW']
res = []
for c in d['clicks']:
    b = c['bbox']; x, y, w, h = [int(round(v * S)) for v in (b['x'], b['y'], b['w'], b['h'])]
    w -= w % 2; h -= h % 2; x -= x % 2; y -= y % 2
    f0 = int(round(c['t'] * 30))
    a = max(0, f0 - 12)
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', f"public/capture/{c['take']}.mp4", '-vf',
                          f'select=between(n\\,{a}\\,{f0 + 12}),format=gray,crop={w}:{h}:{x}:{y}', '-fps_mode', 'passthrough',
                          '-f', 'rawvideo', '-'], capture_output=True).stdout
    fr = np.frombuffer(raw, np.uint8).reshape(-1, h, w).astype(float)
    diff = np.abs(np.diff(fr, axis=0)).mean(axis=(1, 2))
    k = int(np.argmax(diff)) + 1 + a
    res.append((c['take'], c['label'], f0, k, k - f0, round(float(diff.max()), 1)))
    print(f"{c['take']:3s} {c['label']:16s} logged f{f0:4d}  visual change f{k:4d}  delta {k - f0:+d} f  (strength {diff.max():.1f})")
json.dump([dict(take=r[0], label=r[1], logged=r[2], visual=r[3], delta=r[4]) for r in res], open('public/capture/sync-check.json', 'w'), indent=1)
