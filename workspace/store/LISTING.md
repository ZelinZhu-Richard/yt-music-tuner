# Chrome Web Store submission – Music Tuner 0.2.2

Everything to paste into the [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole), tab by tab.

## Files

| What | File |
|---|---|
| Upload package | `workspace/dist/music-tuner-0.2.2.zip` (build it again with `cd workspace && npm run package`) |
| Store icon (128×128) | `workspace/extension/icons/icon128.png` |
| Screenshots (1280×800) | `workspace/store/screenshots/1-tune.png` … `5-styles.png` |
| Small promo tile (440×280) | `workspace/store/promo-small-440x280.png` |
| Privacy policy URL | https://github.com/ZelinZhu-Richard/yt-music-tuner/blob/main/PRIVACY.md |

## Store listing tab

**Name** (comes from the manifest): Music Tuner – Pitch, Speed, Karaoke & DJ

**Summary** (comes from the manifest, 127 of 132 characters):
Transpose, change pitch and speed, remove vocals for karaoke, and add DJ effects, drums and sound pads to YouTube music videos.

**Category:** Entertainment
**Language:** English

**Description:**

```
Turn any music video into your own mix. Music Tuner adds a small, colourful panel to YouTube and YouTube Music that changes how the song sounds, right as it plays.

TUNE
• Change the key up or down 12 semitones, with fine tuning in cents
• Change the speed from 0.25× to 2.5× without changing the key
• Vinyl mode: pitch follows speed, like a record
• One-click presets: Nightcore, Slowed + Reverb, Sped Up, Daycore, Lo-fi, Chipmunk, Deep Voice, Bass Boosted, Club

KARAOKE
• Remove the lead vocal and keep the band, or hear only the voice
• Move the key to your own singing range
• Turn on captions for the lyrics with one click

DJ EFFECTS
• Low-pass / high-pass filter sweep, 3-band EQ with kill, bass boost
• Echo timed to the beat, reverb, flanger

BEATS, PADS AND LOOPS
• A drum machine that finds the song's tempo and locks to its beat: house, techno, boom bap, trap, breakbeat, reggaeton, lo-fi, disco, or your own 16-step pattern
• Sidechain pump, swing, and an 808 that follows your key
• Sound pads: air horn, siren, scratch, rewind, riser, bass drop, laser, vinyl stop (keyboard keys optional)
• Beat loops of 1 to 16 beats, A–B loop and 4 cue points

15 STYLES
Pick the look you like in Settings: Sticker Sheet, Bubblegum Deck, Candy Arcade, Boombox, Rave Flyer, Pocket Pixel, Jukebox, Daydream, Afterhours Candy, Velvet Disco and more.

PRIVATE BY DESIGN
All sound processing happens inside your browser. Nothing is recorded, uploaded or tracked: no accounts, no analytics, no network requests. Your settings are saved only on your own computer.

HOW TO USE
Open a video on YouTube or YouTube Music and click the Music Tuner icon (or press Alt+Shift+M). The sound starts changing on your first click in the panel.

Music Tuner is an independent project and is not affiliated with, endorsed or sponsored by YouTube or Google.
```

## Privacy practices tab

**Single purpose description:**

```
Music Tuner changes the sound of music videos on YouTube and YouTube Music while they play: key, speed, karaoke vocal removal, DJ effects, and drums, sound pads and loops played along with the song.
```

**Permission justifications:**

- **storage**
  ```
  Saves the user's preferences (key, speed, effects, karaoke settings, drum pattern, chosen style, panel position) on their own device so they are kept between visits. Nothing else is stored.
  ```
- **activeTab**
  ```
  When the user clicks the toolbar icon (or presses its shortcut) in a YouTube tab that was opened before the extension was installed or updated, activeTab gives temporary access to that one tab so the panel can be added to it. Used only after that click.
  ```
- **scripting**
  ```
  Used together with activeTab, only after the user clicks the toolbar icon, to add the extension's own packaged scripts to a YouTube tab that was already open before the extension was installed or updated. It never injects code anywhere else and never runs remote code.
  ```
- **Host permission (the content scripts on www.youtube.com and music.youtube.com)**
  ```
  The extension shows its panel on YouTube and YouTube Music pages and processes the sound of the video playing there with the Web Audio API. It runs only on these two sites.
  ```

**Remote code:** "No, I am not using remote code." All code, fonts and the audio processor are inside the package.

**Data usage:** under "What user data do you plan to collect from users now or in the future?" tick nothing. The extension processes the playing video's sound locally and never sends or stores it (see the privacy policy). Then tick all three certifications:
- I do not sell or transfer user data to third parties, outside of the approved use cases
- I do not use or transfer user data for purposes that are unrelated to my item's single purpose
- I do not use or transfer user data to determine creditworthiness or for lending purposes

> The store's data categories include "Website content (text, images, sounds…)". Music Tuner reads the video's sound, but only in the browser and only for the feature you're using. It never collects or transmits it, which is why nothing is ticked above. If a reviewer asks, the privacy policy's "What the extension processes" section explains this.

**Privacy policy URL:** https://github.com/ZelinZhu-Richard/yt-music-tuner/blob/main/PRIVACY.md (the repository is public, so the link works for reviewers).

## Distribution tab

- **Visibility:**
  - **Public:** anyone can find and install it.
  - **Unlisted:** only people with the link can install it.

  Unlisted is a good first step if you want friends to try it before it's searchable.
- **Regions:** all regions.
- **Pricing:** free.

## Before you submit

1. Register as a Chrome Web Store developer (one-time US$5 fee) and verify your email.
2. **Items → New item:** upload `music-tuner-0.2.2.zip`.
3. Fill in the Store listing, Privacy practices and Distribution tabs from this page. Upload the screenshots and the small promo tile.
4. **Submit for review.** First reviews usually take a few days. Extensions that run on popular sites can take longer.
5. **Later updates:** raise `version` in `extension/manifest.json`, run `npm run package`, and upload the new zip to the same item.

## Notes for the reviewer (optional "notes" field)

```
To test: open any music video on youtube.com and click the Music Tuner toolbar icon. Click any control in the panel to start audio processing (browsers require a click before audio can be changed). Settings → choose a style. No account or setup is needed. The extension makes no network requests.
```
