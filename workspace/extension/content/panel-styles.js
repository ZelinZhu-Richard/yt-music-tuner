/* Music Tuner – panel styles and themes.
 *
 * The panel's CSS is built from tokens (CSS custom properties). Each theme is a
 * set of token values plus a few signature rules, applied with
 * <div class="panel" data-theme="…">. Fonts ship inside the extension
 * (fonts/*.woff2, SIL OFL) and are registered with the FontFace API only when a
 * theme that uses them is shown. */
(() => {
  'use strict';
  const MT = window.MusicTuner;
  if (!MT || MT.modules.panelStyles) return;
  MT.modules.panelStyles = true;

  // ---- theme definitions ------------------------------------------------------------
  // fonts: [display, body, mono] Google family names (bundled; registered under a
  // random per-page prefix so pages can't spot them in document.fonts by name)
  // swatch: colours shown in the Settings picker
  const THEMES = [
    {
      id: 'sticker', name: 'Sticker Sheet', fonts: ['Funnel Display', 'Funnel Display', 'Funnel Display'],
      swatch: ['#0F6BDB', '#ffd6e7', '#cfe8ff', '#d9f7c8'],
      t: {
        bg: '#f7f7f5', 'bg-img': 'radial-gradient(circle, rgba(0,0,0,.07) 1px, transparent 1.2px)', 'bg-size': '14px 14px',
        ink: '#000', dim: '#3d3d3d', mute: '#5c5c5c', line: 'rgba(0,0,0,.1)',
        card: '#fff', 'card-1': '#ffd6e7', 'card-2': '#cfe8ff', 'card-3': '#d9f7c8', 'card-4': '#fff1b8',
        'card-r': '22px', 'card-bw': '0', 'card-shadow': '0 0 0 5px #fff, 0 6px 14px 5px rgba(0,0,0,.14)',
        accent: '#0F6BDB', 'accent-ink': '#fff', 'accent-2': '#000', 'accent-2-ink': '#fff',
        btn: '#fff', 'btn-ink': '#000', 'btn-line': 'transparent', 'btn-r': '999px', 'btn-bw': '0',
        'btn-shadow': '0 2px 0 rgba(0,0,0,.15)', 'btn-hover': 'translateY(-2px) rotate(-1deg)', 'btn-press': 'scale(.96)',
        track: 'rgba(0,0,0,.12)', fill: '#000', thumb: 'var(--accent)', 'thumb-ring': '0 0 0 4px #fff, 0 2px 6px rgba(0,0,0,.3)', 'track-h': '10px', 'thumb-s': '22px',
        'panel-r': '26px', 'panel-bw': '0', 'panel-line': 'transparent', tt: 'lowercase', 'title-w': '800', 'num-w': '800',
        'tab-ink': '#000', 'tab-on': 'var(--accent)', 'tab-on-ink': '#fff', 'tab-r': '999px',
        'toggle-off': 'rgba(0,0,0,.15)', knob: '#fff', 'pad-s': '85%', 'pad-l': '86%', 'pad-ink': '#000',
      },
      extra: `
        .head{padding:14px 12px 6px 16px}
        .title{background:var(--accent);color:#fff;padding:5px 13px 6px;border-radius:999px;box-shadow:0 0 0 4px #fff,0 4px 10px rgba(0,0,0,.15)}
        .tabs{gap:4px;padding:8px 10px 4px}.tab{font-size:9.5px}
        .tab:nth-child(2){background:#ffd6e7}.tab:nth-child(3){background:#cfe8ff}.tab:nth-child(4){background:#d9f7c8}
        .tab:nth-child(5){background:#fff1b8}.tab:nth-child(6){background:#ffe0cc}.tab:nth-child(7){background:#e5e5ff}
        .tab{box-shadow:0 2px 0 rgba(0,0,0,.12)}
        .body{gap:16px;padding:14px 14px}.page{gap:16px}
        .pad{box-shadow:0 0 0 4px #fff,0 4px 10px rgba(0,0,0,.14)}`,
    },
    {
      id: 'bubblegum', name: 'Bubblegum Deck', fonts: ['Bricolage Grotesque', 'Bricolage Grotesque', 'Bricolage Grotesque'],
      swatch: ['#ff87ab', '#def915', '#0a0a0a', '#ffffff'],
      t: {
        bg: '#ff87ab', ink: '#0a0a0a', dim: '#2b0a16', mute: '#4a1428', line: '#0a0a0a',
        card: '#fff', 'card-r': '20px', 'card-bw': '2.5px', 'card-line': '#0a0a0a', 'card-shadow': '4px 4px 0 #0a0a0a',
        accent: '#def915', 'accent-ink': '#0a0a0a', 'accent-2': '#0a0a0a', 'accent-2-ink': '#fff',
        btn: '#fff', 'btn-ink': '#0a0a0a', 'btn-line': '#0a0a0a', 'btn-r': '14px', 'btn-bw': '2.5px',
        'btn-shadow': '3px 3px 0 #0a0a0a', 'btn-hover': 'translate(-1px,-1px)', 'btn-press': 'translate(2px,2px)', 'btn-shadow-press': '1px 1px 0 #0a0a0a',
        track: '#ffd3e0', fill: 'var(--accent)', 'track-line': '2.5px solid #0a0a0a', thumb: '#fff', 'thumb-ring': '0 0 0 2.5px #0a0a0a, 2px 2px 0 2.5px #0a0a0a', 'track-h': '12px', 'thumb-s': '22px',
        'panel-r': '28px', 'panel-bw': '3px', 'panel-line': '#0a0a0a', 'panel-shadow': '8px 8px 0 var(--accent), 0 20px 50px rgba(0,0,0,.4)',
        tt: 'lowercase', 'title-w': '800', 'num-w': '800',
        'tab-ink': '#0a0a0a', 'tab-on': 'var(--accent)', 'tab-on-ink': '#0a0a0a', 'tab-r': '999px', 'tab-bg': '#fff',
        'toggle-off': '#ffd3e0', knob: '#fff', 'pad-s': '90%', 'pad-l': '72%', 'pad-ink': '#0a0a0a', 'pad-line': '2.5px solid #0a0a0a',
        'foot-bg': '#0a0a0a', 'foot-ink': '#fff',
      },
      extra: `.tabs{gap:5px;padding:6px 12px 10px;flex-wrap:wrap}.tab{border:2.5px solid #0a0a0a;box-shadow:2px 2px 0 #0a0a0a}
        .toggle{border:2.5px solid #0a0a0a}.pad{box-shadow:3px 3px 0 #0a0a0a}`,
    },
    {
      id: 'candy', name: 'Candy Arcade', fonts: ['Gabarito', 'Gabarito', 'Space Mono'],
      swatch: ['#ffd249', '#f53fd6', '#35d0ff', '#7cf08a'],
      t: {
        bg: '#ffd249', ink: '#0a0a0a', dim: '#3a2c00', mute: '#5e4a0a', line: '#0a0a0a',
        card: '#fff', 'card-1': '#0a0a0a', 'card-1-ink': '#ffd249', 'card-r': '22px', 'card-bw': '3px', 'card-line': '#0a0a0a',
        accent: '#f53fd6', 'accent-ink': '#0a0a0a', 'accent-2': '#35d0ff', 'accent-2-ink': '#0a0a0a',
        btn: '#fff', 'btn-ink': '#0a0a0a', 'btn-line': '#0a0a0a', 'btn-r': '14px', 'btn-bw': '3px',
        'btn-shadow': 'inset 0 -5px 0 rgba(0,0,0,.2)', 'btn-hover': 'translateY(-2px)', 'btn-press': 'translateY(2px)', 'btn-shadow-press': 'inset 0 -1px 0 rgba(0,0,0,.2)',
        track: '#0a0a0a', fill: '#0a0a0a', thumb: 'var(--accent)', 'thumb-ring': '0 0 0 3px #0a0a0a, inset 0 -4px 0 rgba(0,0,0,.25)', 'track-h': '12px', 'thumb-s': '26px',
        'panel-r': '30px', 'panel-bw': '3px', 'panel-line': '#0a0a0a', tt: 'uppercase', 'title-w': '900', 'num-w': '900',
        'tab-ink': '#0a0a0a', 'tab-on': 'var(--accent)', 'tab-on-ink': '#0a0a0a', 'tab-r': '14px', 'tab-bg': '#fff',
        'toggle-off': '#fff', knob: '#0a0a0a', 'pad-s': '95%', 'pad-l': '62%', 'pad-ink': '#0a0a0a', 'pad-line': '3px solid #0a0a0a',
      },
      extra: `.tabs{gap:4px;padding:8px 10px 10px}.tab{border:3px solid #0a0a0a;box-shadow:inset 0 -4px 0 rgba(0,0,0,.2)}
        .tab:nth-child(2){background:#35d0ff}.tab:nth-child(3){background:#7cf08a}.tab:nth-child(4){background:#ff6b4a}
        .page>.section:first-child{--ink:#ffd249;--dim:#ffd249;--mute:#35d0ff;--track:#333;--fill:#ffd249;--btn:#ffd249;--toggle-off:#333;--knob:#ffd249;color:#ffd249}
        .page>.section:first-child .num{font-family:var(--font-m)}
        .toggle{border:3px solid #0a0a0a}.pad{box-shadow:inset 0 -5px 0 rgba(0,0,0,.22)}`,
    },
    {
      id: 'boombox', name: 'Boombox', fonts: ['Anybody', 'Anybody', 'JetBrains Mono'],
      swatch: ['#ff8126', '#6bc7f5', '#c6f24e', '#de194b'],
      t: {
        bg: '#ff8126', ink: '#111', dim: '#2a1200', mute: '#5c2a05', line: '#111',
        card: '#f5f1e8', 'card-r': '12px', 'card-bw': '3px', 'card-line': '#111',
        accent: '#de194b', 'accent-ink': '#fff', 'accent-2': '#6bc7f5', 'accent-2-ink': '#111',
        btn: '#f5f1e8', 'btn-ink': '#111', 'btn-line': '#111', 'btn-r': '0 0 8px 8px', 'btn-bw': '3px',
        'btn-shadow': '0 4px 0 #111', 'btn-hover': 'none', 'btn-press': 'translateY(3px)', 'btn-shadow-press': '0 1px 0 #111',
        track: '#111', fill: '#111', thumb: '#f5f1e8', 'thumb-r': '4px', 'thumb-ring': '0 0 0 3px #111', 'track-h': '8px', 'thumb-s': '18px',
        'panel-r': '22px', 'panel-bw': '3px', 'panel-line': '#111', tt: 'uppercase', 'title-w': '900', 'num-w': '700', stretch: '125%',
        'tab-ink': '#111', 'tab-on': 'var(--accent)', 'tab-on-ink': '#fff', 'tab-r': '0 0 8px 8px', 'tab-bg': '#f5f1e8',
        'toggle-off': '#f5f1e8', 'toggle-on': '#c6f24e', knob: '#111', 'pad-s': '70%', 'pad-l': '80%', 'pad-ink': '#111', 'pad-line': '3px solid #111',
        'head-bg': 'radial-gradient(circle,#3a3a3a 1.4px,transparent 1.6px) 0 0/7px 7px, #111', 'head-ink': '#f5f1e8',
      },
      extra: `.tabs{gap:0;padding:10px 12px 6px}.tab{border:3px solid #111;border-left-width:0;box-shadow:0 4px 0 #111}.tab:first-child{border-left-width:3px}
        .tab.active{transform:translateY(3px);box-shadow:0 1px 0 #111}.num{font-family:var(--font-m)}.toggle{border:3px solid #111}.title{font-size:13px;font-stretch:112%}`,
    },
    {
      id: 'rave', name: 'Rave Flyer', fonts: ['Anybody', 'Space Mono', 'Space Mono'],
      swatch: ['#1423b8', '#1fc27a', '#ffe14a', '#ffffff'],
      t: {
        bg: '#1423b8', ink: '#fff', dim: '#dfe4ff', mute: '#b8c1f5', line: 'rgba(255,255,255,.35)',
        card: 'transparent', 'card-r': '0', 'card-bw': '0 0 2px 0', 'card-line': 'rgba(255,255,255,.35)',
        accent: '#1fc27a', 'accent-ink': '#06103f', 'accent-2': '#ffe14a', 'accent-2-ink': '#06103f',
        btn: 'transparent', 'btn-ink': '#fff', 'btn-line': '#fff', 'btn-r': '0', 'btn-bw': '2px',
        'btn-shadow': 'none', 'btn-hover': 'none', 'btn-press': 'scale(.95)',
        track: 'rgba(255,255,255,.3)', fill: 'var(--accent)', thumb: '#ffe14a', 'thumb-r': '0', 'thumb-ring': 'none', 'track-h': '4px', 'thumb-s': '18px',
        'panel-r': '0', 'panel-bw': '0', tt: 'uppercase', 'title-w': '900', 'num-w': '900', stretch: '55%', 'num-size': '64px',
        'tab-ink': '#fff', 'tab-on': 'var(--accent)', 'tab-on-ink': '#06103f', 'tab-r': '0', 'tab-bg': 'transparent',
        'toggle-off': 'rgba(255,255,255,.25)', knob: '#fff', 'pad-s': '80%', 'pad-l': '55%', 'pad-ink': '#fff', 'pad-line': '2px solid #fff',
        'head-bg': '#1423b8', 'foot-bg': '#ffe14a', 'foot-ink': '#06103f',
      },
      extra: `.head::before{content:"NOW PLAYING ✶ MUSIC TUNER ✶ LIVE FROM YOUR TAB ✶";position:absolute;left:0;right:0;top:0;background:#ffe14a;color:#06103f;font:700 9px var(--font-m);padding:2px 8px;white-space:nowrap;overflow:hidden}
        .head{position:relative;padding-top:24px}.title{font-size:24px}
        .tab{border:2px solid #fff;margin:0 -1px}.btn{font-size:10.5px;padding:7px 6px}.title{font-size:20px}.btn:hover{background:#fff;color:#1423b8}.section{padding:12px 2px}`,
    },
    {
      id: 'pixel', name: 'Pocket Pixel', fonts: ['Pixelify Sans', 'Silkscreen', 'Pixelify Sans'],
      swatch: ['#e3e2da', '#c6f19d', '#0f1f10', '#ff488b'],
      t: {
        bg: '#e3e2da', ink: '#0f1f10', dim: '#2f3a2f', mute: '#5d6150', line: '#c9c7bc',
        card: '#c6f19d', 'card-r': '4px', 'card-bw': '2px', 'card-line': '#9fc97a', 'card-shadow': 'inset 0 0 0 2px #9fc97a, 0 0 0 8px #5d6150',
        accent: '#ff488b', 'accent-ink': '#fff', 'accent-2': '#0f1f10', 'accent-2-ink': '#c6f19d',
        btn: '#cfcdc2', 'btn-ink': '#3b3d33', 'btn-line': 'transparent', 'btn-r': '999px', 'btn-bw': '0',
        'btn-shadow': 'inset 0 -3px 0 rgba(0,0,0,.2)', 'btn-hover': 'none', 'btn-press': 'translateY(2px)', 'btn-shadow-press': 'none',
        track: '#9fc97a', fill: '#0f1f10', thumb: '#0f1f10', 'thumb-r': '0', 'thumb-ring': 'none', 'track-h': '8px', 'thumb-s': '14px',
        'panel-r': '20px 20px 60px 20px', 'panel-bw': '0', 'panel-shadow': 'inset 0 -6px 0 #c9c7bc, 0 20px 60px rgba(0,0,0,.5)',
        tt: 'uppercase', 'title-w': '700', 'num-w': '700',
        'tab-ink': '#0f1f10', 'tab-on': '#0f1f10', 'tab-on-ink': '#c6f19d', 'tab-r': '0', 'tab-bg': 'transparent',
        'toggle-off': '#cfcdc2', knob: '#fff', 'pad-s': '0%', 'pad-l': '28%', 'pad-ink': '#c6f19d', 'pad-line': '0',
      },
      extra: `.body{gap:22px;padding:18px 20px}.page{gap:22px}.tab{font-size:8.5px}.btn{font-size:10px;padding:7px 5px}
        .btn.on{background:var(--accent);color:#fff;border-radius:999px}.pad{border-radius:50%!important;aspect-ratio:1}
        .section .btn{background:#0f1f10;color:#c6f19d;box-shadow:none;border-radius:2px}.section .btn.on{background:var(--accent);color:#fff}`,
    },
    {
      id: 'jukebox', name: 'Jukebox', fonts: ['Fraunces', 'DM Sans', 'Fraunces'],
      swatch: ['#e1ac10', '#24338f', '#c8202f', '#fff4d6'],
      t: {
        bg: '#e1ac10', ink: '#0b0b0b', dim: '#3a2c00', mute: '#5f4a06', line: '#0b0b0b',
        card: '#fff4d6', 'card-r': '18px', 'card-bw': '2.5px', 'card-line': '#0b0b0b', 'card-1-r': '70px 70px 16px 16px',
        accent: '#24338f', 'accent-ink': '#fff', 'accent-2': '#c8202f', 'accent-2-ink': '#fff',
        btn: '#fff4d6', 'btn-ink': '#0b0b0b', 'btn-line': '#0b0b0b', 'btn-r': '12px', 'btn-bw': '2px',
        'btn-shadow': 'none', 'btn-hover': 'translateY(-1px)', 'btn-press': 'translateY(1px)',
        track: '#f3dfa6', fill: 'var(--accent)', thumb: 'radial-gradient(circle at 35% 30%,#fff,#d9d9d9 60%,#9a9a9a)', 'thumb-ring': '0 0 0 2px #0b0b0b', 'track-h': '10px', 'thumb-s': '24px',
        'panel-r': '170px 170px 24px 24px', 'panel-bw': '3px', 'panel-line': '#0b0b0b', tt: 'none', 'title-w': '900', 'num-w': '900',
        'tab-ink': '#0b0b0b', 'tab-on': 'var(--accent)', 'tab-on-ink': '#fff', 'tab-r': '999px', 'tab-bg': '#fff4d6',
        'toggle-off': '#f3dfa6', knob: '#fff4d6', 'pad-s': '75%', 'pad-l': '60%', 'pad-ink': '#fff', 'pad-line': '2px solid #0b0b0b',
        'foot-bg': '#0b0b0b', 'foot-ink': '#e1ac10',
      },
      extra: `.head{justify-content:center;padding:30px 56px 8px;flex-wrap:wrap;gap:6px}.title{font-size:26px;font-style:italic;font-variation-settings:'SOFT' 100;text-align:center;flex-basis:100%}.spacer{display:none}
        .tabs{justify-content:center;gap:4px;flex-wrap:wrap}.tab{border:2px solid #0b0b0b;flex:none;padding:6px 10px}
        .page>.section:first-child{border-radius:70px 70px 16px 16px;text-align:center}.toggle{border:2px solid #0b0b0b}`,
    },
    {
      id: 'daydream', name: 'Daydream', fonts: ['Nunito', 'Nunito', 'Nunito'],
      swatch: ['#6bb4ee', '#ff5a1f', '#f4f9ff', '#0e1822'],
      t: {
        bg: '#6bb4ee', ink: '#0e1822', dim: '#1b3d5c', mute: '#2c4f6e', line: 'rgba(14,24,34,.15)',
        card: '#f4f9ff', 'card-r': '30px', 'card-bw': '0',
        accent: '#ff5a1f', 'accent-ink': '#0e1822', 'accent-2': '#0e1822', 'accent-2-ink': '#f4f9ff',
        btn: '#f4f9ff', 'btn-ink': '#0e1822', 'btn-line': 'transparent', 'btn-r': '999px', 'btn-bw': '0',
        'btn-shadow': '0 3px 0 #b9d8f3', 'btn-hover': 'translateY(-2px)', 'btn-press': 'translateY(2px)', 'btn-shadow-press': '0 1px 0 #b9d8f3',
        track: '#d6e9fa', fill: '#0e1822', thumb: 'var(--accent)', 'thumb-ring': '0 0 0 5px rgba(255,90,31,.25)', 'track-h': '12px', 'thumb-s': '24px',
        'panel-r': '34px', 'panel-bw': '0', tt: 'lowercase', 'title-w': '900', 'num-w': '900',
        'tab-ink': '#0e1822', 'tab-on': '#0e1822', 'tab-on-ink': '#f4f9ff', 'tab-r': '999px', 'tab-bg': '#f4f9ff',
        'toggle-off': '#d6e9fa', 'toggle-on': '#0e1822', knob: 'var(--accent)', 'pad-s': '80%', 'pad-l': '88%', 'pad-ink': '#0e1822', 'pad-line': '0',
      },
      extra: `.panel::before{content:"";position:absolute;right:-40px;top:-40px;width:130px;height:130px;border-radius:50%;background:var(--accent);opacity:.9;pointer-events:none}
        .head,.tabs{position:relative}.tabs{gap:5px;flex-wrap:wrap;padding:6px 12px 8px}.tab{box-shadow:0 3px 0 #b9d8f3}`,
    },
    {
      id: 'afterhours', name: 'Afterhours Candy', fonts: ['Syne', 'Syne', 'Martian Mono'],
      swatch: ['#000000', '#9ae187', '#93f1f7', '#ff9ad5'],
      t: {
        bg: '#000', ink: '#fff', dim: '#d0d0d0', mute: '#9a9a9a', line: '#262626',
        card: '#111', 'card-1': '#9ae187', 'card-1-ink': '#000', 'card-r': '20px', 'card-bw': '0',
        accent: '#ff9ad5', 'accent-ink': '#000', 'accent-2': '#93f1f7', 'accent-2-ink': '#000',
        btn: '#1c1c1c', 'btn-ink': '#fff', 'btn-line': 'transparent', 'btn-r': '14px', 'btn-bw': '0',
        'btn-shadow': 'none', 'btn-hover': 'translateY(-2px)', 'btn-press': 'scale(.96)',
        track: '#1c1c1c', fill: 'var(--accent-2)', thumb: '#fff', 'thumb-ring': '0 0 0 5px #000', 'track-h': '20px', 'thumb-s': '20px',
        'panel-r': '28px', 'panel-bw': '1px', 'panel-line': '#262626', tt: 'lowercase', 'title-w': '800', 'num-w': '800',
        'tab-ink': '#fff', 'tab-on': 'var(--accent)', 'tab-on-ink': '#000', 'tab-r': '12px', 'tab-bg': '#1c1c1c',
        'toggle-off': '#1c1c1c', 'toggle-on': 'var(--accent)', knob: '#000', 'pad-s': '80%', 'pad-l': '78%', 'pad-ink': '#000', 'pad-line': '0',
      },
      extra: `.tabs{gap:4px;padding:6px 10px 10px}
        .page>.section:nth-child(1),.page>.section:nth-child(2){--ink:#000;--dim:#000;--mute:#1f3a1a;--track:rgba(0,0,0,.18);--fill:#000;--btn:#000;--btn-ink:#fff;--toggle-off:rgba(0,0,0,.2);--knob:#fff;color:#000}
        .page>.section:nth-child(2){background:#93f1f7;--mute:#0b3d40}`,
    },
    {
      id: 'velvet', name: 'Velvet Disco', fonts: ['Besley', 'Outfit', 'Besley'],
      swatch: ['#3d0012', '#ff99d3', '#f4d96c', '#4d0519'],
      t: {
        bg: '#3d0012', ink: '#ff99d3', dim: '#ffc2e6', mute: '#d98ab3', line: '#7a1f3a',
        card: '#4d0519', 'card-r': '22px', 'card-bw': '0',
        accent: '#f4d96c', 'accent-ink': '#3d0012', 'accent-2': '#ff99d3', 'accent-2-ink': '#3d0012',
        btn: '#4d0519', 'btn-ink': '#ff99d3', 'btn-line': '#7a1f3a', 'btn-r': '999px', 'btn-bw': '1.5px',
        'btn-shadow': 'none', 'btn-hover': 'translateY(-2px)', 'btn-press': 'translateY(1px)',
        track: '#5e1428', fill: 'var(--accent)', thumb: '#ff99d3', 'thumb-ring': '0 0 0 3px #3d0012', 'track-h': '6px', 'thumb-s': '18px',
        'panel-r': '30px', 'panel-bw': '0', tt: 'none', 'title-w': '900', 'num-w': '900',
        'tab-ink': '#ff99d3', 'tab-on': 'var(--accent)', 'tab-on-ink': '#3d0012', 'tab-r': '999px', 'tab-bg': '#4d0519',
        'toggle-off': '#5e1428', 'toggle-on': '#ff99d3', knob: '#3d0012', 'pad-s': '70%', 'pad-l': '35%', 'pad-ink': '#ff99d3', 'pad-line': '1.5px solid #7a1f3a',
      },
      extra: `.title{font-style:italic;font-size:22px}.section>h3{font-family:var(--font-d);font-style:italic;font-size:15px;text-transform:none;letter-spacing:0;color:var(--ink)}
        .tabs{gap:4px;flex-wrap:wrap;padding:6px 12px 8px}.tab{border:1.5px solid #7a1f3a}`,
    },
    {
      id: 'acid', name: 'Acid Tape', fonts: ['Unbounded', 'IBM Plex Mono', 'IBM Plex Mono'],
      swatch: ['#B6FE00', '#0D470C', '#0A1F0A', '#E9FFD0'],
      t: {
        bg: '#0A1F0A', ink: '#E9FFD0', dim: '#CDEBB0', mute: '#9FD46A', line: '#1D4F1B',
        card: '#0D2F0C', 'card-r': '20px', 'card-bw': '0',
        accent: '#B6FE00', 'accent-ink': '#0A1F0A', 'accent-2': '#E9FFD0', 'accent-2-ink': '#0A1F0A',
        btn: '#123A11', 'btn-ink': '#E9FFD0', 'btn-line': '#1D4F1B', 'btn-r': '999px', 'btn-bw': '2px',
        'btn-shadow': 'none', 'btn-hover': 'translateY(-1px)', 'btn-press': 'scale(.97)',
        track: '#1D4F1B', fill: 'var(--accent)', thumb: '#E9FFD0', 'thumb-ring': '0 0 0 4px var(--accent)', 'track-h': '8px', 'thumb-s': '16px',
        'panel-r': '26px', 'panel-bw': '2px', 'panel-line': '#1D4F1B', tt: 'uppercase', 'title-w': '800', 'num-w': '800',
        'tab-ink': '#CDEBB0', 'tab-on': 'var(--accent)', 'tab-on-ink': '#0A1F0A', 'tab-r': '16px', 'tab-bg': '#0D2F0C',
        'toggle-off': '#061506', knob: '#E9FFD0', 'pad-s': '70%', 'pad-l': '30%', 'pad-ink': '#E9FFD0', 'pad-line': '0',
      },
      extra: `.tabs{gap:4px;padding:4px 10px 10px}.section>h3{font-family:var(--font-d)}`,
    },
    {
      id: 'nightdrive', name: 'Night Drive', fonts: ['Sora', 'Sora', 'Space Mono'],
      swatch: ['#0B0B1E', '#B555C6', '#3F46DC', '#ECEBFF'],
      t: {
        bg: '#0B0B1E', ink: '#ECEBFF', dim: '#C9CAF0', mute: '#9A9CC8', line: '#23244A',
        card: 'rgba(255,255,255,.02)', 'card-r': '14px', 'card-bw': '1px', 'card-line': '#23244A',
        accent: '#B555C6', 'accent-ink': '#fff', 'accent-2': '#3F46DC', 'accent-2-ink': '#fff',
        btn: 'rgba(255,255,255,.03)', 'btn-ink': '#ECEBFF', 'btn-line': '#2A2B4E', 'btn-r': '10px', 'btn-bw': '1px',
        'btn-shadow': 'none', 'btn-hover': 'none', 'btn-press': 'scale(.97)',
        track: '#2A2B4E', fill: 'var(--accent)', thumb: '#fff', 'thumb-ring': '0 0 0 4px rgba(181,85,198,.25), 0 0 14px var(--accent)', 'track-h': '3px', 'thumb-s': '14px',
        'panel-r': '18px', 'panel-bw': '1px', 'panel-line': '#2A2B4E', tt: 'none', 'title-w': '600', 'num-w': '300',
        'tab-ink': '#9A9CC8', 'tab-on': 'transparent', 'tab-on-ink': '#fff', 'tab-r': '0', 'tab-bg': 'transparent',
        'toggle-off': '#2A2B4E', 'toggle-on': 'var(--accent-2)', knob: '#fff', 'pad-s': '60%', 'pad-l': '22%', 'pad-ink': '#ECEBFF', 'pad-line': '1px solid #2A2B4E',
      },
      extra: `.tab.active{box-shadow:inset 0 -2px 0 var(--accent)}.num{text-shadow:0 0 22px var(--accent)}`,
    },
    {
      id: 'interceptor', name: 'Interceptor', fonts: ['Barlow Condensed', 'JetBrains Mono', 'JetBrains Mono'],
      swatch: ['#000000', '#FC4F00', '#2E2E2E', '#F2F2F2'],
      t: {
        bg: '#000', ink: '#F2F2F2', dim: '#BDBDBD', mute: '#8A8A8A', line: '#2E2E2E',
        card: '#000', 'card-r': '0', 'card-bw': '1px', 'card-line': '#2E2E2E',
        accent: '#FC4F00', 'accent-ink': '#000', 'accent-2': '#F2F2F2', 'accent-2-ink': '#000',
        btn: '#0E0E0E', 'btn-ink': '#F2F2F2', 'btn-line': '#2E2E2E', 'btn-r': '0', 'btn-bw': '1px',
        'btn-shadow': 'none', 'btn-hover': 'none', 'btn-press': 'scale(.98)',
        track: '#333', fill: 'var(--accent)', thumb: 'var(--accent)', 'thumb-r': '0', 'thumb-ring': 'none', 'track-h': '2px', 'thumb-s': '16px',
        'panel-r': '0', 'panel-bw': '1px', 'panel-line': '#2E2E2E', tt: 'uppercase', 'title-w': '700', 'num-w': '800',
        'tab-ink': '#BDBDBD', 'tab-on': 'var(--accent)', 'tab-on-ink': '#000', 'tab-r': '0', 'tab-bg': '#000',
        'toggle-off': '#2E2E2E', knob: '#F2F2F2', 'pad-s': '0%', 'pad-l': '8%', 'pad-ink': '#F2F2F2', 'pad-line': '1px solid #2E2E2E',
      },
      extra: `.tabs{gap:0}.tab{border-right:1px solid #2E2E2E}.num{font-family:var(--font-m);color:var(--accent)}.btn:hover{border-color:#F2F2F2}.title{font-size:17px;letter-spacing:.06em}`,
    },
    {
      id: 'paper', name: 'Paper Studio', fonts: ['Instrument Serif', 'Inter Tight', 'Inter Tight'],
      swatch: ['#F4F3EF', '#14140F', '#FF5400', '#F8EEE8'],
      t: {
        bg: '#F4F3EF', ink: '#14140F', dim: '#3a3933', mute: '#5E5C55', line: '#D9D6CC',
        card: 'transparent', 'card-r': '0', 'card-bw': '0 0 1px 0', 'card-line': '#D9D6CC',
        accent: '#FF5400', 'accent-ink': '#14140F', 'accent-2': '#14140F', 'accent-2-ink': '#F4F3EF',
        btn: 'transparent', 'btn-ink': '#14140F', 'btn-line': '#14140F', 'btn-r': '999px', 'btn-bw': '1px',
        'btn-shadow': 'none', 'btn-hover': 'none', 'btn-press': 'scale(.97)',
        track: '#C9C5B8', fill: '#14140F', thumb: '#F4F3EF', 'thumb-ring': '0 0 0 1.5px #14140F', 'track-h': '1px', 'thumb-s': '15px',
        'panel-r': '6px', 'panel-bw': '0', tt: 'none', 'title-w': '400', 'num-w': '400', 'num-size': '64px',
        'tab-ink': '#5E5C55', 'tab-on': 'transparent', 'tab-on-ink': '#14140F', 'tab-r': '0', 'tab-bg': 'transparent',
        'toggle-off': 'transparent', 'toggle-on': '#14140F', knob: '#F4F3EF', 'pad-s': '60%', 'pad-l': '88%', 'pad-ink': '#14140F', 'pad-line': '1px solid #14140F',
        'foot-bg': '#14140F', 'foot-ink': '#F4F3EF',
      },
      extra: `.title{font-size:24px}.title::after{content:"";display:inline-block;width:8px;height:8px;border-radius:50%;background:var(--accent);margin-left:6px;vertical-align:4px}
        .section>h3{font-family:var(--font-d);font-style:italic;font-size:17px;text-transform:none;letter-spacing:0;color:var(--ink)}
        .tab.active{box-shadow:inset 0 -2px 0 var(--accent)}.tabs{border-bottom:1px solid #14140F}.btn:hover{background:#14140F;color:#F4F3EF}.toggle{border:1px solid #14140F}.toggle:not(.on)::after{background:#14140F}`,
    },
    {
      id: 'graphite', name: 'Graphite', fonts: ['Manrope', 'Manrope', 'DM Mono'],
      swatch: ['#182124', '#1E6EF3', '#6A7681', '#F2F0F0'],
      t: {
        bg: '#182124', ink: '#F2F0F0', dim: '#C5CDD3', mute: '#9AA5AE', line: '#2C383D',
        card: '#1F2A2E', 'card-r': '16px', 'card-bw': '0',
        accent: '#1E6EF3', 'accent-ink': '#fff', 'accent-2': '#3DDC97', 'accent-2-ink': '#0E1416',
        btn: '#243034', 'btn-ink': '#F2F0F0', 'btn-line': 'transparent', 'btn-r': '10px', 'btn-bw': '0',
        'btn-shadow': 'none', 'btn-hover': 'none', 'btn-press': 'scale(.97)',
        track: '#2C383D', fill: 'var(--accent)', thumb: '#F2F0F0', 'thumb-ring': '0 2px 6px rgba(0,0,0,.5)', 'track-h': '6px', 'thumb-s': '16px',
        'panel-r': '20px', 'panel-bw': '1px', 'panel-line': '#2C383D', tt: 'none', 'title-w': '700', 'num-w': '800',
        'tab-ink': '#9AA5AE', 'tab-on': '#2A363B', 'tab-on-ink': '#F2F0F0', 'tab-r': '10px', 'tab-bg': 'transparent',
        'toggle-off': '#2C383D', knob: '#fff', 'pad-s': '40%', 'pad-l': '25%', 'pad-ink': '#F2F0F0', 'pad-line': '0',
      },
      extra: `.tabs{margin:0 10px;padding:4px;border-radius:14px;background:#10171A;border:0}.tab.active{box-shadow:0 1px 3px rgba(0,0,0,.4)}`,
    },
  ];

  // Opaque per-page aliases: document.fonts shows e.g. "k3f9a2 4", not the family name.
  const FONT_PREFIX = 'k' + Math.random().toString(36).slice(2, 8);
  const aliases = new Map();
  MT.fontFamily = (name) => {
    if (!aliases.has(name)) aliases.set(name, `${FONT_PREFIX} ${aliases.size + 1}`);
    return aliases.get(name);
  };
  MT.THEMES = THEMES;
  MT.DEFAULT_THEME = 'sticker';
  MT.themeById = (id) => THEMES.find((t) => t.id === id) || THEMES[0];

  // ---- fonts ---------------------------------------------------------------------------
  let fontIndex = null;
  const loadedFamilies = new Map();
  async function fontsJson() {
    if (!fontIndex) fontIndex = fetch(MT.assetURL('fonts/fonts.json')).then((r) => r.json()).catch(() => ({}));
    return fontIndex;
  }
  MT.loadFonts = async (families) => {
    const idx = await fontsJson();
    await Promise.all([...new Set(families)].map((fam) => {
      if (loadedFamilies.has(fam)) return loadedFamilies.get(fam);
      const p = Promise.all((idx[fam] || []).map(async (f) => {
        const desc = { weight: f.weight, style: f.style };
        if (f.stretch) desc.stretch = f.stretch;
        const face = new FontFace(MT.fontFamily(fam), `url("${MT.assetURL('fonts/' + f.file)}") format("woff2")`, desc);
        await face.load();
        document.fonts.add(face);
      })).catch((e) => MT.warn('font failed', fam, e));
      loadedFamilies.set(fam, p);
      return p;
    }));
  };

  // ---- CSS -------------------------------------------------------------------------------
  const BASE = `
:host { all: initial; }
* { box-sizing: border-box; }
.panel {
  --bg-img: none; --bg-size: auto; --card-line: transparent; --card-shadow: none; --card-1-ink: inherit;
  --btn-shadow-press: var(--btn-shadow); --track-line: none; --thumb-r: 50%; --stretch: 100%;
  --panel-shadow: 0 20px 60px rgba(0,0,0,.55); --num-size: 34px; --toggle-on: var(--accent);
  --tab-bg: transparent; --pad-line: 0; --head-bg: transparent; --head-ink: var(--ink); --foot-bg: transparent; --foot-ink: var(--mute);
  position: relative; width: 360px; max-height: calc(100vh - 24px);
  display: flex; flex-direction: column;
  color: var(--ink); font: 500 12.5px/1.35 var(--font-b), system-ui, sans-serif; font-stretch: var(--stretch);
  background-color: var(--bg); background-image: var(--bg-img); background-size: var(--bg-size);
  border: var(--panel-bw) solid var(--panel-line); border-radius: var(--panel-r);
  box-shadow: var(--panel-shadow); overflow: hidden; user-select: none; -webkit-user-select: none;
}
.head { display: flex; align-items: center; gap: 6px; padding: 10px 8px 8px 12px; cursor: grab; background: var(--head-bg); color: var(--head-ink); }
.head:active { cursor: grabbing; }
.logo { width: 22px; height: 22px; flex: none; }
.title { margin: 0; font: var(--title-w) 16px/1.1 var(--font-d), system-ui, sans-serif; letter-spacing: -.01em; text-transform: var(--tt); white-space: nowrap; }
.spacer { flex: 1; }
.meter { width: 40px; flex: 0 1 40px; min-width: 16px; height: 6px; border-radius: 3px; background: rgba(0,0,0,.18); display: block; }
.iconbtn { all: unset; width: 30px; height: 30px; display: grid; place-items: center; border-radius: var(--btn-r); color: var(--head-ink); cursor: pointer; background: var(--btn); border: var(--btn-bw) solid var(--btn-line); box-shadow: var(--btn-shadow); transition: transform .08s; }
.iconbtn:hover { transform: var(--btn-hover); }
.iconbtn:active { transform: var(--btn-press); box-shadow: var(--btn-shadow-press); }
.iconbtn svg { width: 15px; height: 15px; }
.iconbtn { color: var(--btn-ink); }
.power.on { background: var(--accent); color: var(--accent-ink); border-color: var(--accent); }
.tabs { display: flex; padding: 4px 8px 6px; gap: 2px; }
.tab { all: unset; box-sizing: border-box; flex: 1; display: flex; flex-direction: column; align-items: center; gap: 2px; text-align: center; padding: 6px 2px 5px; font: 700 10px/1.1 var(--font-b), system-ui, sans-serif; color: var(--tab-ink); background: var(--tab-bg); border-radius: var(--tab-r); cursor: pointer; text-transform: var(--tt); transition: transform .08s; white-space: nowrap; }
.tab svg { width: 16px; height: 16px; }
.tab span { max-width: 100%; overflow: hidden; text-overflow: ellipsis; }
.tab:hover { transform: var(--btn-hover); }
.tab.active { background: var(--tab-on) !important; color: var(--tab-on-ink) !important; }
.body { overflow-y: auto; padding: 10px; display: flex; flex-direction: column; gap: 10px; min-height: 0; }
.body::-webkit-scrollbar { width: 8px; }
.body::-webkit-scrollbar-thumb { background: var(--line); border-radius: 4px; }
.page { display: none; flex-direction: column; gap: 10px; }
.page.active { display: flex; }
.section { background: var(--card); border: solid var(--card-line); border-width: var(--card-bw); border-radius: var(--card-r); box-shadow: var(--card-shadow); padding: 12px; display: flex; flex-direction: column; gap: 8px; }
.page > .section:nth-child(4n+1) { background: var(--card-1, var(--card)); color: var(--card-1-ink); }
.page > .section:nth-child(4n+2) { background: var(--card-2, var(--card)); }
.page > .section:nth-child(4n+3) { background: var(--card-3, var(--card)); }
.page > .section:nth-child(4n+4) { background: var(--card-4, var(--card)); }
.section > h3 { margin: 0; font: 800 10.5px var(--font-b), system-ui, sans-serif; letter-spacing: .08em; text-transform: uppercase; color: var(--mute); display: flex; justify-content: space-between; align-items: center; gap: 8px; }
.row { display: grid; grid-template-columns: 72px 1fr 52px; align-items: center; gap: 8px; }
.row > label { color: var(--dim); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; text-transform: var(--tt); }
.val { font: 700 11.5px var(--font-m), ui-monospace, monospace; text-align: right; }
input[type=range] { -webkit-appearance: none; appearance: none; width: 100%; height: 26px; background: transparent; margin: 0; cursor: pointer; }
input[type=range]:focus { outline: none; }
input[type=range]::-webkit-slider-runnable-track {
  height: var(--track-h); border-radius: calc(var(--track-h) / 2); border: var(--track-line);
  background: linear-gradient(90deg, var(--track) var(--a, 0%), var(--fill) var(--a, 0%), var(--fill) var(--b, 50%), var(--track) var(--b, 50%));
}
input[type=range]::-webkit-slider-thumb { -webkit-appearance: none; width: var(--thumb-s); height: var(--thumb-s); border-radius: var(--thumb-r); background: var(--thumb); margin-top: calc((var(--track-h) - var(--thumb-s)) / 2 - 1px); box-shadow: var(--thumb-ring); }
.btn { all: unset; box-sizing: border-box; padding: 7px 10px; border-radius: var(--btn-r); background: var(--btn); color: var(--btn-ink); border: var(--btn-bw) solid var(--btn-line); box-shadow: var(--btn-shadow); font: 700 12px var(--font-b), system-ui, sans-serif; text-transform: var(--tt); cursor: pointer; text-align: center; white-space: nowrap; transition: transform .08s, box-shadow .08s; }
.btn:hover { transform: var(--btn-hover); }
.btn:active { transform: var(--btn-press); box-shadow: var(--btn-shadow-press); }
.btn.on { background: var(--accent); color: var(--accent-ink); border-color: var(--accent); }
.btn.cyan.on { background: var(--accent-2); color: var(--accent-2-ink); border-color: var(--accent-2); }
.btn.big { padding: 11px 12px; font-size: 13.5px; }
.btn.wide { flex: 1; }
.btn[disabled] { opacity: .5; pointer-events: none; }
.chips { display: flex; flex-wrap: wrap; gap: 5px; }
.btn { max-width: 100%; overflow: hidden; text-overflow: ellipsis; }
.grid3 > *, .grid4 > *, .flex > * { min-width: 0; }
.title { overflow: hidden; text-overflow: ellipsis; min-width: 0; }
.chips .btn { padding: 6px 9px; font-size: 11.5px; }
.grid3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }
.grid4 { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; }
.flex { display: flex; gap: 6px; align-items: center; }
.readout { display: flex; align-items: baseline; gap: 6px; }
.readout .num { font: var(--num-w) var(--num-size)/1 var(--font-d), system-ui, sans-serif; letter-spacing: -.03em; }
.readout .unit { color: var(--mute); font-weight: 700; text-transform: var(--tt); }
.readout .sub { color: var(--mute); font-size: 11px; margin-left: auto; text-align: right; }
.switch { display: flex; align-items: center; justify-content: space-between; gap: 10px; color: var(--dim); text-transform: var(--tt); }
.switch .text small { display: block; color: var(--mute); font-size: 10.5px; text-transform: none; }
.toggle { all: unset; box-sizing: border-box; width: 40px; height: 24px; border-radius: 12px; background: var(--toggle-off); position: relative; cursor: pointer; flex: none; transition: background .15s; }
.toggle::after { content: ''; position: absolute; top: 50%; left: 4px; width: 16px; height: 16px; margin-top: -8px; border-radius: 50%; background: var(--knob); transition: left .15s; box-shadow: 0 1px 2px rgba(0,0,0,.25); }
.toggle.on { background: var(--toggle-on); }
.toggle.on::after { left: calc(100% - 20px); }
.steps { display: grid; grid-template-columns: 48px repeat(16, 1fr); gap: 3px; align-items: center; }
.steps .lbl { color: var(--dim); font-size: 10px; white-space: nowrap; overflow: hidden; text-transform: var(--tt); }
.cell { all: unset; height: 15px; border-radius: 3px; background: color-mix(in srgb, var(--ink) 9%, transparent); cursor: pointer; }
.cell.q { background: color-mix(in srgb, var(--ink) 16%, transparent); }
.cell.x { background: var(--accent); }
.cell.o { background: color-mix(in srgb, var(--accent) 45%, transparent); }
.cell.now { box-shadow: 0 0 0 1.5px var(--ink); }
.pads { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; }
.pad { all: unset; box-sizing: border-box; aspect-ratio: 1; border-radius: var(--card-r); cursor: pointer; padding: 6px; display: flex; flex-direction: column; justify-content: space-between; background: hsl(var(--h) var(--pad-s) var(--pad-l)); color: var(--pad-ink); border: var(--pad-line); transition: transform .06s; text-transform: var(--tt); }
.pad:hover { transform: var(--btn-hover); }
.pad .n { font: 800 10px/1.15 var(--font-b), system-ui, sans-serif; letter-spacing: -0.02em; overflow-wrap: break-word; }
.pad .k { align-self: flex-end; font: 700 9.5px var(--font-m), ui-monospace, monospace; opacity: .7; border: 1px solid currentColor; border-radius: 4px; padding: 0 4px; text-transform: uppercase; }
.pad.hit { background: var(--accent); color: var(--accent-ink); transform: scale(.95); }
.foot { display: flex; align-items: center; gap: 8px; padding: 8px 10px 10px 14px; color: var(--foot-ink); background: var(--foot-bg); font-size: 11.5px; }
.status { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.status.err { color: #e5484d; white-space: normal; font-weight: 700; }
.status.ok::before { content: ''; display: inline-block; width: 7px; height: 7px; border-radius: 50%; background: var(--accent); margin-right: 6px; vertical-align: 0; }
.hint { color: var(--mute); font-size: 11px; line-height: 1.45; }
.hint b { color: var(--dim); }
.collapsed .tabs, .collapsed .body, .collapsed .foot { display: none; }
.collapsed { width: 270px; }
select { all: unset; background: var(--btn); border: var(--btn-bw) solid var(--btn-line); border-radius: 8px; padding: 4px 8px; font-size: 12px; color: var(--btn-ink); cursor: pointer; }
.cue { position: relative; }
.cue .x { position: absolute; top: -6px; right: -6px; width: 16px; height: 16px; border-radius: 50%; background: var(--ink); color: var(--bg); font-size: 10px; line-height: 16px; text-align: center; display: none; cursor: pointer; }
.cue.set .x { display: block; }
.cue.set { background: var(--accent-2); color: var(--accent-2-ink); }
.spin { display: inline-block; width: 10px; height: 10px; border: 2px solid currentColor; border-right-color: transparent; border-radius: 50%; animation: spin .7s linear infinite; vertical-align: -1px; margin-right: 5px; }
@keyframes spin { to { transform: rotate(360deg); } }
/* Settings: theme picker */
.themes { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
.theme { all: unset; box-sizing: border-box; cursor: pointer; border-radius: 14px; padding: 8px; display: flex; flex-direction: column; gap: 6px; border: 2px solid transparent; transition: transform .1s; }
.theme:hover { transform: translateY(-2px); }
.theme.on { border-color: var(--accent); }
.theme .sw { display: flex; height: 26px; border-radius: 8px; overflow: hidden; box-shadow: inset 0 0 0 1px rgba(0,0,0,.12); }
.theme .sw span { flex: 1; }
.theme .nm { font-size: 13px; line-height: 1.1; display: flex; justify-content: space-between; align-items: center; gap: 4px; }
.theme .nm small { font: 600 9.5px var(--font-m), ui-monospace, monospace; opacity: .75; }
`;

  function themeCSS(th) {
    const fam = (name, fb) => `'${MT.fontFamily(name)}', ${fb}`;
    const [d, b, m] = th.fonts;
    const vars = Object.entries(th.t).map(([k, v]) => `--${k}:${v};`).join('');
    const fonts = `--font-d:${fam(d, 'system-ui, sans-serif')};--font-b:${fam(b, 'system-ui, sans-serif')};--font-m:${fam(m, 'ui-monospace, monospace')};`;
    const scope = `.panel[data-theme="${th.id}"]`;
    const extra = (th.extra || '').replace(/(^|})\s*([^{}@]+)\{/g, (all, brace, sel) =>
      `${brace} ${sel.split(',').map((s) => s.trim() === '.panel::before' ? `${scope}::before` : `${scope} ${s.trim()}`).join(',')}{`);
    return `${scope}{${vars}${fonts}}\n${extra}\n`;
  }

  MT.panelCSS = BASE + THEMES.map(themeCSS).join('\n');
})();
