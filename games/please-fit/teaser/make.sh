#!/bin/bash
# Renders the "Coming soon" video from the real game: bash teaser/make.sh [red|candy|off]
# Needs node with playwright, python3 with numpy, and ffmpeg. About five minutes on four cores.
set -e; cd "$(dirname "$0")"; blood=${1:-red}; n=785; t=$(mktemp -d); trap 'rm -rf "$t"' EXIT
for k in 0 1 2 3; do node render.js ad frames $((n*k/4)) $((n*(k+1)/4)) "$t/f" "$blood" & done; wait
node audio.js ad "$t/game.f32" 26.2; python3 score.py "$t/game.f32" "$t/mix.f32"
ffmpeg -y -v error -framerate 30 -i "$t/f/%05d.jpg" -f f32le -ar 48000 -ac 2 -i "$t/mix.f32" -af "acompressor=threshold=-20dB:ratio=3:attack=4:release=160:makeup=4,loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000" -c:v libx264 -preset slow -crf 17 -pix_fmt yuv420p -vf "scale=1080:1920:out_color_matrix=bt709:in_range=pc:out_range=tv" -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 192k -movflags +faststart -shortest ../please-fit-coming-soon.mp4
