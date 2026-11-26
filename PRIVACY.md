# Music Tuner – Privacy Policy

Effective date: 26 November 2026

Music Tuner is a Chrome extension that changes how music videos sound on youtube.com and music.youtube.com. It lets you change the key, speed and effects, remove vocals for karaoke, and add drums and sound pads. This policy explains what the extension does with information. The short version: **everything happens on your computer, and nothing is collected or sent anywhere.**

## What the extension processes

- **The sound of the video you are watching.** When you use the panel, the video's audio is routed through your browser's built-in audio engine (the Web Audio API) to apply pitch, speed, karaoke and effects in real time. The audio is processed in your browser and goes straight to your speakers. It is not recorded, saved or sent anywhere.
- **A short in-memory sample for tempo detection.** When you press "Detect BPM", or when drums locked to the song need to re-detect the tempo after the song changes, the extension listens to between 6 and 20 seconds of the song to work out its tempo. The sample stays in your browser's memory only while it is being analysed, and is erased right after. It is never stored, logged or transmitted.

## What the extension stores

The extension saves your preferences on your own device using Chrome's local extension storage (`chrome.storage.local`). It does not use the synced version. The preferences are:

- key, speed and effect settings
- karaoke settings
- drum pattern, volume and a tempo you set by hand
- pad volume
- chosen visual style
- panel position, and whether the panel is open

It does not store anything about the videos you watch: no titles, addresses, history, recordings or detected tempos. Uninstalling the extension deletes this data. You can also reset it at any time with "Reset sound" and "Back to default" in the panel.

## What the extension does not do

- It does not collect, sell, share or transfer any personal or sensitive information.
- It makes no network requests. All its code, fonts and sounds are packaged inside the extension.
- It has no analytics, tracking, advertising, accounts or third-party services.
- It does not read your browsing history, cookies, passwords or the content of other websites.

## Permissions and why they are needed

| Permission | Why |
|---|---|
| Access to youtube.com and music.youtube.com (content scripts) | The extension must run on those pages to show its panel and process the video's sound. It runs nowhere else. |
| `storage` | To remember your preferences on your device. |
| `activeTab` and `scripting` | When you click the toolbar icon in a YouTube tab that was already open before the extension was installed or updated, these let the extension add its panel to that tab. They are used only after your click, only in that tab. |

## Not affiliated with YouTube

Music Tuner is an independent project. It is not made, endorsed or sponsored by YouTube or Google.

## Changes and contact

If this policy changes, the new version will be published at this address with a new effective date. Questions or concerns: open an issue at https://github.com/ZelinZhu-Richard/yt-music-tuner/issues.
