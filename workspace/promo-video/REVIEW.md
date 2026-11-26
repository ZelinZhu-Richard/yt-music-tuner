# Final review: Music Tuner promo

Three independent reviewers worked from fresh context, one lens each: product / features / storyboard / data, visual / shot cards / aesthetic rules, and audio / sync. They worked from the rendered MP4s and keyframes against `video-shotcraft/references/final-review.md` and `aesthetic-rules.md`. Their raw reports are kept locally in `out/review/final-review-raw.md` (not committed).

## Deliverables

| File | What |
|---|---|
| `out/promo.mp4` | 1920×1080, 30 fps, 1491 f (49.7 s), H.264 + AAC 320k, with BGM |
| `out/promo-nobgm.mp4` | Same timeline with the BGM off (`--props=props-nobgm.json`); keeps the demo audio and SFX |

## Must-fix items found, and what was done

| # | Finding (frames) | Fix | Verified on the final render |
|---|---|---|---|
| 1 | The outro said "free on the chrome web store", but there is no evidence the listing is live (f1380–1490) | The pill now reads **"free chrome extension"**. Switch `OUTRO_DEFAULTS.storePill` back once the listing is live | f1489 |
| 2 | Take-seam transitions drew over the recipe, now-playing and karaoke stickers (f489–497, f686–697, f900–908) | `SeamTrack` now renders directly above the desk and under all overlays | f493 |
| 3 | The 15-styles payoff held only 7–13 f before the cut (f1255–1268) | 5 theme jumps instead of 7; "pick your vibe." lands on beats 3–5, so the line holds about 50 f | f1240–1268 |
| 4 | An empty band showed below the shorter karaoke panel (f936–1046) | The panel sticker follows the real panel height (capture y 998) from the karaoke-tab frame | f1005 |
| 5 | The +6 dB pre-chorus gain carried into the chorus entry (f276–296) | Take A is split at the chorus entry (take f98); the chorus gets the +2.1 dB of the next piece | Steps section −16.6 LUFS |
| 6 | The paper flick, pencil strike and sparkle were inaudible under the BGM; clicks were masked | Gains raised (the render honours volume > 1): flick about +12 dB, pencil about +12 dB, sparkle about +14 dB, clicks ×2.3, quiet keystroke sample ×1.8 | True peak ≤ −1.7 dBTP |
| 7 | Now-playing still said "slowed + reverb" over unprocessed audio after the B1→B2 seam (f692–709) | The slot rolls to "original" on the seam frame | f702 |
| 8 | The BGM started hard on frame 0 | 1.5 f fade-in | — |

Also fixed:
- the 0.5 px resting wobble on the now-playing pill;
- the credit line is now 23 px;
- the offset probe now runs on the no-BGM render with unambiguous cues only.

## Measurements on the delivered render

- **Output audio delay:** 42.7 ms = 1.28 f on every high-confidence probe (r 0.86–0.999). It is compensated on the audio side; see the DESIGN.md production record.
- **Beat sync:** 27 BGM cuts, all ≤ 3 f, mean 0.54 f. The few at 2–3 f match the source music's own kick position at those beats.
- **Loudness by section (LUFS / true peak):**

  | Section | LUFS | True peak |
  |---|---|---|
  | Hook / brand / establish | −17.0 | −2.9 dBTP |
  | Steps | −16.6 | −4.2 dBTP |
  | Presets | −15.9 | −3.1 dBTP |
  | Karaoke | −16.1 | −4.4 dBTP |
  | Montage + styles | −15.9 | −1.7 dBTP |
  | Outro | −18.0 | −2.4 dBTP |

  The outro reads −15.4 LUFS before the song's natural final decay; the decay into the 1.8 s still is intended.
- **Demo audio proof:**
  - Capture pitch check: +2.00 st between the 0 st and +2 st recordings of the same passage.
  - The reviewer confirmed the recipe values match `presets.js` (nightcore heard pitch +3.86 st, slowed −3.44 st, lo-fi −1 st / 0.95×).
- **Workbench parity:** 10/10 sampled frames are pixel-identical between the original film and the workbench import.

## Accepted deviations (recorded, not fixed)

- **Brand open at 4 beats** (user's request). The wordmark's true stillness is about 11–25 f, under the 30 f rule. Fixing it needs a 6-beat shot.
- **Hook pauses and hold** are shorter than the card's (user asked for 3.0–3.5 s; the hook is 3.7 s). Ghost "bad result" pills are readable for about 9 f before the strike.
- **Montage end hold** is about 14 f, and the card's 1.85× whip push is replaced by a ring snap so the toggle stays readable.
- **Styleframes skipped:** the product's own Sticker Sheet tokens served as the strict design spec. Every scene was checked with stills instead.
- **Unverifiable:** Gallery reference clips are not available locally (posters only). Shot-card fidelity was checked against the card files and the exact demo TSX.

## Rights

The song and footage are owned by Netflix / CD PROJEKT RED / Rosa Walton; the end card carries a small credit and "not affiliated with YouTube or Netflix". Public posts may draw Content ID claims. The recording is re-runnable with another video: change `CONFIG.url` and the take windows in `capture/record-demo.mjs`.
