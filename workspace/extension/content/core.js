/* Music Tuner – core: shared namespace, state store, persistence, video tracking.
 * Content scripts are classic scripts loaded in order (see manifest.json); they
 * share the window.MusicTuner namespace (the extension's isolated world). */
(() => {
  'use strict';
  const liveApi = typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.id ? chrome : null;
  const old = window.MusicTuner;
  if (old && old.modules) {
    // Already injected. If the extension was reloaded, the old instance's
    // chrome.* handle is dead: hand it the fresh one and re-register messaging.
    if (liveApi && typeof old.alive === 'function' && !old.alive()) {
      old.api = liveApi;
      if (old.bindMessages) old.bindMessages();
    }
    return;
  }
  const MT = (window.MusicTuner = { modules: { core: true } });

  // chrome.* handle; replaced in place if the extension is reloaded (see above).
  MT.api = liveApi;
  MT.hasChrome = !!liveApi;
  MT.alive = () => { try { return !!(MT.api && MT.api.runtime && MT.api.runtime.id); } catch { return false; } };
  MT.assetURL = (p) => (MT.hasChrome ? MT.api.runtime.getURL(p) : (window.MT_ASSET_BASE || '/extension/') + p);
  MT.log = (...a) => console.log('%c[Music Tuner]', 'color:#ff4fd8;font-weight:bold', ...a);
  MT.warn = (...a) => console.warn('[Music Tuner]', ...a);
  MT.clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  MT.dbToGain = (db) => Math.pow(10, db / 20);
  MT.clone = (o) => JSON.parse(JSON.stringify(o));

  MT.defaults = {
    enabled: true,
    tune: { semitones: 0, cents: 0, speed: 1, turntable: false },
    karaoke: { on: false, vocal: 0, strength: 0.6, low: 150, high: 7000, isolate: false },
    fx: {
      low: 0, mid: 0, high: 0, bass: 0, filter: 0,
      echo: 0, echoBeats: 0.75, echoFeedback: 0.45,
      reverb: 0, reverbSize: 2.5,
      flanger: 0,
    },
    drums: {
      on: false, pattern: 'house', grid: null, volume: 0.8, swing: 0,
      sync: true, pump: false, pumpDepth: 0.45, root: 'A', bpm: 120,
    },
    pads: { volume: 0.85, keys: false },
    ui: { open: false, collapsed: false, tab: 'tune', x: null, y: null, theme: 'sticker' },
  };
  MT.state = MT.clone(MT.defaults);
  // Session-only values (beat grid, detection status). Never saved.
  MT.state.runtime = { anchor: null, bpmSource: 'default', detecting: false, step: -1 };
  MT.runtime = MT.state.runtime;

  // ---- events --------------------------------------------------------------
  const listeners = new Map();
  MT.on = (key, fn) => {
    if (!listeners.has(key)) listeners.set(key, new Set());
    listeners.get(key).add(fn);
    return () => listeners.get(key).delete(fn);
  };
  MT.emit = (key, ...args) => {
    const set = listeners.get(key);
    if (!set) return;
    for (const fn of [...set]) {
      try { fn(...args); } catch (e) { MT.warn('listener error', key, e); }
    }
  };

  // ---- state ---------------------------------------------------------------
  MT.get = (path) => path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), MT.state);

  MT.set = (path, value, opts = {}) => {
    const keys = path.split('.');
    let o = MT.state;
    for (let i = 0; i < keys.length - 1; i++) {
      if (o[keys[i]] == null || typeof o[keys[i]] !== 'object') o[keys[i]] = {};
      o = o[keys[i]];
    }
    const last = keys[keys.length - 1];
    if (o[last] === value && (value === null || typeof value !== 'object')) return;
    o[last] = value;
    MT.emit('change:' + path, value);
    if (keys.length > 1) MT.emit('change:' + keys[0], MT.state[keys[0]], path);
    MT.emit('change', path, value);
    if (opts.save !== false && keys[0] !== 'runtime') MT.saveSoon(keys[0]);
  };

  const ATOMIC = new Set(['drums.grid']);
  const isPlain = (v) => v && typeof v === 'object' && !Array.isArray(v);
  // Apply a partial state object, e.g. { tune: { speed: 1.25 } }.
  MT.patch = (patch, prefix = '') => {
    for (const [k, v] of Object.entries(patch)) {
      const path = prefix ? prefix + '.' + k : k;
      if (isPlain(v) && !ATOMIC.has(path)) MT.patch(v, path);
      else MT.set(path, v);
    }
  };

  // True when nothing would change the sound, so the audio engine can wait.
  MT.isNeutral = () => {
    const s = MT.state;
    const f = s.fx;
    return (
      s.tune.semitones === 0 && s.tune.cents === 0 && s.tune.speed === 1 && !s.tune.turntable &&
      !s.karaoke.on &&
      !f.low && !f.mid && !f.high && !f.bass && !f.filter && !f.echo && !f.reverb && !f.flanger
    );
  };

  // ---- persistence -----------------------------------------------------------
  const KEY = 'musicTuner.settings.v1';
  function merge(target, src, path = '') {
    for (const [k, v] of Object.entries(src || {})) {
      if (!(k in target)) continue;
      const p = path ? path + '.' + k : k;
      if (isPlain(target[k]) && isPlain(v) && !ATOMIC.has(p)) merge(target[k], v, p);
      else if (target[k] === null || typeof target[k] === typeof v) target[k] = v;
    }
  }

  MT.loadSettings = async () => {
    let saved = null;
    try {
      if (MT.hasChrome) saved = (await MT.api.storage.local.get(KEY))[KEY];
      else saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    } catch (e) { MT.warn('could not load settings', e); }
    if (saved) merge(MT.state, saved);
    MT.state.drums.on = false; // drums never auto-start
    MT.state.pads.keys = false; // keyboard pads are opt-in per session
  };

  // Settings that are per-session only and never stored.
  const EPHEMERAL = { drums: ['on'], pads: ['keys'] };
  // A detected tempo describes one song; only a tempo the user set is kept.
  const keepBpm = () => MT.state.runtime.bpmSource === 'manual' || MT.state.runtime.bpmSource === 'tap';
  let saveTimer = null;
  const dirty = new Set();
  MT.saveSoon = (section) => {
    if (section) dirty.add(section);
    clearTimeout(saveTimer);
    saveTimer = setTimeout(async () => {
      const sections = [...dirty];
      dirty.clear();
      try {
        let stored = {};
        if (MT.hasChrome) stored = (await MT.api.storage.local.get(KEY))[KEY] || {};
        else stored = JSON.parse(localStorage.getItem(KEY) || '{}');
        // write only the sections this tab changed, so other tabs' changes survive
        for (const sec of sections) {
          const v = MT.clone(MT.state[sec]);
          if (v && typeof v === 'object') for (const k of EPHEMERAL[sec] || []) delete v[k];
          if (sec === 'drums' && !keepBpm()) { if (stored.drums && 'bpm' in stored.drums) v.bpm = stored.drums.bpm; else delete v.bpm; }
          stored[sec] = v;
        }
        delete stored.runtime;
        if (MT.hasChrome) await MT.api.storage.local.set({ [KEY]: stored });
        else localStorage.setItem(KEY, JSON.stringify(stored));
      } catch { /* extension reloaded: context invalidated */ }
    }, 400);
  };

  // ---- video tracking --------------------------------------------------------
  MT.findVideo = () =>
    document.querySelector('video.html5-main-video') ||
    document.querySelector('ytmusic-player video') ||
    document.querySelector('#movie_player video') ||
    document.querySelector('video');

  MT.video = null;
  const bound = new WeakSet();
  function bindVideo(v) {
    if (bound.has(v)) return;
    bound.add(v);
    // A new source on the element means a new song (or an ad).
    v.addEventListener('emptied', () => MT.emit('track-change', v));
    v.addEventListener('loadedmetadata', () => MT.emit('media-loaded', v));
  }

  MT.checkVideo = () => {
    const v = MT.findVideo();
    if (v && v !== MT.video) {
      const prev = MT.video;
      MT.video = v;
      bindVideo(v);
      MT.emit('video', v, prev);
      if (prev) MT.emit('track-change', v); // a different player: drop cues, loops, beat grid
    }
    return MT.video;
  };

  MT.startVideoWatch = () => {
    MT.checkVideo();
    setInterval(MT.checkVideo, 1000);
    document.addEventListener('yt-navigate-finish', () => {
      MT.checkVideo();
      MT.emit('navigate');
    });
  };
})();
