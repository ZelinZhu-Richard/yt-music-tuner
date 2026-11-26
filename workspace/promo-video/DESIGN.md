# Music Tuner promo video (video-shotcraft, autonomous mode)

## Context

You want a promo video for the Music Tuner Chrome extension, made with the video-shotcraft skill. The decisions so far:

- **Mode:** autonomous free creation. This plan sets out the brief, decisions, visual direction, shot mapping and storyboard. Once you approve it, I build through to a reviewed final cut without stopping.
- **Format:** about 49 s, 16:9, 1920×1080 at 30 fps.
- **Pain point it solves (the hook):** people search YouTube for "sped up" or "slowed + reverb" versions of a song and often can't find one, or only find muddy re-uploads. Music Tuner makes that version from the original video, live, in one click.
- **Music:** a bundled BGM, *Cat Walk* (Arulo, Mixkit free licence, 129.99 BPM), for the brand sections, cut on the beat.
- **Core demo:** a real YouTube page plays *"I Really Want to Stay At Your House"* (Rosa Walton, the official Netflix upload `KvMY1uzSC1E`), starting at the chorus build around 00:27.
  - Single-control steps: change the key, then speed it up.
  - Four presets, each with its own visual treatment.
  - Karaoke vocal removal over a continuous vocal phrase.
- **Always show what was done to the music:** a fixed-row "recipe" sticker shows the key, speed, preset and vocals settings, updated in place.
- **Make the button obvious:** for every click, the rest of the panel dims, a ring and label mark the exact button, and a loupe sits over the dimmed panel. The cursor ripple fires on the real click frame.
- **Recording:** an automated, clean Chromium window (Playwright, not your profile) with the unpacked extension. Tab capture records the page video and the extension's processed audio together, and every click is logged. **I will warn you and wait for your OK before the browser launches.**

