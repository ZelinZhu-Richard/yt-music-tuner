// Records the real Music Tuner demo on a real YouTube page for the promo.
//
//   node capture/record-demo.mjs probe   layout, capture resolution, thumbnails, processed-audio check
//   node capture/record-demo.mjs takes   takes A, B1, B2, C (video + tab audio) and clicks.json
//   node capture/record-demo.mjs stills  panel screenshots: beats/pads/loops/fx tabs and 8 themes
//
// A separate Chromium (Playwright's bundled build, temporary profile, no sign-in) loads the unpacked
// extension. The tab records itself with getDisplayMedia({preferCurrentTab}) + MediaRecorder, so video
// and the extension's processed audio come out of one recorder, in sync. Clicks are real (trusted)
// mouse events at button centres. The panel's shadow root is closed, so button boxes are read through
// the DevTools protocol (DOM.getDocument with pierce), and panel state is read from the extension's
// isolated world. Nothing in the extension is modified.

import { chromium } from 'playwright';
import { mkdirSync, writeFileSync, appendFileSync, rmSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '..');
const EXT = resolve(ROOT, '../extension');
const OUT = join(ROOT, 'public/capture');
const RAW = join(HERE, 'raw');
const PROFILE = process.env.MT_PROFILE || join(HERE, 'profile');

// ---- config (swap the track here) ------------------------------------------------------------
export const CONFIG = {
  url: 'https://www.youtube.com/watch?v=KvMY1uzSC1E',
  viewport: { width: 1280, height: 800 },
  dpr: 1.5,
  volume: 78,
  // Song-time windows. A take is refused if its planned song-time end crosses its limit.
  takes: {
    A: { seek: 27.0, limit: 46.5 },
    B1: { seek: 30.0, limit: 43.0 },
    B2: { seek: 53.0, limit: 63.5 },
    C: { seek: 30.6, limit: 45.0 },
  },
  waitAfterClick: 3.8, // seconds of wall clock after each click (trim padding)
};

