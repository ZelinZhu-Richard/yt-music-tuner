"""Cut the three BGM segments at exact source-beat times (see DESIGN.md, music structure).
The BGM (Cat Walk by Arulo, Mixkit free licence) is not committed; copy it from the video-shotcraft skill:
  cp ~/.claude/skills/video-shotcraft/assets/audio/bgm/cat-walk.mp3 public/audio/bgm/
"""
import json, subprocess
d = json.load(open('analysis/beat_data.json'))
bt = lambda n: d['t0'] + n * d['T']
# pre-roll = (BGM_LEAD_F 3 - OUTPUT_AUDIO_OFFSET_F 1.28) / 30 s, see src/timing.ts
PRE = (3 - 1.28) / 30
for name, (a, b) in {'bgm-seg1': (48, 66.2), 'bgm-seg2': (192, 208.6), 'bgm-seg3': (232, None)}.items():
    cmd = ['ffmpeg', '-v', 'error', '-y', '-ss', f'{bt(a) - PRE:.6f}', '-i', 'public/audio/bgm/cat-walk.mp3']
    if b: cmd += ['-t', f'{bt(b) - bt(a) + PRE:.6f}']
    subprocess.run(cmd + ['-ar', '48000', '-ac', '2', '-c:a', 'pcm_s16le', f'public/audio/bgm/{name}.wav'], check=True)
    print(name, round(bt(a), 4))