> **Rights risk (your call; I'm noting it, not blocking):** the song and the anime footage belong to Netflix / CD PROJEKT RED / Rosa Walton. Public use can draw Content ID claims or takedowns, and the YouTube interface shows on screen.
>
> To limit the risk:
> - the recording URL and time windows are config values, so another track can be swapped in by re-running one script;
> - the raw capture and renders stay out of git (the repo is public);
> - the end card carries a small credit and "not affiliated with YouTube or Netflix".

---

## Stage 0: Product brief and decisions

**Product.** Music Tuner (v0.2.2) is a free Chrome extension for YouTube and YouTube Music:

- **Tune:** transpose ±12 semitones, speed from 0.25× to 2.5×, vinyl mode, and 10 presets.
- **Karaoke:** remove or isolate the vocals.
- **FX:** DJ filter, EQ with kill, echo, reverb and flanger.
- **Beats:** drums locked to the song's beat.
- **Pads** and **Loops.**
- **Settings:** 15 panel styles.
- **Privacy:** everything runs locally; nothing is uploaded.

**Audience.** Casual music fans who want sped-up or slowed edits, singers who want their own key, and bedroom DJs.

**Core message.** "Stop searching for the sped-up version. Make it yourself." The viewer *hears* each change and *sees* exactly which button did it and what it did.

| Requirement | Decision |
|---|---|
| Must-show features | Key change and speed (hero); presets Nightcore, Slowed + Reverb, Lo-fi and Bass Boosted; karaoke vocal removal; a montage of Beats, Pads, Loops and FX; the 15 styles |
| Length and format | ≈1475 f ≈ 49 s, 1920×1080, 30 fps, English |
| Audio | *Cat Walk* BGM in the brand sections (beat-synced), ducked out during the demo. The demo audio is the real tab recording. Freesound CC0 SFX for clicks, the montage per-beat hits and the big slams. |
| Deliverables | `promo.mp4` (with BGM) and `promo-nobgm.mp4` (SFX plus the real demo audio, no BGM), from one timeline through the `bgm` inputProp |
| Footage windows (content-safe) | Song time **00:27–01:05 only**: bright neon visuals, chorus at 00:30. Never include 00:00–00:24 (quiet, and the 00:07 covered-body shot), 01:11 (blood) or 01:46. Within that window, **prefer 00:30–00:46** (Lucy's glowing hair, neon overpass) **and 00:53–01:05** (yellow jacket, Sandevistan afterimages, neon train). Avoid the tonally sad 00:47–00:52 (the funeral urn) in any frame used in the edit. Take windows (song time, with 3.5–4 s padding per click included):

| Take | Content | Window |
|---|---|---|
| A | Step-ups | 00:27 → ≤ 00:46 |
| **B1** | Nightcore and Slowed + Reverb | **00:30–00:43** |
| **B2** | Lo-fi and Bass Boosted | **00:53–01:03** |
| **C** | Karaoke | **00:31–00:45**, the clean, bright, continuous lead vocal, avoiding the distorted bridge from 00:59 on |

`record-demo.mjs` computes each take's song-time end from its speeds and padding, and refuses to record a take that would cross 00:46.5 / 00:52 / 01:04. The probe pass extracts one thumbnail per second over each chosen window, and I check them by eye before the takes. |
| Data safety | A fresh Chromium profile: no sign-in, avatar or history. Recommendations are covered by the panel or framed out. |
| Recipe sticker | Fixed rows **key / speed / preset / vocals**, values updated in place with DigitRoll, so the card never changes height. Strike-through and fall-out are used only when something turns off. A small live level bar, driven by the real capture audio through `@remotion/media-utils`, sits in the card and works as a cue for muted viewers. A "sound on" pill shows for the first demo beat. |
| Obvious button | ① The panel dims to 35% with a cut-out around the target button. ② A 4 px accent-blue bracket ring snaps around it (overshoot 1.08). ③ A label tag names it. ④ A 2.2× loupe pops up **over the dimmed part of the panel**, never over the video. ⑤ The cursor ripple fires on the logged click frame. This lasts about 0.8–1.0 s, then releases, so the listening time is clean. |

**Preset values shown in the recipe.** These come from `extension/content/presets.js`. Applying a preset always resets to neutral first, so there is no separate "reset" click.

| Preset | Key | Speed | Effects |
|---|---|---|---|
| Nightcore | follows speed (vinyl) | 1.25× | bass +3, treble +2 |
| Slowed + Reverb | follows speed (vinyl) | 0.82× | reverb 45% |
| Lo-fi | −1 st | 0.95× | low-pass, echo |
| Bass Boosted | 0 | 1× | bass +10, low +3 |

## Stage 1: Visual direction (grown from the product)

The **Sticker Sheet** theme (the default) is the film's skin. Tokens come from `extension/content/panel-styles.js`:

- **Colour:** accent blue `#0F6BDB`, ink `#000`, paper `#f7f7f5` with a 14 px dot grid. Sticker colours are pink `#ffd6e7`, sky `#cfe8ff`, mint `#d9f7c8`, butter `#fff1b8`, peach `#ffe0cc` and lilac `#e5e5ff`, which are the six tab colours.
- **Type:** **Funnel Display** 800, lowercase, from the bundled woff2.
- **Material:** white 5 px sticker rims with soft shadows, 999 px pills, 22–26 px radii.
- **Motion personality:** "playful". About 27 f main moves, `cubic-bezier(.34,1.56,.64,1)` landings with overshoot about 1.08 and squash about 0.18. Stickers slap on with a −1° tilt.
- **Light:** flat and bright. No glows, no dark-cinema look.
- **Reuse:** captions, the recipe sticker, the rings, the loupe, the cursor ripples and the wipes all reuse these tokens. Other theme palettes appear only as content in the 15-styles beat.
- **The sticker desk (applies to shots 2–5).** The YouTube demo is never shown as raw browser chrome. PageCam crops away YouTube's top nav (search bar, bell) and the channel/like chrome below the player. The clean **player plus docked panel** is presented as a floating card: 24 px radius, 5 px white rim, soft shadow. It sits on the `#f7f7f5` dot-grid paper with a 28–36 px margin. The recipe sticker, caption pill and "now playing" pill overlap the card edge like die-cut stickers slapped onto a postcard, so shots 0–8 read as one world.
- **Vibe colour per mode.** On each preset or tab change, the recipe sticker's header pill and the dot-grid desk margin snap (12 f ease) to the matching pastel:

  | Mode | Colour |
  |---|---|
  | Tune and step-ups | sky `#cfe8ff` |
  | Nightcore | pink `#ffd6e7` |
  | Slowed + Reverb | lilac `#e5e5ff` |
  | Lo-fi | butter `#fff1b8` |
  | Bass Boosted | mint `#d9f7c8` |
  | Karaoke | pink `#ffd6e7`, the karaoke tab colour |

- **Layout zones** (to limit eye-jumps):
  - caption: lower-left, over the player;
  - recipe sticker: top-left of the player;
  - panel and loupe: right column;
  - the centre of the player stays clear for the anime subject.

**Styleframes.** Before any Remotion code, I build one HTML page with 3 frames: the hook search pill, a demo frame (page, panel, dimmed cut-out, ring, loupe, recipe and caption), and the theme cycle. I screenshot them with Playwright and check them myself, including a 640 px downscale for legibility.

## Stage 2: Feature-to-shot mapping

| Feature | Shot card (style) | Why |
|---|---|---|
| Pain-point hook | `typewriter-moves` (error-retype) | The pill is pre-filled; only the suffix is typed, backspaced, struck through, then retyped as "make it yourself." |
| Brand open | `icon-field-colorize` (short), then `type-entrance-moves` letter-drop wordmark | Tab icons turn sticker colour, then the wordmark lands. Fits 4 beats. |
| Establish and panel arrival | `element-body-moves` (contact-shadow-lift) on PageCam | The panel sticker lifts in onto the real page. |
| Step-up demo (hero) | `cursor-flyover` (cursor, ripple, push-in) plus `DigitRoll` | Each click is obvious and synced to the logged frame. |
| Button highlight | `scanline-annotate-focus` (bracket snap and label typing), adapted as a ring, plus a custom dim mask and loupe | Uses the tuned bracket-snap overshoot. |
| Recipe sticker | `row-embed` (first appearance of each row) plus in-place `DigitRoll` | Fixed slots; the values roll in place. |
| Captions | `blur-slide` in a sticker pill | One sentence per step. |
| Presets with effects | `pill-slot-cycle` ("now playing: [preset]") plus one custom effect treatment per preset | One look per preset. |
| Karaoke | `before-after-slider-scrub` | The slider sweeps a waveform strip on the click: vocals on, then vocals off. |
| Beats, Pads, Loops, FX | `quad-split-parallel-scenes`, staggered one quadrant per beat | A clear reveal order, then all four pulse together. |
| 15 styles | `beat-step-list-theme-cycle` | Names, palette and panel all swap on the same beat. |
| Outro | `logo-shrink-wordmark-lockup`, re-skinned | The biggest hit, then a hold. |

Each technique is the hero once. Seams use `shot-transitions`; a sticker-colour `bottom-push-stack-wipe` marks the BGM-to-demo and demo-to-BGM hand-offs. Whole-frame impacts are limited to 2–3 (the R4 rule), all on the strongest *Cat Walk* hits. For every card, before implementing it I resolve it in `gallery/api/library.json`, read the full card and its exact demo TSX, and copy `assets/lib/`.

## Stage 3: Storyboard

**Take seams (A→B1, B1→B2 and B2→C).** Each take seeks to a new song time, and take A ends pitched and sped up, so the seams are never hard audio cuts. Each seam gets:
- an explicit **6–8 frame equal-power audio crossfade** between the take tails;
- a snappy UI whoosh SFX pinned to the seam;
- a short sticker-colour wipe or whip-pan on screen, so the jump reads as intentional;
- an audio check that there's no click or DC pop at the join.

The BGM grid is *Cat Walk*: T = 0.46158 s = 13.85 f per beat. BGM sections start from chosen track offsets (the build for the open, full energy for the return). Exact `beatF` anchors come from the hit analysis and grid check (`music-beat-sync.md` §1–3). Demo shots 3–5 follow the **recording's clock**: cuts sit on logged click frames, with clean phrase boundaries trimmed from the 3.5–4 s padding.

| # | Time (≈) | Shot | What's on screen | Audio |
|---|---|---|---|---|
| 0 | 0.0–3.3 s | **Hook** | A white search pill on sticker paper, pre-filled "i really want to stay at your house ". It types "**sped up**". Two tiny greyed-out "bad result" pills pop in beneath it for about 12 f (`240p · muddy re-upload`, `pitch-shifted · deleted`). A marker strike-through slashes them and they peel and drop out of frame. The pill backspaces and types "**slowed + reverb**", and the same quick ghost-result beat repeats. Then it snaps to "**make it yourself.**" in accent blue `#0F6BDB`. The whole pain point reads with the sound off. | BGM quiet intro; sparse key-tap SFX |
| 1 | 3.3–5.15 s (4 beats) | Brand open | A quick tab-icon field turns sticker colour, then the "music tuner" pill wordmark drops. Hold ≥ 30 f. | BGM build; snare on the colour flip |
| 2 | 5.15–7.0 s (4 beats) | Establish | Whip onto the sticker desk: the cropped player card (paused at about 00:27) slaps down onto the dot-grid paper, and the docked panel lifts in and lands inside the card. The recipe sticker appears empty (`original`), with the "sound on" pill. Caption: "the original video. no re-upload needed." | BGM, then a riser; BGM ducks out on the hand-off |
| 3 | 7.0–18.5 s | **Step-up demo** (take A) | **Step 1** (≈1.8 s): "play it as it is." The recipe shows key 0 / speed 1×. **Step 2** (≈0.9 s highlight + 2.5 s listening): "change the key." The transpose `+1` button is clicked **twice within about 150 ms**, treated as **one** highlight window: one ring and loupe, two ripples, and the hold starts 20 f after the second click. The key row rolls 0 → +2. **Step 3** (≈0.9 + 2.5 s): "speed it up." The 1.25× chip is highlighted and clicked, and the speed row rolls. **Step 4**, optional and cut if the edit runs long (≈3 s): "your own sped-up version." +3 st and 1.5×. | Real tab audio only; soft click SFX |
| 4 | 18.5–31.0 s | **Presets** (takes B1 then B2; the scenery changes halfway) | Each preset gets about 3 s (≈0.9 s highlight + 2.1 s clean listening). The pill slot rolls "now playing: nightcore, then slowed + reverb, then lo-fi, then bass boosted". Nightcore and Slowed + Reverb run back to back for contrast. The recipe rows update in place with the values from the preset table. The desk margin and recipe header shift colour with each preset. The treatments are crisp, flat graphics, with no dark vignette and no murky blur:
- **nightcore:** crisp white and `#ffd6e7` manga speed lines around the video border, plus a small spinning vinyl sticker reading "1.25×" in the video's top-right corner;
- **slowed + reverb:** a soft `#e5e5ff` lilac wash plus two crisp, stepped, translucent ghost frames trailing 3 f and 6 f behind the footage (a riso-echo look);
- **lo-fi:** a warm `#fff1b8` / `#ffe0cc` cream grade, subtle halftone paper grain and a small "● lo-fi" sticker stamp;
- **bass boosted:** concentric flat mint and accent-blue sticker rings, driven by low-frequency energy (`@remotion/media-utils`), radiate outward from behind the card onto the dot-grid desk, plus a tight 1.025× element-level pump on the card. |
Real tab audio |
| 5 | 31.0–35.75 s | **Karaoke** (take C) | A 4.75 s budget: **1.2 s** of full vocal, then **0.35 s** for a quick karaoke-tab switch (cursor and ring only, no loupe and no dim). Then **0.7 s** for the hero "remove vocals" click with the full treatment (dim, ring, label, loupe and the before/after slider sweep). The slider pill holds a **dual-ribbon waveform**: a pink vocal strip above a sky-blue music strip, both reacting to the audio. As the slider wipes across, the vocal ribbon flattens into a calm dashed line on the "after" side while the music ribbon keeps bouncing live. It reads clearly with the sound off. The vocals row flips to `off`. Then **≥ 2.5 s** of clear vocal-removed playback. It runs over a continuous vocal phrase in the preferred windows (avoiding the 00:55–00:59 break). Caption: "or sing it yourself." | Real tab audio (the vocal drops out) |
| 6 | 35.75–39.45 s (8 beats) | Montage | The BGM drops back in on a big hit (**slam 1**). A **die-cut sticker collage**, not a hard 2×2 grid. Over beats 1–4, the four live tabs slap onto the dot-grid desk one per beat as white-rimmed sticker cards. They have alternating tilts (−1.5°, +1.2°, +1°, −1.2°) and pastel backings: Beats on mint, Pads on peach, Loops on lilac, FX on butter. Over beats 5–8, one micro-badge pops off each card on its beat: Beats "locked to 130 bpm", Pads an "air horn!" bubble, Loops a "4-beat" pill, FX an animated EQ wave. Caption: "drums, pads, loops, fx." | BGM full energy plus a per-beat SFX hit on beats 1–4, so the no-BGM version stays punchy |
| 7 | 39.45–43.15 s (8 beats) | 15 styles | The theme names step one per beat; the panel and background swap palettes in step. A **swatch fan** of 3–4 sticker cards in the upcoming themes' palettes peeks out behind the active panel. On every beat the front card flips away like a swatch deck, so the fan shows the variety of "15 styles" at a glance while 8 themes cycle. Lands on "15 styles. pick your vibe." | BGM, with element-level pulses |
| 8 | 43.15–49.2 s (≈13 beats) | Outro | The vinyl icon lockup lands on "music tuner" (**slam 2**). The hierarchy, top to bottom: the headline "any song. your version."; a prominent pill, **free on the chrome web store**; a short privacy line, "runs 100% locally in your browser"; then a small, subtle line at the bottom edge with the song credit and "not affiliated with YouTube or Netflix". Hold ≥ 1.5 s. | BGM hit plus a sparkle tail |

---

## Build stages (run autonomously after approval)

All work goes in `workspace/promo-video/`: Remotion 4, 30 fps, 1920×1080. No holdout data is involved.

1. **Scaffold.** Blank TS Remotion project. Copy `assets/lib/` PageCam, DigitRoll, Caption, FlashCut and helpers. Add the Funnel Display font. Add `.gitignore` entries for `public/capture/`, `out/` and `node_modules/`.
2. **Music analysis.** *Cat Walk* goes into `public/audio/bgm/`. Run the full `music-beat-sync.md` analysis and write `analysis/beat_data.json` and `analysis/grid_drift.json`. Write `src/timing.ts` with `SOURCE_BEAT0`, `BEAT_INT`, `beatF()`, and `SHOTS` as the single source of truth.
3. **Styleframes**, as described in Stage 1.
4. **Capture (heads-up and wait for your OK first).** `capture/record-demo.mjs` (Playwright):
   - **Browser setup.** Bundled Chromium, **headed**, in a temporary profile in the scratchpad, with `--load-extension=workspace/extension` and tab-capture auto-accept flags. The viewport is **1280×720 at 1.5× DPR**, which gives native 1920×1080 frames.
   - **Page setup.** Open `watch?v=KvMY1uzSC1E` (the `list=` parameter dropped). Wait out or skip ads (`.ad-showing` must be gone) and decline any consent banner. Set the player volume to **78%** through the player API.
   - **If YouTube shows a bot check or CAPTCHA**, I stop and tell you.
   - **Panel placement.** Open the panel through the extension's toggle message. Preferred: dock it over the recommendations column in the default layout (about 402 px wide, under the 56 px header, about 664 px tall), which leaves the video uncovered. Fallback: theater mode with the panel at the right edge and PageCam framing that keeps the subject clear.
     - **Hide recommendations.** Playwright injects `#related { visibility: hidden !important; }` into the page (not the extension). It uses `visibility`, not `display: none`, so the 2-column geometry and the player position don't reflow. That leaves a clean blank column behind the docked panel.
     - **Panel height.** The probe asserts `panelBbox.bottom <= 720`. If it fails, I use the panel's own compact layout or scroll its body, never a clipped panel.
     - **Below the video.** The about 210 px area holds the YouTube title, channel and like buttons. I judge it on the probe still; if it looks busy, PageCam frames it out slightly.
     - **Player overlays.** I check that YouTube's top title and bottom scrub-bar overlays stay hidden.
   - **Mouse movement.** The mouse teleports straight onto panel controls (no path across the player) and parks off the player when idle.
   - **Probe pass:**
     - **assert the real capture resolution:** read `videoTrack.getSettings()` and ffprobe the test clip, and require `videoW >= 1920`. Chromium is launched with `--force-device-scale-factor=1.5` so the OS window really renders at 1.5×. If the width is still short, fall back to a 1920×1080 viewport at 1× DPR. If it's larger (Retina 2×), downscale to 1920×1080 in the CFR transcode. The actual values are logged in `clicks.json`.
     - check the panel layout and the 00:27–01:05 thumbnails by eye;
     - verify that the capture carries **processed** audio, by pitch-tracking a short clip at 0 st against +2 st and checking for a shift of about +2 st;
     - choose the karaoke vocal phrase from vocal-band energy.
   - **Takes A (steps), B1 and B2 (presets) and C (karaoke).** Each take seeks to its window, settles, then records with `getDisplayMedia({preferCurrentTab, audio})` and MediaRecorder VP9 at high bitrate. The script waits **3.5–4 s after each click** as trim padding.
   - **Click log.** `public/capture/clicks.json` holds `{viewportW, viewportH, dpr, videoW, videoH}` plus, per click, `{take, t, x, y, bbox, selector, label, stateAfter}`. `stateAfter` holds the key, speed, preset and vocals values read from the panel DOM.
   - **Still screenshots.** Beats, Pads, Loops and FX tabs come from the live session. The 15 theme screenshots come from local `dev/store/stage.html` / harness (`127.0.0.1:8765`).
   - **Post-process.** `ffmpeg -vsync cfr -r 30` gives a CFR H.264 mp4 for each take, plus a separate PCM WAV. I verify alignment by pixel-diffing each click's bbox against its logged `t` (within 1 f), and check for dropped frames.
5. **Shot implementation.** For each shot: library.json, full card, exact demo TSX, adapt, then `npx remotion still` at 2 QA frames per shot into `out/qa/`. Captions, the SFX table, the highlights and the recipe states are all derived from `SHOTS` and `clicks.json`. Write `src/workbench.ts` (workbench.md §2–3). Each shot gets its own commit.
6. **Sound.** Freesound CC0 sounds through `sfx-source.py` (clicks, whooshes, riser, per-beat montage hits, impact, sparkle), with a manifest and credits file. The BGM ducks with a volume curve. Everything is **loudness-matched** across the BGM, normal playback, Bass Boosted and karaoke, by measuring per-segment LUFS and adjusting take gain, with no clipping. Measure the output audio offset (sound-design §4.6).
7. **Review and delivery.**
   - Render both versions.
   - Run the post-render beat check: every BGM cut within 3 f.
   - Run an **independent clean-context review subagent** against `final-review.md` and `aesthetic-rules.md`, with frame-numbered evidence. Fix what it finds and re-render.
   - `workbench npm run parity`, then open the workbench on localhost:5198.
   - Hand over: the two MP4s, the report and the credits.
   - Commit code and analysis to this branch and push (pre-approved). Capture media and renders stay uncommitted.

Ultracode: card study runs as one Workflow (one agent per card: read the card and demo TSX, return adaptation notes and the parameters that must not be downgraded). Implementation stays in this session, because every shot shares `SHOTS` and `Main.tsx`. The final review is a separate clean-context agent.

## Critical files

- New: `workspace/promo-video/` (`src/timing.ts`, `src/Main.tsx`, `src/scenes/*.tsx`, `src/overlays/{Recipe,ButtonFocus,Cursor}.tsx`, `src/workbench.ts`, `capture/record-demo.mjs`, `analysis/*.json`, `public/audio/sfx/audio-manifest.json`, `FREESOUND-CREDITS.md`).
- Read only: `workspace/extension/**` (the presets and tokens come from `presets.js` and `panel-styles.js`), `workspace/dev/store/stage.html`, `workspace/dev/harness.html`.
- Skill sources: `~/.claude/skills/video-shotcraft/{references,demos,assets/lib,assets/scripts}`.

## Verification

- **Per shot:** `remotion still` frames checked by eye.
- **Whole film:** render, then an ffmpeg contact sheet.
- **Beat sync:** extract the rendered audio, refit the grid, and check every BGM cut is within 3 f.
- **Click sync:** every ripple is within 1 f of its CFR-aligned click.
- **Highlights and recipe:** for each click, one still at the click frame (ring, label and loupe on the correct button, loupe over the panel) and one 20 f later (recipe row equals `stateAfter`). The recipe card height must stay constant across the presets.
- **Audio proof:** pitch tracking shows +2 st after the key click; tempo rises after the speed click; vocal-band energy drops after "remove vocals". No clipping, and segment loudness within ±1.5 LU.
- **Content safety:** every demo frame maps to song time 00:27–01:05 and avoids 00:47–00:52.
- **Capture resolution:** the take files are at least 1920 px wide (ffprobe), as logged in `clicks.json`.
- **Sticker desk:** no YouTube nav, search bar or like/subscribe chrome appears in any frame of shots 2–5.
- **Take seams:** the A→B1, B1→B2 and B2→C joins have a 6–8 f crossfade, with no click or pop (waveform check at the seam frames).
- **Small-screen legibility:** downscale the shot 0, shot 3 (loupe, recipe and caption) and shot 8 stills to 640 px wide. Every label, DigitRoll number and caption must stay readable.
- **Independent review report:** everything passes, or the fixes are listed.

---

## Music structure (analysis/beat_data.json, analysis/grid_drift.json)

*Cat Walk*: 129.997 BPM, T = 0.461549 s = 13.846 f, SOURCE_BEAT0 = 0.037228 s (re-anchored to the folded sub-band kick attack). Winner grid is 1x (one kick attack per period; 2x lines land on off-beat hats/bass).

| Source beats | Section | Notes |
|---|---|---|
| 0–32 | quiet intro | rms ≈ 0.035 |
| 32–64 | build | rms ≈ 0.10 |
| 64–128 | full | drop kick b64 (0.77); 4-beat dip b96–99 |
| 128–192 | breakdown | rms ≈ 0.10 |
| 192–224 | full | drop kick b192 (0.91) → **slam 1** |
| 224–232 | dip | |
| 232–240 | full | |
| 240 | final hit | kick 0.88 → **slam 2**; decays to silence by b250 |

BGM edit used by the film:
- Segment 1 (shots 0–2): source beats 48 → 64, film beat 0 = source beat 48 (hook 8 beats, brand 4, establish 4). The BGM ducks out with a riser before b64 (the drop is not used here).
- Segment 2 (shots 6–7): source beats 192 → 208. Film slam 1 = source b192 at shot 6 start.
- Segment 3 (shot 8): source beats 232 → 248, an 8-frame crossfade splice at the shot 7→8 seam. Slam 2 = source b240 (outro beat 8); the natural decay to b248 is the hold.

---

## Production record (autonomous mode: decisions taken while building)

### Final frame map (30 fps, 1491 f = 49.7 s; src/timing.ts is the source of truth)

| Shot | Frames | Length | Notes |
|---|---|---|---|
| S0 hook | 0–110 | 111 f / 3.7 s | 8 beats (BGM source b48–56) |
| S1 brand open | 111–165 | 55 f | 4 beats |
| S2 establish | 166–221 | 56 f | 4 beats; BGM ducks out over the last beat, riser into the demo |
| S3 step-ups | 222–488 | 267 f | take A (song 0:27.x–0:36), real audio |
| S4 presets | 489–899 | 411 f | takes B1 (0:30–0:37) + B2 (0:53–0:59), seam whip at 692 |
| S5 karaoke | 900–1046 | 147 f | take C (0:31–0:36) |
| S6 montage | 1047–1157 | 111 f | slam 1 at 1047 (BGM source b192 drop) |
| S7 15 styles | 1158–1268 | 111 f | 8 beats |
| S8 outro | 1269–1490 | 222 f | slam 2 at 1380 (source b240 final hit); still ≥ 1.8 s |

### Deviations from the storyboard above, and why

- **Styleframes skipped.** The product already has a strict design system (Sticker Sheet tokens in panel-styles.js), which the pipeline allows as a reason to skip. Every scene was checked with Remotion stills (and 640 px downscales) instead.
- **Hook 3.7 s** (user asked 3.0–3.5 s). This is the nearest beat length that still reads. The card's pauses and final hold are compressed. The last line snaps in as a big centred punchline instead of being retyped.
- **Brand open kept at 4 beats** (user's request), although the card's fallback asks for 6. As a result, R1 stillness is about 20 f instead of a full second. The wordmark is legible for about 37 f.
- **Step 4 dropped** (+3 st at 1.5×). The plan marked it optional "if the edit runs long".
- **Double click (+1 ×2).** The capture shows one visible change, so the ripple pair ends on that frame (4 f apart).
- **Recipe key row for vinyl presets** shows the heard pitch (the panel's own "heard" readout, e.g. +3.9 st for nightcore), with a "vinyl" note.
- **Montage.** The beats badge says "drums lock to the song", not a BPM, because the real panel shows the default 120 bpm. The card's 1→1.85 whip push is replaced by a ring snap so the toggle stays readable. The end hold is about 14 f because the badges land on beats 4–7 as storyboarded.
- **Captions and now-playing text at 56 px** (aesthetic rule Q11) instead of the 44–52 px first drafted.
- **Outro.** The ring → lockup → headline sequence removes an overlap. The mark lands on outro beat 5 (soft slap SFX); slam 2 is the completed lockup.

### Audio record

- **Loudness.** Demo take pieces (split at click frames) are measured with EBU R128 and gained toward −16 LUFS (±6 dB clamp; src/mix.json). Gain ramps finish on the click frame. Take seams use equal-power 8 f crossfades.
- **BGM.** One gain sets the full-energy seg2 to −16 LUFS. Trims: seg1 +3.5 dB (quiet build), seg3 +0.3 dB.
- **Output offset (sound-design §4.6).** Pipeline: Remotion 4.0.484, AAC, 48 kHz, mp4, measured 2026-11-26.
  - Probes: unambiguous keystroke SFX in the no-BGM render read +1.28 f. The BGM kick grid shows a constant +1.26–1.29 f render-introduced lag against the source (other values are detector confusion on frames where an SFX with low-end energy lands).
  - Compensation is on the audio side: OUTPUT_AUDIO_OFFSET_F = 1.28. BGM is placed 3 f early with a 1.72 f file pre-roll. Demo audio is placed 1 f early. The SFX formula subtracts the constant.
  - SOURCE_BEAT0 is untouched.
- **SFX.** 13 Freesound CC0 previews, with manifest and credits in public/audio/sfx/. Cues are derived from SHOTS / beats / click frames and pinned on the source energy peak (src/audio/sfx.ts).

### Data and rights

- **Capture data.** Fresh Chrome for Testing profile: no sign-in, avatar or history. YouTube recommendations are hidden. The only page data on screen is the public video page, cropped to the player.
- **Footage windows.** 0:27–1:05 only, avoiding 0:47–0:52; the frame-by-frame thumbnail check is in public/capture/thumbs/.
- **Rights.** The song and footage belong to Netflix / CD PROJEKT RED / Rosa Walton. The user chose this video. The end card credits it and says the extension is not affiliated with YouTube or Netflix.
