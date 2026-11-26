# Music Tuner

A Chrome extension for YouTube and YouTube Music. You can:

- transpose a song or change its speed, each on its own or together like a turntable
- remove the vocals for karaoke
- add DJ effects, drums that lock to the beat, sound pads, and loops

Everything runs locally in your browser through the Web Audio API. Nothing is uploaded.

## Install (unpacked)

1. Open `chrome://extensions` and turn on **Developer mode** (top right).
2. Click **Load unpacked** and pick the `workspace/extension` folder.
3. Open a YouTube video. Click the Music Tuner toolbar button, or press **Alt+Shift+M**, to show the panel.

If a YouTube tab was already open before you installed the extension, the first toolbar click injects the extension into that tab, so you don't need to reload it.

## Using it

Audio processing starts on your first click in the panel, because browsers only allow audio to start after a user gesture. Double-click any slider to reset it.

| Tab | What it does |
|---|---|
| **Tune** | **Transpose** ±12 semitones, plus ±50 cents of fine tuning. **Speed** from 0.25× to 2.5× without changing the key. **Vinyl mode** makes pitch follow speed, like a record. **Presets:** Nightcore, Slowed + Reverb, Sped Up, Daycore, Chipmunk, Deep Voice, Bass Boosted, Lo-fi, Club, Karaoke. |
| **Karaoke** | **Remove vocals** (vocal level 0–100%) with an adjustable strength and vocal band. **Isolate vocals** gives you only the voice. A **captions/lyrics** button turns on YouTube CC, or opens the Lyrics tab on YouTube Music. |
| **FX** | **DJ filter** (low-pass ◂ ▸ high-pass), 3-band EQ that can cut a band out completely (kill), bass boost, tempo-synced echo, reverb, flanger. |
| **Beats** | Drum machine: 8 patterns plus a 16-step editor. **Detect BPM** listens to about 8 s of the song and locks the drums to its beat grid. **Tap tempo** and **Tap on the "1"** set the tempo and downbeat by hand; nudge and ×2/÷2 fine-tune them. Also: swing, sidechain pump, and an 808 that follows your transpose. |
| **Pads** | Air horn, siren, scratch, rewind (jumps back 8 beats), riser, bass drop, laser, vinyl stop (brakes the real record). **Keyboard pads** maps Z X C V B N M , to the pads. |
| **Loops** | Beat loops of 1–16 beats that snap to the beat grid, an A–B loop, and 4 cue points. |

| **Settings** | Pick one of 15 panel styles: Sticker Sheet (default), Bubblegum Deck, Candy Arcade, Boombox, Rave Flyer, Pocket Pixel, Jukebox, Daydream, Afterhours Candy, Velvet Disco, Acid Tape, Night Drive, Interceptor, Paper Studio, Graphite. "Surprise me" picks one at random. |

The ⏻ button in the panel header bypasses everything, so you hear the original sound again. Settings are saved and come back next time, except that the drums always start stopped.

## How it works

```
<video> → vocal remover → pitch shifter → EQ/filter/flanger/echo/reverb → song gain ─┐
              (AudioWorklet)  (AudioWorklet)                                         ├→ limiter → speakers
                                      drums (synthesized) → drum bus ─────────────────┤
                                      pads  (synthesized) → pad bus ──────────────────┘
```

- **Speed** sets `video.playbackRate` with `preservesPitch`, so the browser time-stretches the audio.
- **Pitch** uses a phase vocoder with identity phase locking (`extension/worklets/mt-processors.js`). The worklet is idle until you change the pitch, so with pitch at 0 the sound is untouched and has no added delay. While it is active it adds about 43 ms of delay.
- **Karaoke** compares left and right in each frequency bin and removes whatever is mixed to the center, but only inside the vocal band (150 Hz – 7 kHz by default), so centered bass and kick survive. It works on most stereo studio mixes. It cannot help mono videos. Backing vocals panned to the sides and the reverb on the vocal will still leak through.
- **Drums** are scheduled on the song's beat grid in *media time*, so they follow pause, seek, loops and speed changes, and they make up for the worklets' delay.

## Development

All working files are in `workspace/`.

```bash
cd workspace
```

```bash
npm test
```

This runs 18 Node tests: pitch accuracy, chord shifting, STFT reconstruction, vocal removal, and BPM detection at 90–174 BPM.

```bash
npm run icons
```

```bash
node dev/fetch-fonts.mjs
```

```bash
npm run media
```

These regenerate the icons, the bundled theme fonts (SIL OFL, from Google Fonts) and the harness test media.

**Chrome Web Store package:** `npm run package` writes `dist/music-tuner-<version>.zip`. The store screenshots and promo tile are rendered from `dev/store/` with `dev/store/capture.sh`, which needs the workspace served on port 8765. Listing text, permission justifications and the privacy answers are in `store/LISTING.md`. The privacy policy is `PRIVACY.md` at the repository root.

**Harness:** `dev/harness.html` runs the content scripts against a local test track, without YouTube. Serve `workspace/` and open `/dev/harness.html`, for example:

```bash
python3 -m http.server 8765 --directory workspace
```

The page exposes `mtMeasure()` for checking the output spectrum.

Files:

- `extension/manifest.json`: MV3 manifest
- `extension/background.js`: toolbar button and shortcut
- `extension/content/*.js`: content scripts, loaded in order and sharing `window.MusicTuner`:
  - `core.js`: state, persistence, video tracking
  - `audio-engine.js`: the audio graph
  - `effects.js`: DJ effects
  - `bpm.js`: tempo and beat grid
  - `drums.js`: drum machine
  - `pads.js`: sound pads
  - `loops.js`: loops and cues
  - `presets.js`: presets and captions
  - `panel.js`: the panel UI
  - `panel-styles.js`: the 15 themes (CSS tokens) and the font loader
  - `main.js`: startup
- `extension/worklets/mt-processors.js`: the DSP (FFT, pitch shifter, vocal remover, capture)
