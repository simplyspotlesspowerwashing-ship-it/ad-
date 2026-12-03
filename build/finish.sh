#!/usr/bin/env bash
# Final finishing: grain, BT.709 H.264, EQ + loudness-normalised score.
set -euo pipefail
cd "$(dirname "$0")"
OUT=../deliverables; mkdir -p "$OUT"
EQ="lowshelf=f=120:g=-3,equalizer=f=3000:t=q:w=1.2:g=2"
VF="noise=c0s=6:c0f=t+u:c1s=3:c1f=t+u:c2s=3:c2f=t+u,format=yuv420p"
common=(-map 0:v -map 1:a -r 24 -c:v libx264 -profile:v high -preset medium -tune grain -b:v 9M -maxrate 11M -bufsize 22M -x264-params nal-hrd=vbr
        -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv
        -c:a aac -b:a 320k -ar 48000 -movflags +faststart -shortest)
ln() { # two-pass linear loudnorm: $1=I $2=TP
  local m; m=$(ffmpeg -hide_banner -i score.wav -af "$EQ,loudnorm=I=$1:TP=$2:LRA=20:print_format=json" -f null - 2>&1 | sed -n '/^{/,/^}/p')
  python3 -c "import json,sys;d=json.loads(sys.argv[1]);print(f\"$EQ,loudnorm=I=$1:TP=$2:LRA=20:measured_I={d['input_i']}:measured_TP={d['input_tp']}:measured_LRA={d['input_lra']}:measured_thresh={d['input_thresh']}:offset={d['target_offset']}:linear=true\")" "$m"
}
# Web / social: -16 LUFS integrated, -1 dBTP
ffmpeg -y -loglevel error -i master_video.mkv -i score.wav -vf "$VF" \
  -af "$(ln -16 -1.0)" "${common[@]}" "$OUT/PurrfectPaws_60s_WEB_1080p.mp4"
# Broadcast: -24 LKFS (ATSC A/85), -2 dBTP
ffmpeg -y -loglevel error -i master_video.mkv -i score.wav -vf "$VF" \
  -af "$(ln -24 -2.0)" "${common[@]}" "$OUT/PurrfectPaws_60s_BROADCAST_1080p.mp4"
echo done
