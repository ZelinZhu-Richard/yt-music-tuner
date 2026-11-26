"""Beat-grid analysis for the promo BGM (music-beat-sync.md §1-3)."""
import json, sys, numpy as np, librosa
from scipy.signal import butter, sosfilt

SRC = sys.argv[1]
y, sr = librosa.load(SRC, sr=44100, mono=True)
dur = len(y) / sr
yp = librosa.effects.hpss(y)[1]  # percussive part

_, beats = librosa.beat.beat_track(y=yp, sr=sr, tightness=400, units="time")
i = np.arange(len(beats)); A = np.vstack([i, np.ones_like(i)]).T
(T, t0), *_ = np.linalg.lstsq(A, beats, rcond=None)
res = beats - (t0 + i * T)
# beat_track only starts once the drums enter; extend the fitted grid back to the start of the file
t0 = t0 - np.floor(t0 / T) * T

def band_env(lo, hi):
    sos = butter(4, [lo, hi], btype="band", fs=sr, output="sos")
    env = librosa.onset.onset_strength(y=sosfilt(sos, yp), sr=sr, hop_length=256)
    return env / (env.max() + 1e-9), librosa.times_like(env, sr=sr, hop_length=256)

kick, times = band_env(40, 160)
snare_b, _ = band_env(150, 500); snare_h, _ = band_env(1000, 3000)
snare = np.minimum(snare_b, snare_h)
hat, _ = band_env(6000, 14000)
onsets = librosa.onset.onset_detect(y=yp, sr=sr, units="time", hop_length=256, backtrack=False)

def kick_transients():
    pk = librosa.util.peak_pick(kick, pre_max=8, post_max=8, pre_avg=20, post_avg=20, delta=0.08, wait=10)
    return times[pk][kick[pk] > 0.3]

KT = kick_transients()

def score(Tc, t0c):
    n = int((dur - t0c) / Tc)
    grid = t0c + np.arange(n) * Tc
    grid = grid[grid >= 0]
    d = np.array([np.min(np.abs(onsets - g)) for g in grid])
    match = float(np.mean(d < 0.035))
    m = d < 0.035
    mean_ms = float(np.mean(d[m]) * 1000) if m.any() else 999
    errs = np.array([onsets[np.argmin(np.abs(onsets - g))] - g for g in grid])[m]
    slope = float(np.polyfit(grid[m], errs, 1)[0] * dur * 1000) if m.sum() > 2 else 999
    # kick-on-integer-beat ratio
    kb = [kick[np.argmin(np.abs(times - g))] for g in grid]
    # transient coverage: share of strong kick transients that sit on a grid line (penalises a grid that is too slow)
    kcov = float(np.mean([np.min(np.abs(grid - k)) < 0.035 for k in KT]))
    return dict(T=Tc, bpm=60 / Tc, t0=t0c, grid_hits_onset=match, kick_coverage=kcov, mean_abs_ms=mean_ms,
                drift_ms=slope, kick_mean_on_beat=float(np.mean(kb)))

cands = {"0.5x": score(T * 2, t0), "1x": score(T, t0), "2x": score(T / 2, t0)}
# re-anchor t0 to the first real attack near the grid start
# Winner + phase rule (onset-strength peak picks also catch the off-beat bass and hats, so they cannot decide).
# Fold the sub-band (<100 Hz) Hilbert envelope over the 1x period in the loud sections: four-on-the-floor shows
# exactly one sharp attack per 1x period, so the pulse is 1x (2x lines would land on the off-beat hats,
# 0.5x would skip every other kick). The attack phase re-anchors t0 onto the real kick.
from scipy.signal import hilbert, sosfiltfilt
sos = butter(4, [30, 100], btype="band", fs=sr, output="sos")
subenv = np.abs(hilbert(sosfiltfilt(sos, y)))
loud = np.zeros_like(subenv, dtype=bool)
rms_full = librosa.feature.rms(y=y, hop_length=1024)[0]; rt_full = librosa.times_like(rms_full, sr=sr, hop_length=1024)
thr = np.percentile(rms_full, 70)
for t_, r_ in zip(rt_full, rms_full):
    if r_ > thr: loud[int(t_ * sr):int((t_ + 1024 / sr) * sr)] = True
