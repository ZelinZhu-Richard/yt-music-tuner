/* Music Tuner – one-click presets and the YouTube captions/lyrics helper. */
(() => {
  'use strict';
  const MT = window.MusicTuner;
  if (!MT || MT.modules.presets) return;
  MT.modules.presets = true;

  // Turn YouTube captions (or the YouTube Music lyrics tab) on or off.
  MT.captions = {
    button: () => document.querySelector('.ytp-subtitles-button'),
    isOn() {
      const b = this.button();
      return !!b && b.getAttribute('aria-pressed') === 'true';
    },
    set(on) {
      const b = this.button();
      if (b && b.offsetParent !== null) {
        if (this.isOn() !== on) b.click();
        return true;
      }
      if (on && location.hostname === 'music.youtube.com') {
        const tab = [...document.querySelectorAll('tp-yt-paper-tab')].find((t) => /lyrics/i.test(t.textContent || ''));
        if (tab) { tab.click(); return true; }
      }
      return false;
    },
  };

  const neutral = () => ({
    tune: { ...MT.defaults.tune },
    karaoke: { ...MT.state.karaoke, on: false, isolate: false },
    fx: { ...MT.defaults.fx },
  });

  const PRESETS = [
    { id: 'reset', name: 'Original', patch: {} },
    { id: 'nightcore', name: 'Nightcore', patch: { tune: { speed: 1.25, turntable: true }, fx: { bass: 3, high: 2 } } },
    { id: 'slowed', name: 'Slowed + Reverb', patch: { tune: { speed: 0.82, turntable: true }, fx: { reverb: 0.45, reverbSize: 3.5, bass: 3, filter: -0.08 } } },
    { id: 'spedup', name: 'Sped Up', patch: { tune: { speed: 1.2, turntable: true } } },
    { id: 'daycore', name: 'Daycore', patch: { tune: { speed: 0.8, turntable: true }, fx: { reverb: 0.25 } } },
    { id: 'chipmunk', name: 'Chipmunk', patch: { tune: { semitones: 7 } } },
    { id: 'deep', name: 'Deep Voice', patch: { tune: { semitones: -5 } } },
    { id: 'bass', name: 'Bass Boosted', patch: { fx: { bass: 10, low: 3 } } },
    { id: 'lofi', name: 'Lo-fi', patch: { tune: { semitones: -1, speed: 0.95 }, fx: { filter: -0.38, echo: 0.15, echoBeats: 0.75, reverb: 0.2, high: -4 } } },
    { id: 'club', name: 'Club', patch: { fx: { low: 3, high: 2, bass: 2 }, drums: { pump: true } }, drums: 'house' },
    { id: 'karaoke', name: 'Karaoke', patch: { karaoke: { on: true, vocal: 0, isolate: false }, fx: { reverb: 0.15, reverbSize: 1.8 } }, captions: true },
  ];

  MT.presets = {
    PRESETS,
    apply(id) {
      const p = PRESETS.find((x) => x.id === id);
      if (!p) return;
      MT.engine.ensure().catch(() => {});
      if (!MT.state.enabled) MT.set('enabled', true);
      MT.patch(neutral());
      MT.patch(p.patch);
      if (p.drums) {
        MT.drums.setPattern(p.drums);
        MT.drums.start();
      }
      if (p.captions) MT.captions.set(true);
      MT.set('runtime.preset', id);
    },
  };
})();
