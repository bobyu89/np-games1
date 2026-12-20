#!/bin/bash
set -eu
out=${OUTPUT:-/workspace}
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
pdftoppm -r 96 "$out/atlas.pdf" "$tmp/key"
cd "$tmp"
for n in {1..12}; do
 a=$(printf 'key-%02d.ppm' $((2*n-1)))
 b=$(printf 'key-%02d.ppm' $((2*n)))
 ffmpeg -v error -filter_complex_threads 2 -framerate 60 -loop 1 -i "$a" -framerate 60 -loop 1 -i "$b" -filter_complex "[0:v]format=yuv444p[a];[1:v]format=yuv444p[b];[a][b]xfade=transition=fadeslow:duration=1.3:offset=1.5,fade=t=in:d=0.35,fade=t=out:st=4.6:d=0.4,crop=1168:740:0:0,format=yuv420p" -threads 3 -t 5 -preset veryfast -crf 16 "$n.mp4"
 echo "file '$n.mp4'" >> list
done
ffmpeg -v error -y -f concat -safe 0 -i list -c copy -movflags +faststart "$out/atlas60.mp4"
