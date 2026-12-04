#!/usr/bin/env bash
# Renders the PWA icons in public/icons from the two SVG sources. The PNGs
# are committed, so this only needs to run after changing an SVG.
# Requires ImageMagick 7 (magick) with SVG support.
set -euo pipefail
cd "$(dirname "$0")/.."

out=public/icons
mkdir -p "$out"
render() { magick -background none -density 600 "$1" -resize "$2x$2" -strip "PNG32:$out/$3"; }

# "any" purpose: the rounded die badge, transparent corners.
render public/favicon.svg 192 icon-192.png
render public/favicon.svg 512 icon-512.png
# "maskable" and Apple: full-bleed background, no transparency (iOS would
# fill transparent pixels with black).
render scripts/icons.svg 512 icon-maskable-512.png
render scripts/icons.svg 180 apple-touch-icon.png

ls -l "$out"