const mode = process.argv[2] || 'probe';
mkdirSync(OUT, { recursive: true });
mkdirSync(RAW, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (...a) => console.log('[rec]', ...a);

// ---- browser --------------------------------------------------------------------------------
async function launch() {
  if (mode !== 'stills' && existsSync(PROFILE) && process.env.MT_KEEP_PROFILE !== '1') rmSync(PROFILE, { recursive: true, force: true });
  const ctx = await chromium.launchPersistentContext(PROFILE, {
    headless: false,
    viewport: null, // the real window decides the viewport, so tab capture sees what we see
    args: [
      `--disable-extensions-except=${EXT}`,
      `--load-extension=${EXT}`,
      `--force-device-scale-factor=${CONFIG.dpr}`,
      `--window-size=${CONFIG.viewport.width},${CONFIG.viewport.height + 87}`,
      '--auto-accept-this-tab-capture',
      '--autoplay-policy=no-user-gesture-required',
      '--disable-features=GlobalMediaControls',
      '--lang=en-US',
    ],
  });
  const page = ctx.pages()[0] || (await ctx.newPage());
  return { ctx, page };
}

// Adjust the OS window so innerWidth/innerHeight hit the target exactly.
async function fitWindow(page) {
  const cdp = await page.context().newCDPSession(page);
  const { windowId } = await cdp.send('Browser.getWindowForTarget');
  for (let i = 0; i < 3; i++) {
    const inner = await page.evaluate(() => ({ w: innerWidth, h: innerHeight }));
    const dw = CONFIG.viewport.width - inner.w, dh = CONFIG.viewport.height - inner.h;
    if (!dw && !dh) break;
    const { bounds } = await cdp.send('Browser.getWindowBounds', { windowId });
    await cdp.send('Browser.setWindowBounds', { windowId, bounds: { width: bounds.width + dw, height: bounds.height + dh } });
    await sleep(400);
  }
  return page.evaluate(() => ({ w: innerWidth, h: innerHeight, dpr: devicePixelRatio }));
}

// ---- extension isolated world ----------------------------------------------------------------
async function mtWorld(page) {
  const cdp = await page.context().newCDPSession(page);
  const contexts = [];
  cdp.on('Runtime.executionContextCreated', (e) => contexts.push(e.context));
  await cdp.send('Runtime.enable');
  await sleep(300);
  const find = () => contexts.filter((c) => c.auxData && c.auxData.type === 'isolated' && /Music Tuner/.test(c.name)).pop();
  for (let i = 0; i < 40 && !find(); i++) await sleep(250);
  const c = find();
  if (!c) throw new Error('extension isolated world not found');
  const run = async (expr) => {
    const r = await cdp.send('Runtime.evaluate', { expression: expr, contextId: find().id, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error('mt eval: ' + JSON.stringify(r.exceptionDetails).slice(0, 400));
    return r.result.value;
  };
  return { cdp, run };
}

const STATE_EXPR = `(() => { const s = window.MusicTuner.state; const r = window.MusicTuner.runtime || {};
  return { key: s.tune.semitones, cents: s.tune.cents, speed: s.tune.speed, vinyl: !!s.tune.turntable,
    preset: r.preset || null, vocals: s.karaoke.on ? 'off' : 'on', tab: s.ui.tab, theme: s.ui.theme,
    fx: { bass: s.fx.bass, low: s.fx.low, high: s.fx.high, reverb: s.fx.reverb, filter: s.fx.filter, echo: s.fx.echo } }; })()`;

// ---- closed shadow DOM boxes through CDP ------------------------------------------------------
async function panelNodes(cdp) {
  const { root } = await cdp.send('DOM.getDocument', { depth: -1, pierce: true });
  let shadow = null;
  const walk = (n) => {
    if (shadow) return;
    if (n.shadowRoots && n.shadowRoots.length && n.nodeName === 'DIV') {
      const sr = n.shadowRoots[0];
      if (JSON.stringify(sr).includes('"panel"')) { shadow = sr; return; }
    }
    for (const c of n.children || []) walk(c);
    for (const c of n.contentDocument ? [n.contentDocument] : []) walk(c);
  };
  walk(root);
  if (!shadow) throw new Error('panel shadow root not found');
  const flat = [];
  const text = (n) => (n.nodeType === 3 ? n.nodeValue : (n.children || []).map(text).join(''));
  const visit = (n, parentClasses) => {
    if (n.nodeType === 1) {
      const attrs = {};
      for (let i = 0; i < (n.attributes || []).length; i += 2) attrs[n.attributes[i]] = n.attributes[i + 1];
      flat.push({ id: n.nodeId, name: n.nodeName.toLowerCase(), cls: (attrs.class || '').split(/\s+/), attrs, text: text(n).trim(), parentClasses });
      for (const c of n.children || []) visit(c, attrs.class || '');
    }
  };
  for (const c of shadow.children || []) visit(c, '');
  return flat;
}

async function box(cdp, nodeId) {
  const { model } = await cdp.send('DOM.getBoxModel', { nodeId });
  const q = model.border; // [x1,y1,...] CSS px, viewport coordinates
  const xs = [q[0], q[2], q[4], q[6]], ys = [q[1], q[3], q[5], q[7]];
  const x = Math.min(...xs), y = Math.min(...ys);
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
}

// Find a panel element by a predicate over {name, cls, attrs, text}.
async function findBox(cdp, pred, label) {
  const nodes = await panelNodes(cdp);
  const n = nodes.find(pred);
  if (!n) throw new Error('panel element not found: ' + label);
  return { ...(await box(cdp, n.id)), nodeId: n.id };
}

const SEL = {
  panel: (n) => n.cls.includes('panel') && n.name === 'div',
  body: (n) => n.cls.includes('body') && n.name === 'div',
  tab: (id) => (n) => n.cls.includes('tab') && n.attrs['data-id'] === id,
  btn: (label) => (n) => n.name === 'button' && n.cls.includes('btn') && n.text === label,
  chip: (label) => (n) => n.name === 'button' && n.text === label && n.parentClasses.split(/\s+/).includes('chips'),
};

// ---- page-world helpers -----------------------------------------------------------------------
async function preparePage(page) {
  await page.goto(CONFIG.url, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#movie_player', { timeout: 30000 });
  // Bot check / CAPTCHA: stop, never try to get past it.
  const blocked = await page.evaluate(() => /not a bot|unusual traffic|recaptcha/i.test(document.body.innerText) || !!document.querySelector('iframe[src*="recaptcha"]'));
  if (blocked) throw new Error('YouTube is showing a bot check. Stopping (needs the user).');
  // Consent banner (EU): reject non-essential.
  const reject = page.locator('button:has-text("Reject all")').first();
  if (await reject.isVisible().catch(() => false)) await reject.click();
  // Keep geometry, hide the recommendations behind the docked panel.
  await page.addStyleTag({ content: '#related{visibility:hidden !important} ytd-watch-next-secondary-results-renderer{visibility:hidden !important}' });
  await waitNoAd(page);
  await page.evaluate((v) => { const p = document.getElementById('movie_player'); p.setVolume(v); p.unMute(); }, CONFIG.volume);
}

async function waitNoAd(page) {
  for (let i = 0; i < 120; i++) {
    const s = await page.evaluate(() => {
      const p = document.getElementById('movie_player');
      return { ad: !!p && p.classList.contains('ad-showing'), skip: !!document.querySelector('.ytp-skip-ad-button, .ytp-ad-skip-button-modern') };
    });
    if (!s.ad) return;
    if (s.skip) {
      const b = page.locator('.ytp-skip-ad-button, .ytp-ad-skip-button-modern').first();
      await b.click().catch(() => {});
    }
    await sleep(500);
  }
  throw new Error('ad did not finish');
}

async function seekPause(page, t) {
  await page.evaluate(async (t) => {
    const v = document.querySelector('video.html5-main-video');
    v.pause();
    v.currentTime = t;
    // seeked can fail to fire while YouTube is buffering a paused stream: cap the wait, then let readyState settle
    await Promise.race([new Promise((r) => (v.seeking ? v.addEventListener('seeked', r, { once: true }) : r())), new Promise((r) => setTimeout(r, 5000))]);
    for (let i = 0; i < 40 && v.readyState < 3; i++) await new Promise((r) => setTimeout(r, 150));
  }, t);
  await sleep(400);
  await waitNoAd(page);
  if (await playerError(page)) throw new Error('PLAYER_ERROR');
}
const playerError = (page) => page.evaluate(() => {
  const e = document.querySelector('.ytp-error');
  return !!e && getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().width > 0;
});
const play = (page) => page.evaluate(() => document.querySelector('video.html5-main-video').play());
const songTime = (page) => page.evaluate(() => document.querySelector('video.html5-main-video').currentTime);

// Mouse: teleport straight onto the target (never sweep across the player), park off the player.
async function clickAt(page, b, { gap = 0, twice = false } = {}) {
  const x = b.x + b.w / 2, y = b.y + b.h / 2;
  await page.mouse.move(x, y, { steps: 1 });
  await page.mouse.down(); await page.mouse.up();
  if (twice) { await sleep(gap || 120); await page.mouse.down(); await page.mouse.up(); }
}
async function park(page, panelBox) {
  await page.mouse.move(panelBox.x + panelBox.w / 2, Math.min(CONFIG.viewport.height - 4, panelBox.y + panelBox.h + 2), { steps: 1 });
}

// ---- recorder (page world) --------------------------------------------------------------------
let exposed = false;
async function setupRecorder(page) {
  if (!exposed) {
    // These bindings are reachable by any script on the page (YouTube), so the page never chooses a path:
    // take names and extensions come from a fixed allowlist, and the resolved path must stay inside RAW.
    const TAKES = new Set(['A', 'B1', 'B2', 'C', 'probe0', 'probe2']);
    const EXTS = new Set(['mp4', 'webm']);
    const files = {};
    await page.exposeFunction('__mtChunk', (take, b64) => {
      if (typeof take !== 'string' || !files[take] || typeof b64 !== 'string') return false;
      appendFileSync(files[take], Buffer.from(b64, 'base64'));
      return true;
    });
    await page.exposeFunction('__mtFile', (take, ext) => {
      if (!TAKES.has(take) || !EXTS.has(ext)) throw new Error('rejected recording target');
      const p = resolve(RAW, `${take}.${ext}`);
      if (dirname(p) !== resolve(RAW)) throw new Error('rejected recording path');
      files[take] = p;
      writeFileSync(p, Buffer.alloc(0));
      return true;
    });
    exposed = true;
  }
  // getDisplayMedia needs a user gesture: arm a one-shot click handler, then click blank page margin.
  await page.evaluate(() => {
    window.__mtClicks = [];
    window.addEventListener('pointerdown', (e) => { if (e.isTrusted) window.__mtClicks.push({ ts: e.timeStamp, x: e.clientX, y: e.clientY }); }, true);
    window.__mtArm = new Promise((resolve, reject) => {
      document.addEventListener('click', async () => {
        try {
          const stream = await navigator.mediaDevices.getDisplayMedia({
            video: { width: { ideal: 1920, max: 3840 }, height: { ideal: 1200, max: 2400 }, frameRate: { ideal: 30, max: 30 }, cursor: 'never' },
            audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, suppressLocalAudioPlayback: false },
            preferCurrentTab: true, selfBrowserSurface: 'include', surfaceSwitching: 'exclude',
          });
          window.__mtStream = stream;
          const vt = stream.getVideoTracks()[0];
          try { vt.contentHint = 'detail'; } catch {}
          resolve({ video: vt.getSettings(), audio: stream.getAudioTracks().map((t) => t.getSettings()) });
        } catch (e) { reject(String(e)); }
      }, { once: true, capture: true });
    });
  });
  await page.mouse.click(6, 420);
  const settings = await page.evaluate(() => window.__mtArm);
  log('capture settings', JSON.stringify(settings));
  return settings;
}

// Full page (re)load: page prep, panel dock + engine start, recorder armed.
async function bringUp(page, mt) {
  await preparePage(page);
  const world = mt || (await mtWorld(page));
  const layout = await setupPanel(page, world);
  const settings = mode === 'stills' ? null : await setupRecorder(page);
  return { mt: world, layout, settings };
}

async function startTake(page, take) {
  return page.evaluate(async (take) => {
    const types = ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus'];
    const mime = types.find((t) => MediaRecorder.isTypeSupported(t));
    const ext = mime.startsWith('video/mp4') ? 'mp4' : 'webm';
    await window.__mtFile(take, ext);
    const rec = new MediaRecorder(window.__mtStream, { mimeType: mime, videoBitsPerSecond: 30e6, audioBitsPerSecond: 320e3 });
    window.__mtRec = rec;
    window.__mtPending = [];
    rec.ondataavailable = (e) => {
      if (!e.data.size) return;
      const p = e.data.arrayBuffer().then((buf) => {
        let s = ''; const u = new Uint8Array(buf);
        for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
        return window.__mtChunk(take, btoa(s));
      });
      window.__mtPending.push(p);
    };
    const started = new Promise((r) => (rec.onstart = () => r(performance.now())));
    window.__mtClicks.length = 0;
    rec.start(1000);
    return { t0: await started, mime };
  }, take);
}

async function stopTake(page) {
  return page.evaluate(async () => {
    const rec = window.__mtRec;
    const done = new Promise((r) => (rec.onstop = r));
    rec.stop();
    await done;
    await Promise.all(window.__mtPending);
    return window.__mtClicks.slice();
  });
}

// ---- takes ------------------------------------------------------------------------------------
async function setupPanel(page, mt) {
  // Dock the panel over the (hidden) recommendations column, top aligned with the player.
  const lay = await page.evaluate(() => {
    const r = (el) => { const b = el.getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height }; };
    const player = r(document.querySelector('#movie_player'));
    const sec = document.querySelector('#secondary, #secondary-inner, ytd-watch-next-secondary-results-renderer');
    // Fallback when YouTube has no secondary column element: the column starts 24 px right of the player.
    const secondary = sec && sec.getBoundingClientRect().width > 50 ? r(sec) : { x: player.x + player.w + 24, y: player.y, w: innerWidth - (player.x + player.w + 24) - 16, h: player.h };
    return { player, secondary };
  });
  await mt.run(`(() => { const MT = window.MusicTuner; MT.set('ui.theme','sticker'); MT.set('ui.collapsed', false); MT.set('ui.tab','tune');
    MT.set('ui.x', ${Math.round(lay.secondary.x)}); MT.set('ui.y', ${Math.round(lay.player.y)}); MT.panel.show(); return true; })()`);
  await sleep(1200);
  // Start the audio engine before any take (its first pointerdown is the gesture), so the takes have
  // no routing glitch at the first recorded click. Click the footer status text, not a button.
  const status = await findBox(mt.cdp, (n) => n.cls.includes('status') && n.name === 'div', 'status');
  await page.mouse.click(status.x + 8, status.y + status.h / 2);
  for (let i = 0; i < 40; i++) {
    if ((await mt.run(`window.MusicTuner.engine.status`)) === 'running') break;
    await sleep(250);
  }
  log('engine', await mt.run(`window.MusicTuner.engine.status + ' worklet=' + window.MusicTuner.engine.workletOK`));
  return lay;
}

async function scrollBody(page, cdp, to) {
  // Scroll the panel body with the real wheel so the footage shows it (only between takes).
  const body = await findBox(cdp, SEL.body, 'body');
  await page.mouse.move(body.x + body.w / 2, body.y + body.h / 2, { steps: 1 });
  const target = await findBox(cdp, to.pred, to.label);
  const dy = target.y + target.h - (body.y + body.h) + 16;
  if (dy > 0) await page.mouse.wheel(0, dy);
  await sleep(500);
}

async function runTakes(page, mt, meta) {
  const clicks = [];
  const cdp = mt.cdp;
  const W = CONFIG.waitAfterClick * 1000;
  const reset = async () => {
    await mt.run(`(() => { const MT = window.MusicTuner; MT.presets.apply('reset'); MT.set('karaoke.on', false); MT.set('ui.tab','tune'); return true; })()`);
    await sleep(400);
  };
  const take = async (name, plan, steps) => {
    for (let attempt = 0; ; attempt++) {
      try { return await takeOnce(name, plan, steps); } catch (e) {
        if (attempt >= 1 || !/PLAYER_ERROR|ad did not finish/.test(e.message)) throw e;
        log(`take ${name}: ${e.message}, reloading the page and retrying once`);
        await page.evaluate(() => { try { window.__mtRec && window.__mtRec.state !== 'inactive' && window.__mtRec.stop(); } catch {} });
        await page.reload({ waitUntil: 'domcontentloaded' });
        await page.waitForSelector('#movie_player', { timeout: 30000 });
        await bringUp(page, mt);
        clicks.splice(0, clicks.length, ...clicks.filter((c) => c.take !== name));
        await reset();
        if (name !== 'A' && name !== 'C') await scrollBody(page, cdp, { pred: SEL.btn('Karaoke'), label: 'presets' });
      }
    }
  };
  const takeOnce = async (name, plan, steps) => {
    const T = CONFIG.takes[name];
    const end = T.seek + plan;
    if (end > T.limit) throw new Error(`take ${name}: planned song end ${end.toFixed(2)} crosses ${T.limit}`);
    await seekPause(page, T.seek);
    await waitNoAd(page);
    const { t0, mime } = await startTake(page, name);
    const tStart = Date.now();
    await play(page);
    const events = [];
    for (const s of steps) {
      if (s.wait) { await sleep(s.wait * 1000); continue; }
      const b = await findBox(cdp, s.pred, s.label);
      await clickAt(page, b, { twice: s.twice, gap: 120 });
      await sleep(250);
      const st = await mt.run(STATE_EXPR);
      events.push({ label: s.label, bbox: { x: b.x, y: b.y, w: b.w, h: b.h }, twice: !!s.twice, focus: s.focus || 'full', stateAfter: st, song: await songTime(page) });
      await park(page, meta.panel);
      await sleep(s.after != null ? s.after * 1000 : W);
    }
    const songEnd = await songTime(page);
    await page.evaluate(() => document.querySelector('video.html5-main-video').pause());
    const raw = await stopTake(page);
    if (await playerError(page)) throw new Error('PLAYER_ERROR');
    // Match each logged event to its trusted pointerdown(s) by order.
    let k = 0;
    for (const e of events) {
      const n = e.twice ? 2 : 1;
      const downs = raw.slice(k, k + n); k += n;
      e.t = (downs[0].ts - t0) / 1000;
      if (e.twice) e.t2 = (downs[1].ts - t0) / 1000;
      e.x = downs[0].x; e.y = downs[0].y;
      clicks.push({ take: name, ...e });
    }
    log(`take ${name}: ${((Date.now() - tStart) / 1000).toFixed(1)} s wall, song ${T.seek} → ${songEnd.toFixed(2)}, ${mime}`);
    meta.takes[name] = { seek: T.seek, songEnd, mime, wall: (Date.now() - tStart) / 1000 };
  };

  // A: step-ups (key +2 as one double click, then 1.25x). Step 4 is dropped (optional in the plan; keeps ~50 s).
  await reset();
  await take('A', 3.5 + 3.5 + 3.8 * 1.25 + 0.5, [
    { wait: 3.5 },
    { label: '+1', pred: SEL.btn('+1'), twice: true, after: 3.5 },
    { label: '1.25×', pred: SEL.chip('1.25×'), after: 3.8 },
  ]);
  // B1: nightcore, slowed + reverb (presets section scrolled into view first)
  await reset();
  await scrollBody(page, cdp, { pred: SEL.btn('Karaoke'), label: 'presets' });
  await take('B1', 1.0 + 3.5 * 1.25 + 3.8 * 0.82 + 0.5, [
    { wait: 1.0 },
    { label: 'Nightcore', pred: SEL.btn('Nightcore'), after: 3.5 },
    { label: 'Slowed + Reverb', pred: SEL.btn('Slowed + Reverb'), after: 3.8 },
  ]);
  // B2: lo-fi, bass boosted
  await reset();
  await scrollBody(page, cdp, { pred: SEL.btn('Karaoke'), label: 'presets' });
  await take('B2', 1.0 + 3.5 * 0.95 + 3.8 + 0.5, [
    { wait: 1.0 },
    { label: 'Lo-fi', pred: SEL.btn('Lo-fi'), after: 3.5 },
    { label: 'Bass Boosted', pred: SEL.btn('Bass Boosted'), after: 3.8 },
  ]);
  // C: karaoke (quick tab switch, then the hero click)
  await reset();
  await take('C', 2.0 + 0.6 + 4.2 + 1, [
    { wait: 2.0 },
    { label: 'Karaoke tab', pred: SEL.tab('karaoke'), focus: 'quick', after: 0.6 },
    { label: 'Remove vocals', pred: SEL.btn('Remove vocals'), after: 4.2 },
  ]);
  await reset();
  return clicks;
}

// ---- probe ------------------------------------------------------------------------------------
async function probe(page, mt, meta) {
  const cdp = mt.cdp;
  const panel = await findBox(cdp, SEL.panel, 'panel');
  meta.panel = panel;
  meta.panelFits = panel.y + panel.h <= CONFIG.viewport.height;
  await page.screenshot({ path: join(OUT, 'probe-layout.png') });
  // Processed-audio check: the same 3 s at 0 st and at +2 st.
  for (const [name, semis] of [['probe0', 0], ['probe2', 2]]) {
    await mt.run(`(() => { const MT = window.MusicTuner; MT.presets.apply('reset'); MT.set('tune.semitones', ${semis}); return true; })()`);
    await seekPause(page, 33.0);
    await startTake(page, name);
    await play(page);
    await sleep(3500);
    await page.evaluate(() => document.querySelector('video.html5-main-video').pause());
    await stopTake(page);
  }
  await mt.run(`window.MusicTuner.presets.apply('reset'), true`);
}

// ---- stills -----------------------------------------------------------------------------------
async function stills(page, mt) {
  const cdp = mt.cdp;
  mkdirSync(join(OUT, 'panel'), { recursive: true });
  const shot = async (name) => {
    await sleep(700);
    const p = await findBox(cdp, SEL.panel, 'panel');
    await page.screenshot({ path: join(OUT, 'panel', name + '.png'), clip: { x: p.x, y: p.y, width: p.w, height: p.h } });
  };
  await seekPause(page, 33.0);
  await play(page);
  await sleep(1500);
  // Beats: detect tempo, start drums locked to the song.
  await mt.run(`window.MusicTuner.set('ui.tab','beats'), true`);
  const start = await findBox(cdp, (n) => n.name === 'button' && /Start drums/.test(n.text), 'start drums');
  await clickAt(page, start);
  await sleep(1500); await shot('beats');
  // Pads
  await mt.run(`window.MusicTuner.set('ui.tab','pads'), true`);
  const horn = await findBox(cdp, (n) => n.name === 'button' && /air horn/i.test(n.text), 'air horn');
  await clickAt(page, horn); await shot('pads');
  // Loops: 4-beat loop
  await mt.run(`window.MusicTuner.set('ui.tab','loops'), true`);
  const four = await findBox(cdp, (n) => n.name === 'button' && n.text.trim() === '4', 'loop 4');
  await clickAt(page, four); await shot('loops');
  // FX: move the DJ filter
  await mt.run(`(() => { const MT = window.MusicTuner; MT.set('ui.tab','fx'); MT.set('fx.filter', -0.45); return true; })()`);
  await shot('fx');
  await mt.run(`(() => { const MT = window.MusicTuner; MT.drums && MT.drums.stop && MT.drums.stop(); MT.loops && MT.loops.clear && MT.loops.clear(); MT.presets.apply('reset'); return true; })()`);
  await page.evaluate(() => document.querySelector('video.html5-main-video').pause());
  // Themes on the tune page
  const themes = await mt.run(`window.MusicTuner.THEMES.map(t => ({ id: t.id, name: t.name, swatch: t.swatch, r: t.t['panel-r'] || '26px' }))`);
  writeFileSync(join(OUT, 'panel', 'themes.json'), JSON.stringify(themes, null, 1));
  await mt.run(`window.MusicTuner.set('ui.tab','tune'), true`);
  for (const t of themes) {
    await mt.run(`window.MusicTuner.set('ui.theme', ${JSON.stringify(t.id)}), true`);
    await shot('theme-' + t.id);
  }
  await mt.run(`window.MusicTuner.set('ui.theme','sticker'), true`);
}

// ---- main -------------------------------------------------------------------------------------
const { ctx, page } = await launch();
try {
  await page.goto('about:blank');
  const inner = await fitWindow(page);
  log('viewport', JSON.stringify(inner));
  const { mt, layout, settings } = await bringUp(page);
  const meta = { viewportW: CONFIG.viewport.width, viewportH: CONFIG.viewport.height, dpr: inner.dpr, inner, layout, takes: {} };
  meta.panel = await findBox(mt.cdp, SEL.panel, 'panel');
  if (mode === 'stills') {
    await stills(page, mt);
  } else {
    meta.videoW = settings.video.width; meta.videoH = settings.video.height; meta.capture = settings;
    if (mode === 'probe') {
      await probe(page, mt, meta);
      writeFileSync(join(OUT, 'probe.json'), JSON.stringify(meta, null, 1));
    } else {
      const clicks = await runTakes(page, mt, meta);
      writeFileSync(join(OUT, 'clicks.json'), JSON.stringify({ ...meta, clicks }, null, 1));
    }
  }
  log('done');
} catch (e) {
  console.error('[rec] FAILED:', e.message);
  await page.screenshot({ path: join(OUT, 'failure.png') }).catch(() => {});
  process.exitCode = 1;
} finally {
  await ctx.close();
}
