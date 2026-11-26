#!/bin/sh
# Renders the Chrome Web Store images with headless Chrome.
# Needs the workspace served on http://localhost:8765 (the "harness" launch
# config, or: python3 -m http.server 8765 --directory workspace).
# Output: workspace/store/screenshots/*.png and workspace/store/promo-small-440x280.png
set -e
cd "$(dirname "$0")/../.."
CHROME="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
PROFILE="$(mktemp -d)"
trap 'rm -rf "$PROFILE"' EXIT
mkdir -p store/screenshots
shoot() { # url width height out
  "$CHROME" --headless=new --disable-gpu --hide-scrollbars --mute-audio --no-first-run \
    --user-data-dir="$PROFILE" --force-device-scale-factor=1 --window-size="$2,$3" \
    --virtual-time-budget=6000 --screenshot="$4" "$1" >/dev/null 2>&1
  echo "wrote $4"
}
i=1
for name in tune karaoke beats pads styles; do
  shoot "http://localhost:8765/dev/store/stage.html?shot=$i" 1280 800 "store/screenshots/$i-$name.png"
  i=$((i + 1))
done
shoot "http://localhost:8765/dev/store/promo.html" 440 280 "store/promo-small-440x280.png"
