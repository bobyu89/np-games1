set -eu
node preview-desktop.mjs 252 0 &
sea=$!
node preview-desktop.mjs 504 252 &
pier=$!
node preview-desktop.mjs 756 504 &
room=$!
wait "$sea"
wait "$pier"
wait "$room"
ffmpeg -loglevel error -framerate 60 -i /tmp/desktop60/%03d.jpg -frames:v 756 -pix_fmt yuv420p -c:v libx264 -preset fast -crf 17 -movflags faststart /workspace/desktop60.mp4
