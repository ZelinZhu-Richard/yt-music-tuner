/* Music Tuner – core: shared namespace, state store, persistence, video tracking.
 * Content scripts are classic scripts loaded in order (see manifest.json); they
 * share the window.MusicTuner namespace (the extension's isolated world). */
(() => {
  'use strict';
  const liveApi = typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.id ? chrome : null;
  const old = window.MusicTuner;
  if (old && old.modules) {
    if (typeof old.alive === 'function' && old.alive()) return; // a live copy is already here
    // A copy from before an extension reload/update still runs here: retire it.
    try { if (old.retire) old.retire(); } catch { /* ignore */ }
  }
  const MT = (window.MusicTuner = { modules: { core: true } });
  MT.hadPredecessor = !!(old && old.modules);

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
    if (opts.save !== false && keys[0] !== 'runtime') MT.saveSoon(path);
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
    if (saved && saved.v !== STORE_VERSION) {
      // Records from before 0.2.1 may hold session-only values: drop them once.
      saved = MT.clone(saved);
      if (saved.drums) { delete saved.drums.bpm; delete saved.drums.on; }
      if (saved.pads) delete saved.pads.keys;
      delete saved.runtime;
      saved.v = STORE_VERSION;
      try {
        if (MT.hasChrome) await MT.api.storage.local.set({ [KEY]: saved });
        else localStorage.setItem(KEY, JSON.stringify(saved));
      } catch { /* ignore */ }
    }
    if (saved) merge(MT.state, saved);
    MT.state.drums.on = false; // drums never auto-start
    MT.state.pads.keys = false; // keyboard pads are opt-in per session
  };

  // Values that are per-session only and never stored.
  const EPHEMERAL = new Set(['drums.on', 'pads.keys']);
  // A detected tempo describes one song; only a tempo the user set is kept.
  const keepBpm = () => MT.state.runtime.bpmSource === 'manual' || MT.state.runtime.bpmSource === 'tap';
  const STORE_VERSION = 2;
  let saveTimer = null;
  const dirty = new Set(); // dotted paths this tab changed since the last save
  const setPath = (obj, path, value) => {
    const ks = path.split('.');
    let o = obj;
    for (let i = 0; i < ks.length - 1; i++) {
      if (!isPlain(o[ks[i]])) o[ks[i]] = {};
      o = o[ks[i]];
    }
    o[ks[ks.length - 1]] = value;
  };
  MT.saveSoon = (path) => {
    if (path && !EPHEMERAL.has(path) && !(path === 'drums.bpm' && !keepBpm())) dirty.add(path);
    if (!dirty.size) return;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(async () => {
      const paths = [...dirty];
      dirty.clear();
      try {
        let stored = {};
        if (MT.hasChrome) stored = (await MT.api.storage.local.get(KEY))[KEY] || {};
        else stored = JSON.parse(localStorage.getItem(KEY) || '{}');
        // Write only the exact values this tab changed, so other tabs' changes survive.
        for (const p of paths) setPath(stored, p, MT.clone(MT.get(p) ?? null));
        delete stored.runtime;
        stored.v = STORE_VERSION;
        if (MT.hasChrome) await MT.api.storage.local.set({ [KEY]: stored });
        else localStorage.setItem(KEY, JSON.stringify(stored));
      } catch {
        for (const p of paths) dirty.add(p); // keep them for the next save
      }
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
    v.addEventListener('emptied', () => { if (v === MT.video) MT.emit('track-change', v); });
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

  // After an extension reload or update this copy loses its chrome.* connection
  // and a fresh copy takes over. The old one then steps aside: it puts the
  // original sound back, stops everything it scheduled and removes its panel.
  let watchTimer = 0;
  MT.retired = false;
  MT.retire = () => {
    if (MT.retired) return;
    MT.retired = true;
    clearInterval(watchTimer);
    MT.emit('retire');
  };

  MT.startVideoWatch = () => {
    MT.checkVideo();
    watchTimer = setInterval(() => {
      if (MT.hasChrome && !MT.alive()) return MT.retire();
      MT.checkVideo();
    }, 1000);
    document.addEventListener('yt-navigate-finish', () => {
      MT.checkVideo();
      MT.emit('navigate');
    });
  };
})();
