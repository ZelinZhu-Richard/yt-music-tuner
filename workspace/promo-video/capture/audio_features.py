"""Per-frame (30 fps) audio features of each take, for audio-reactive overlays (deterministic, precomputed).
  level : overall RMS (normalised per take)
  low   : 30-150 Hz energy (bass rings)
  vocal : centre-panned 250 Hz-4 kHz energy (mid minus side estimate) -> karaoke vocal ribbon
  music : side + low/high band energy -> karaoke music ribbon
"""
import json, numpy as np, soundfile as sf
from scipy.signal import butter, sosfiltfilt
out = {}
for take in ('A', 'B1', 'B2', 'C'):
    y, sr = sf.read(f'public/capture/{take}.wav')
    L, R = y[:, 0], y[:, 1]
    mid, side = (L + R) / 2, (L - R) / 2
    bp = lambda x, lo, hi: sosfiltfilt(butter(4, [lo, hi], btype='band', fs=sr, output='sos'), x)
    hop = sr // 30
    n = len(y) // hop
    def env(x):
        x = x[: n * hop].reshape(n, hop)
        return np.sqrt((x ** 2).mean(axis=1))
    level = env(mid)
    low = env(bp(mid, 30, 150))
    vband_mid, vband_side = env(bp(mid, 250, 4000)), env(bp(side, 250, 4000))
    vocal = np.clip(vband_mid - 1.2 * vband_side, 0, None)
    music = env(side) + env(bp(mid, 30, 200)) + env(bp(mid, 5000, 12000))
    norm = lambda a, ref: np.round(np.clip(a / (ref + 1e-9), 0, 1.5), 3).tolist()
    out[take] = dict(level=norm(level, np.percentile(level, 95)), low=norm(low, np.percentile(low, 95)),
                     vocal=norm(vocal, np.percentile(vocal, 95)), music=norm(music, np.percentile(music, 95)))
    print(take, n, 'frames')
# vocal measured on one shared scale across C so the drop after "remove vocals" is visible
json.dump(out, open('src/audio-features.json', 'w'))
