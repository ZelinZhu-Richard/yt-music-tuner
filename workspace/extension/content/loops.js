/* Music Tuner – loops and cue points on the video timeline. */
(() => {
  'use strict';
  const MT = window.MusicTuner;
  if (!MT || MT.modules.loops) return;
  MT.modules.loops = true;

  const L = (MT.loops = { active: null, a: null, cues: [null, null, null, null] });
  const changed = () => MT.emit('loops-changed', L);
  // A loop end past the end of the track would never be reached.
  const clampEnd = (t) => {
    const d = MT.video && MT.video.duration;
    return isFinite(d) && d > 0 ? Math.min(t, d - 0.05) : t;
  };

  // Beat loop of n beats starting at the current beat.
  L.beatLoop = (n) => {
    const v = MT.video;
    if (!v) return;
    if (L.active && L.active.kind === 'beat' && L.active.beats === n) return L.clear();
    const len = n * MT.tempo.beatLen();
    let start;
    if (L.active && L.active.kind === 'beat') start = L.active.start; // resize in place
    else start = MT.tempo.floorBeat(MT.tempo.heardMediaTime());
    L.active = { kind: 'beat', beats: n, start, end: clampEnd(start + len) };
    L.a = null;
    changed();
  };

  L.resize = (factor) => {
    const a = L.active;
    if (!a) return;
    const len = (a.end - a.start) * factor;
    if (len < 0.05 || len > 120) return;
    a.end = clampEnd(a.start + len);
    if (a.kind === 'beat') a.beats *= factor;
    changed();
  };

  L.setA = () => {
    const v = MT.video;
    if (!v) return;
    L.a = MT.tempo.heardMediaTime();
    L.active = null;
    changed();
  };

  L.setB = () => {
    const v = MT.video;
    if (!v || L.a == null) return;
    const b = MT.tempo.heardMediaTime();
    if (b - L.a < 0.05) return;
    L.active = { kind: 'ab', start: L.a, end: b };
    L.a = null;
    v.currentTime = L.active.start;
    changed();
  };

  L.clear = () => {
    L.active = null;
    L.a = null;
    changed();
  };

  L.cue = (i) => {
    const v = MT.video;
    if (!v) return;
    if (L.cues[i] == null) L.cues[i] = MT.tempo.nearestBeat(MT.tempo.heardMediaTime());
    else v.currentTime = L.cues[i];
    changed();
  };

  L.clearCue = (i) => {
    L.cues[i] = null;
    changed();
  };

  L.reset = () => {
    L.active = null;
    L.a = null;
    L.cues = [null, null, null, null];
    changed();
  };

  // Loop watcher: jump back when playback passes the loop end.
  function watch() {
    const v = MT.video;
    const a = L.active;
    if (v && a && !v.paused && !v.seeking) {
      const t = v.currentTime;
      if (t > a.end + 1.5 || t < a.start - 1.5) L.clear(); // user seeked away: drop the loop
      else if (t >= a.end - 0.008) v.currentTime = a.start;
    }
  }
  // requestAnimationFrame pauses in background tabs; a timer does not.
  let raf = 0, timer = 0;
  const loopRaf = () => { watch(); raf = requestAnimationFrame(loopRaf); };
  const schedule = () => {
    cancelAnimationFrame(raf); clearInterval(timer);
    if (document.hidden) timer = setInterval(watch, 20);
    else raf = requestAnimationFrame(loopRaf);
  };
  document.addEventListener('visibilitychange', schedule);
  schedule();

  MT.on('track-change', () => L.reset());
})();
