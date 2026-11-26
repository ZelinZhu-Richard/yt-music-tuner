/* Music Tuner – bootstrap. */
(() => {
  'use strict';
  const MT = window.MusicTuner;
  if (!MT || MT.modules.main) return;
  MT.modules.main = true;

  // Register messaging right away (before settings load), so a toolbar click
  // that injected these scripts finds a receiver. Toggles wait for settings.
  let settingsLoaded = null;
  const onMessage = (msg, sender) => {
    if (MT.retired || !sender || sender.id !== MT.api.runtime.id || !msg) return;
    if (msg.type === 'mt-toggle-panel') settingsLoaded.then(() => MT.panel.toggle());
    // sent right after the background injected us: show, never toggle (the
    // panel may already have opened itself from saved settings)
    else if (msg.type === 'mt-show-panel') settingsLoaded.then(() => MT.panel.show());
  };
  MT.bindMessages = () => { try { MT.api.runtime.onMessage.addListener(onMessage); } catch { /* dead context */ } };

  async function start() {
    settingsLoaded = MT.loadSettings();
    if (MT.hasChrome) MT.bindMessages();
    await settingsLoaded;
    MT.startVideoWatch();
    if (MT.state.ui.open) MT.panel.show();

    // Saved settings change the sound: start the engine on the first user
    // gesture on the page (browsers only allow audio to start after one).
    if (!MT.isNeutral()) {
      const kick = (e) => {
        if (!e.isTrusted) return; // only a real user gesture can start audio
        MT.engine.ensure().catch(() => {});
        window.removeEventListener('pointerdown', kick, true);
        window.removeEventListener('keydown', kick, true);
      };
      window.addEventListener('pointerdown', kick, true);
      window.addEventListener('keydown', kick, true);
    }

    // New song: forget the old beat grid. If the drums are playing in sync,
    // re-detect the tempo once the new song is playing.
    let pending = null; // { v, onPlaying, timer } — at most one re-detect waits
    const cancelPending = () => {
      if (!pending) return;
      pending.v.removeEventListener('playing', pending.onPlaying);
      clearTimeout(pending.timer);
      pending = null;
    };
    MT.on('track-change', (v) => {
      MT.tempo.resetGrid();
      cancelPending();
      if (!MT.drums.running || !MT.state.drums.sync) return;
      const job = { v, timer: 0 };
      job.onPlaying = () => {
        v.removeEventListener('playing', job.onPlaying);
        job.timer = setTimeout(() => {
          if (pending !== job) return;
          pending = null;
          if (!MT.drums.running || !MT.state.drums.sync) return;
          MT.tempo.detect()
            .then((r) => { if (r) MT.panel.status('New song: BPM re-detected.'); })
            .catch(() => MT.panel.status('New song: tap the tempo to resync the drums.', true));
        }, 1500);
      };
      pending = job;
      // The player may already be playing by the time we notice it.
      if (!v.paused && v.readyState >= 3) job.onPlaying();
      else v.addEventListener('playing', job.onPlaying);
    });
    MT.on('drums-running', (on) => { if (!on) cancelPending(); });

    MT.log('ready. Toolbar button or Alt+Shift+M opens the panel.');
  }

  start().catch((e) => MT.warn('startup failed', e));
})();