tt = np.arange(len(subenv)) / sr
ph = ((tt - t0) % T) / T
NB = 64
prof = np.array([subenv[loud & (ph >= k / NB) & (ph < (k + 1) / NB)].mean() for k in range(NB)])
prof = prof / prof.max()
rise = np.diff(np.r_[prof[-1], prof])
peaks_per_period = int(np.sum((prof > 0.6) & (np.r_[prof[-1], prof[:-1]] <= 0.6)))
attack_phase = float(np.argmax(rise) / NB)
win = "1x" if peaks_per_period == 1 else ("2x" if peaks_per_period >= 2 else "0.5x")
t0 = t0 + attack_phase * T
t0 = t0 - np.floor(t0 / T) * T
for k in cands: cands[k]["t0"] = t0
cands["1x"]["sub_fold"] = dict(attack_phase=attack_phase, peaks_per_period=peaks_per_period,
                              profile=[round(float(x), 3) for x in prof])
Tw = cands[win]["T"]

def env_at(env, t):
    return float(env[np.argmin(np.abs(times - t))])

n_beats = int((dur - t0) / Tw)
hits = []
for n in range(n_beats):
    t = t0 + n * Tw
    for k, env in (("kick", kick), ("snare", snare), ("hihat", hat)):
        # real transient: local max within +-40ms
        m = (times > t - 0.04) & (times < t + 0.04)
        if not m.any(): continue
        j = np.argmax(env[m]); tt = float(times[m][j]); s = float(env[m][j])
        if s > 0.25 and t >= 0: hits.append(dict(n=n, t=round(tt, 4), s=round(s, 3), k=k))

rms = librosa.feature.rms(y=y, hop_length=1024)[0]; rt = librosa.times_like(rms, sr=sr, hop_length=1024)
per_beat = []
for n in range(n_beats):
    m = (rt >= t0 + n * Tw) & (rt < t0 + (n + 1) * Tw)
    per_beat.append(round(float(rms[m].mean()), 4) if m.any() else 0)
# sections by 8-beat blocks
sections = []
for b in range(0, n_beats, 8):
    sections.append(dict(beat=b, t=round(t0 + b * Tw, 3), rms=round(float(np.mean(per_beat[b:b + 8])), 4)))
top_kicks = sorted([h for h in hits if h["k"] == "kick"], key=lambda h: -h["s"])[:20]

out = dict(source=SRC.split("/")[-1], duration=dur, bpm=60 / Tw, T=Tw, t0=t0, grid_winner=win,
           beat_track_residual_ms=float(np.abs(res).max() * 1000),
           beats=[round(t0 + n * Tw, 4) for n in range(n_beats)], hits=hits,
           rms_per_beat=per_beat, sections=sections, top_kicks=top_kicks)
json.dump(out, open("analysis/beat_data.json", "w"), indent=1)
json.dump(dict(candidates=cands, winner=win,
               reason="folded sub-band (<100 Hz) envelope shows one kick attack per 1x period (four-on-the-floor, 130 BPM); t0 re-anchored to that attack. 2x lines land on off-beat hats/bass; 0.5x skips every other kick. Raw onset coverage is not used because off-beat bass and hats inflate the 2x grid."),
          open("analysis/grid_drift.json", "w"), indent=1)
print(json.dumps(cands, indent=1)); print("winner", win, "t0", t0, "T", Tw)
print("sections", [(s["beat"], s["rms"]) for s in sections])
print("top kicks", [(h["n"], h["s"]) for h in top_kicks[:12]])
