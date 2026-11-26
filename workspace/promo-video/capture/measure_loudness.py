"""Loudness plan for the mix (src/mix.json).
Each demo clip is split at its click frames (each piece = one sound setting); every piece and each BGM
segment is measured (EBU R128 integrated, true peak) and given a gain toward TARGET_LUFS. Pieces are
short, so the gain is clamped to ±6 dB; the click-frame boundaries get a 6 f gain ramp in Remotion.
"""
import json, re, subprocess
TARGET = -16.0
def measure(path, start=None, dur=None):
    cmd = ['ffmpeg', '-hide_banner', '-nostats']
    if start is not None: cmd += ['-ss', f'{start:.4f}']
    if dur is not None: cmd += ['-t', f'{dur:.4f}']
    cmd += ['-i', path, '-af', 'loudnorm=print_format=json', '-f', 'null', '-']
    err = subprocess.run(cmd, capture_output=True, text=True).stderr
    j = json.loads(err[err.rindex('{'):err.rindex('}') + 1])
    return float(j['input_i']), float(j['input_tp'])
import importlib.util
edl = open('src/demo-edl.ts').read()
clips = json.loads(re.search(r'DEMO_CLIPS: DemoClip\[\] = (\[.*?\]);', edl, re.S).group(1))
cap = open('src/capture-data.ts').read()
clicks = json.loads(re.search(r'CLICKS: Click\[\] = (\[.*\]);', cap, re.S).group(1))
mix = {'target': TARGET, 'pieces': [], 'bgm': {}}
for c in clips:
    a, b = c['srcFrom'], c['srcFrom'] + (c['to'] - c['from'])
    cuts = sorted(k['f'] for k in clicks if k['take'] == c['take'] and a < k['f'] < b and k['label'] != 'Karaoke tab')
    edges = [a] + cuts + [b]
    for x, y in zip(edges, edges[1:]):
        i, tp = measure(f"public/capture/{c['take']}.wav", x / 30, (y - x) / 30)
        g = max(-6, min(6, TARGET - i))
        mix['pieces'].append({'take': c['take'], 'from': x, 'to': y, 'lufs': round(i, 1), 'tp': round(tp, 1), 'gainDb': round(g, 1)})
        print(c['take'], x, y, f'{i:6.1f} LUFS  tp {tp:5.1f}  gain {g:+.1f}')
for s in ('bgm-seg1', 'bgm-seg2', 'bgm-seg3'):
    i, tp = measure(f'public/audio/bgm/{s}.wav')
    mix['bgm'][s] = {'lufs': round(i, 1), 'tp': round(tp, 1)}
    print(s, f'{i:6.1f} LUFS  tp {tp:5.1f}')
# One BGM gain for all segments (keeps the build quieter than the drops), set so the full-energy seg2 hits the target.
g = TARGET - mix['bgm']['bgm-seg2']['lufs']
for s in mix['bgm']: mix['bgm'][s]['gainDb'] = round(g, 1)
json.dump(mix, open('src/mix.json', 'w'), indent=1)
