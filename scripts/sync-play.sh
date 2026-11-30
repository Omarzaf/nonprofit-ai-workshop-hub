#!/bin/sh
# Rebuild the game and replace play/ with the fresh release build.
# Relative asset paths (--public-url ./) let play/ work from any static host.
set -eu
root="$(cd "$(dirname "$0")/.." && pwd)"
cd "$root/fernway-game"
trunk build --release --public-url ./
rm -rf "$root/play"
cp -R dist "$root/play"
rm -f "$root/play/.trunk-lock"
ls -l "$root/play"
