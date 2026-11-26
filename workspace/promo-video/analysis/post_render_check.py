"""Post-render audio checks (music-beat-sync.md §5, sound-design.md §4.6).

1. Output audio offset: cross-correlate the original click/key SFX files against the rendered track
   around their designed frames (several probes; they must agree).
2. Beat sync: for each BGM-section cut frame, find the nearest real kick attack in the rendered audio
   (sub-band envelope rise) and report the error in frames (pass ≤ 3 f, ideal ≤ 1.5 f).
3. Loudness / true peak per section.
Usage: python analysis/post_render_check.py out/promo.mp4 probes.json
probes.json (written by `node analysis/dump-timeline.mjs`): {"sfx":[{from,src,peakS}], "cuts":[frame,...], "sections":{name:[a,b]}}
"""
import json, subprocess, sys
import numpy as np
from scipy.signal import butter, sosfiltfilt, hilbert

video, probes_path = sys.argv[1], sys.argv[2]
nobgm = sys.argv[3] if len(sys.argv) > 3 else None  # offset probes run on the no-BGM render (clean SFX)
P = json.load(open(probes_path))
SR = 48000

def load(path, mono=True):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-vn', '-ac', '1' if mono else '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout
    return np.frombuffer(raw, np.float32)

y = load(video)
out = {}

# 1. output offset (probe only cues with no same-sample neighbour within 8 f: unambiguous correlation)
offs = []
yo = load(nobgm) if nobgm else y
probes = [p for i, p in enumerate(P['sfx']) if all(not (q['src'] == p['src'] and 0 < abs(q['from'] - p['from']) < 8) for q in P['sfx'])]
for p in probes:
    s = load('public/' + p['src'])
    s = s[: int(0.25 * SR)]
    designed = p['from'] / 30  # Sequence start of the sample (seconds)
    a, b = int((designed - 0.15) * SR), int((designed + 0.25) * SR)
    seg = yo[max(0, a): b + len(s)]
    if len(seg) < len(s) + 10: continue
    c = np.correlate(seg - seg.mean(), s - s.mean(), mode='valid')
    norm = np.sqrt(np.convolve(seg ** 2, np.ones(len(s)), 'valid') * np.sum(s ** 2)) + 1e-12
    k = int(np.argmax(c / norm))
    found = (max(0, a) + k) / SR
    offs.append(dict(id=p.get('id'), lag_ms=round((found - designed) * 1000, 1), corr=round(float((c / norm)[k]), 3)))
out['output_offset_probes'] = offs
# after compensation the residual lag should be ~0 (audio placed OUTPUT_AUDIO_OFFSET_F early)
good = [o['lag_ms'] for o in offs if o['corr'] > 0.5]
out['output_offset_ms'] = round(float(np.median(good)), 1) if good else None

# 2. beat sync on kick attacks
sos = butter(4, [30, 100], btype='band', fs=SR, output='sos')
env = np.abs(hilbert(sosfiltfilt(sos, y)))
hop = SR // 1000
env = env[: len(env) // hop * hop].reshape(-1, hop).mean(axis=1)  # 1 ms
rise = np.diff(env, prepend=env[0])
res = []
for f in P['cuts']:
    t = f / 30
    a, b = int((t - 0.12) * 1000), int((t + 0.12) * 1000)
    if a < 0 or b >= len(rise): continue
    k = a + int(np.argmax(rise[a:b]))
    err_f = (k / 1000 - t) * 30
    res.append(dict(frame=f, kick_ms=k, err_f=round(err_f, 2)))
out['beat_sync'] = res
errs = [abs(r['err_f']) for r in res]
out['beat_sync_summary'] = dict(n=len(errs), max_f=round(max(errs), 2) if errs else None, mean_f=round(float(np.mean(errs)), 2) if errs else None,
                                pass_3f=all(e <= 3 for e in errs))

# 3. loudness per section
loud = {}
for name, (a, b) in P['sections'].items():
    e = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-ss', str(a / 30), '-t', str((b - a) / 30), '-i', video,
                        '-af', 'loudnorm=print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr
    j = json.loads(e[e.rindex('{'): e.rindex('}') + 1])
    loud[name] = dict(lufs=float(j['input_i']), tp=float(j['input_tp']))
out['loudness'] = loud
print(json.dumps(out, indent=1))
