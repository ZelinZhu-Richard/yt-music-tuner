/* Music Tuner – panel styles (injected into the panel's shadow root). */
(() => {
  'use strict';
  const MT = window.MusicTuner;
  if (!MT || MT.modules.panelStyles) return;
  MT.modules.panelStyles = true;

  MT.panelCSS = `
:host { all: initial; }
* { box-sizing: border-box; }
.panel {
  --pink: #ff3ea5; --violet: #a54bff; --cyan: #2de2e6;
  --bg: #111218; --card: #16171e; --line: #242631; --line2: #2e3040;
  --text: #ecedf4; --dim: #9497aa; --mute: #6c6f82;
  position: relative; width: 356px; max-height: calc(100vh - 24px);
  display: flex; flex-direction: column;
  color: var(--text); font: 12px/1.35 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  background: linear-gradient(180deg, #181921 0%, #0f1015 100%);
  border: 1px solid var(--line2); border-radius: 14px;
  box-shadow: 0 20px 60px rgba(0,0,0,.6), inset 0 1px 0 rgba(255,255,255,.04);
  overflow: hidden; user-select: none; -webkit-user-select: none;
}
.head {
  display: flex; align-items: center; gap: 8px; padding: 9px 8px 9px 12px; cursor: grab;
  background: linear-gradient(90deg, rgba(255,62,165,.13), rgba(165,75,255,.07) 50%, rgba(45,226,230,.07));
  border-bottom: 1px solid var(--line);
}
.head:active { cursor: grabbing; }
.logo { width: 20px; height: 20px; flex: none; }
.title { font-weight: 750; font-size: 13px; letter-spacing: .01em; }
.title small { font-weight: 600; color: var(--dim); margin-left: 4px; font-size: 10.5px; }
.spacer { flex: 1; }
.meter { width: 54px; height: 6px; border-radius: 3px; background: #08090c; display: block; }
.iconbtn { all: unset; width: 26px; height: 26px; display: grid; place-items: center; border-radius: 7px; color: var(--dim); cursor: pointer; }
.iconbtn:hover { background: #262836; color: #fff; }
.iconbtn svg { width: 15px; height: 15px; }
.power.on { color: var(--cyan); }
.tabs { display: flex; padding: 4px 6px 0; gap: 0; border-bottom: 1px solid var(--line); background: #13141a; }
.tab { all: unset; flex: 1; text-align: center; padding: 8px 0 7px; font-size: 11.5px; font-weight: 650; color: var(--mute); cursor: pointer; border-bottom: 2px solid transparent; }
.tab:hover { color: #d6d8e4; }
.tab.active { color: #fff; border-color: var(--pink); }
.body { overflow-y: auto; padding: 10px; display: flex; flex-direction: column; gap: 10px; min-height: 0; }
.body::-webkit-scrollbar { width: 8px; }
.body::-webkit-scrollbar-thumb { background: #2a2c38; border-radius: 4px; }
.page { display: none; flex-direction: column; gap: 10px; }
.page.active { display: flex; }
.section { background: var(--card); border: 1px solid var(--line); border-radius: 10px; padding: 10px; display: flex; flex-direction: column; gap: 8px; }
.section > h3 { margin: 0; font-size: 10px; letter-spacing: .1em; text-transform: uppercase; color: var(--mute); font-weight: 750; display: flex; justify-content: space-between; align-items: center; gap: 8px; }
.row { display: grid; grid-template-columns: 70px 1fr 50px; align-items: center; gap: 8px; }
.row > label { color: #b7bacb; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.val { font: 600 11px ui-monospace, SFMono-Regular, Menlo, monospace; text-align: right; color: var(--text); }
input[type=range] { -webkit-appearance: none; appearance: none; width: 100%; height: 18px; background: transparent; margin: 0; cursor: pointer; }
input[type=range]:focus { outline: none; }
input[type=range]::-webkit-slider-runnable-track {
  height: 4px; border-radius: 2px;
  background: linear-gradient(90deg, transparent var(--a, 0%), var(--fill, var(--pink)) var(--a, 0%), var(--fill, var(--pink)) var(--b, 50%), #2b2d3a var(--b, 50%));
  background-color: #2b2d3a;
}
input[type=range]::-webkit-slider-thumb { -webkit-appearance: none; width: 14px; height: 14px; border-radius: 50%; background: #fff; margin-top: -5px; box-shadow: 0 0 0 3px rgba(255,62,165,.22), 0 1px 3px rgba(0,0,0,.5); }
input[type=range]:active::-webkit-slider-thumb { box-shadow: 0 0 0 5px rgba(255,62,165,.3); }
.btn { all: unset; box-sizing: border-box; padding: 6px 9px; border-radius: 8px; background: #20222c; color: var(--text); font-weight: 650; font-size: 11.5px; cursor: pointer; text-align: center; border: 1px solid #2c2e3b; white-space: nowrap; }
.btn:hover { background: #292b38; border-color: #383a4a; }
.btn:active { transform: translateY(1px); }
.btn.on { background: linear-gradient(135deg, var(--pink), var(--violet)); border-color: transparent; color: #fff; }
.btn.cyan.on { background: linear-gradient(135deg, var(--cyan), #3b8bff); color: #041218; }
.btn.big { padding: 10px 12px; font-size: 13px; }
.btn.wide { flex: 1; }
.btn[disabled] { opacity: .45; pointer-events: none; }
.chips { display: flex; flex-wrap: wrap; gap: 5px; }
.chips .btn { padding: 5px 8px; font-size: 11px; }
.grid3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }
.grid4 { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; }
.flex { display: flex; gap: 6px; align-items: center; }
.readout { display: flex; align-items: baseline; gap: 6px; }
.readout .num { font: 750 30px/1 ui-monospace, SFMono-Regular, Menlo, monospace; letter-spacing: -.02em; }
.readout .unit { color: var(--dim); font-weight: 600; }
.readout .sub { color: var(--mute); font-size: 11px; margin-left: auto; text-align: right; }
.switch { display: flex; align-items: center; justify-content: space-between; gap: 10px; color: #c6c8d6; }
.switch .text small { display: block; color: var(--mute); font-size: 10.5px; }
.toggle { all: unset; width: 34px; height: 20px; border-radius: 10px; background: #2b2d3a; position: relative; cursor: pointer; flex: none; transition: background .15s; }
.toggle::after { content: ''; position: absolute; top: 3px; left: 3px; width: 14px; height: 14px; border-radius: 50%; background: #8f92a6; transition: left .15s, background .15s; }
.toggle.on { background: var(--pink); }
.toggle.on::after { left: 17px; background: #fff; }
.steps { display: grid; grid-template-columns: 50px repeat(16, 1fr); gap: 3px; align-items: center; }
.steps .lbl { color: var(--dim); font-size: 10.5px; white-space: nowrap; overflow: hidden; }
.cell { all: unset; height: 15px; border-radius: 3px; background: #22242e; cursor: pointer; }
.cell.q { background: #2b2d3b; }
.cell.x { background: var(--pink); }
.cell.o { background: rgba(255,62,165,.42); }
.cell.now { box-shadow: 0 0 0 1px var(--cyan), 0 0 8px rgba(45,226,230,.5); }
.pads { display: grid; grid-template-columns: repeat(4, 1fr); gap: 7px; }
.pad { all: unset; box-sizing: border-box; aspect-ratio: 1; border-radius: 11px; cursor: pointer; padding: 7px; display: flex; flex-direction: column; justify-content: space-between;
  background: radial-gradient(circle at 30% 20%, hsl(var(--h) 45% 26%), hsl(var(--h) 35% 12%)); border: 1px solid hsl(var(--h) 40% 28%); transition: transform .05s; }
.pad:hover { border-color: hsl(var(--h) 70% 55%); }
.pad .n { font-weight: 700; font-size: 11px; line-height: 1.15; }
.pad .k { align-self: flex-end; font: 650 9.5px ui-monospace, Menlo, monospace; color: hsl(var(--h) 30% 70%); border: 1px solid hsl(var(--h) 30% 35%); border-radius: 4px; padding: 0 4px; }
.pad.hit { background: radial-gradient(circle, hsl(var(--h) 95% 62%), hsl(var(--h) 80% 30%)); box-shadow: 0 0 20px hsl(var(--h) 95% 60% / .65); transform: scale(.97); }
.foot { display: flex; align-items: center; gap: 8px; padding: 7px 10px 8px 12px; border-top: 1px solid var(--line); color: var(--mute); font-size: 11px; background: #121319; }
.status { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.status.err { color: #ff7a7a; white-space: normal; }
.status.ok::before { content: ''; display: inline-block; width: 6px; height: 6px; border-radius: 50%; background: var(--cyan); margin-right: 6px; vertical-align: 1px; box-shadow: 0 0 6px var(--cyan); }
.hint { color: var(--mute); font-size: 11px; line-height: 1.4; }
.hint b { color: var(--dim); }
.collapsed .tabs, .collapsed .body, .collapsed .foot { display: none; }
.collapsed { width: 260px; }
select { all: unset; background: #20222c; border: 1px solid #2c2e3b; border-radius: 7px; padding: 4px 8px; font-size: 11.5px; color: var(--text); cursor: pointer; }
.cue { position: relative; }
.cue .x { position: absolute; top: -6px; right: -6px; width: 15px; height: 15px; border-radius: 50%; background: #3a3c4b; color: #fff; font-size: 10px; line-height: 15px; text-align: center; display: none; cursor: pointer; }
.cue.set .x { display: block; }
.cue.set { border-color: var(--cyan); color: var(--cyan); }
.spin { display: inline-block; width: 10px; height: 10px; border: 2px solid currentColor; border-right-color: transparent; border-radius: 50%; animation: spin .7s linear infinite; vertical-align: -1px; margin-right: 5px; }
@keyframes spin { to { transform: rotate(360deg); } }
`;
})();
