/* Music Tuner – bootstrap. */
(() => {
  'use strict';
  const MT = window.MusicTuner;
  if (!MT || MT.modules.main) return;
  MT.modules.main = true;

  async function start() {
    await MT.loadSettings();
    MT.startVideoWatch();

    if (MT.hasChrome) {
      chrome.runtime.onMessage.addListener((msg) => {
        if (msg && msg.type === 'mt-toggle-panel') MT.panel.toggle();
      });
    }
    if (MT.state.ui.open) MT.panel.show();

    // Saved settings change the sound: start the engine on the first user
    // gesture on the page (browsers only allow audio to start after one).
    if (!MT.isNeutral()) {
      const kick = () => {
        MT.engine.ensure().catch(() => {});
        window.removeEventListener('pointerdown', kick, true);
        window.removeEventListener('keydown', kick, true);
      };
      window.addEventListener('pointerdown', kick, true);
      window.addEventListener('keydown', kick, true);
    }

    // New song: forget the old beat grid. If the drums are playing in sync,
    // re-detect the tempo once the new song is playing.
    MT.on('track-change', (v) => {
      MT.tempo.resetGrid();
      if (!MT.drums.running || !MT.state.drums.sync) return;
      const onPlaying = () => {
        v.removeEventListener('playing', onPlaying);
        setTimeout(() => {
          MT.tempo.detect()
            .then(() => MT.panel.status('New song: BPM re-detected.'))
            .catch(() => MT.panel.status('New song: tap the tempo to resync the drums.', true));
        }, 1500);
      };
      v.addEventListener('playing', onPlaying);
    });

    MT.log('ready. Toolbar button or Alt+Shift+M opens the panel.');
  }

  start().catch((e) => MT.warn('startup failed', e));
})();
