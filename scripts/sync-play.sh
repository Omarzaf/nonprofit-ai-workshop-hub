#!/bin/sh
# Rebuild the game and publish the fresh release entry and its assets to play/.
# Relative asset paths (--public-url ./) let play/ work from any static host.
set -eu
root="$(cd "$(dirname "$0")/.." && pwd)"
cd "$root/fernway-game"
# Some rustup installations expose rustup itself without cargo and rustc shims.
if ! command -v cargo >/dev/null 2>&1 && command -v rustup >/dev/null 2>&1; then
    PATH="$(dirname "$(rustup which cargo)"):$PATH"
    export PATH
fi
trunk build --release --public-url ./
mkdir -p "$root/play"
# Copy dependencies before switching the entry point. Preserve earlier hashed
# assets for clients whose previous entry page is still loading.
rsync -ac --exclude='/.*' --exclude='/index.html' dist/ "$root/play/"
rsync -ac dist/index.html "$root/play/"
