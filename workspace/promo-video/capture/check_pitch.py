"""Processed-audio check: the same passage recorded at 0 st and +2 st must differ by about +2 semitones."""
import sys, numpy as np, librosa
a, b = sys.argv[1], sys.argv[2]
BPO = 36  # 1/3 semitone bins
def spec(p):
    y, sr = librosa.load(p, sr=22050, mono=True)
    C = np.abs(librosa.cqt(y, sr=sr, fmin=librosa.note_to_hz('C2'), n_bins=BPO * 6, bins_per_octave=BPO))
    return np.log1p(C).mean(axis=1)
sa, sb = spec(a), spec(b)
sa = (sa - sa.mean()) / sa.std(); sb = (sb - sb.mean()) / sb.std()
shifts = range(-12, 13)
score = [np.dot(sa[max(0, -k):len(sa) - max(0, k)], sb[max(0, k):len(sb) - max(0, -k)]) / (len(sa) - abs(k)) for k in shifts]
best = list(shifts)[int(np.argmax(score))]
print(f"estimated shift {best / 3:+.2f} st (bins {best})")
sys.exit(0 if abs(best / 3 - 2) <= 0.4 else 1)
