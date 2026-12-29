#!/usr/bin/env bash
# Assemble image muette + voix (-16 LUFS) + bruitages (10 dB dessous). Usage : bash mixer.sh takes/<projet> muet.mp4 sortie.mp4
set -euo pipefail; cd "$(dirname "$0")/.."; P="$1"; D=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$P/out/$2")
m=$(ffmpeg -hide_banner -i "$P/audio/voix.wav" -af loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p')
v(){ python3 -c "import json,sys;print(json.loads(sys.argv[1])['$1'])" "$m"; }
ffmpeg -v error -y -i "$P/out/$2" -i "$P/audio/voix.wav" -i "$P/audio/sfx.wav" -filter_complex "[1:a]loudnorm=I=-16:TP=-1.5:LRA=11:measured_I=$(v input_i):measured_TP=$(v input_tp):measured_LRA=$(v input_lra):measured_thresh=$(v input_thresh):linear=true,aresample=48000,aformat=channel_layouts=stereo,apad[a];[2:a]aresample=48000[b];[a][b]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.85:level=false,atrim=0:$D[o]" -map 0:v -map '[o]' -c:v libx264 -crf 17 -preset medium -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 192k -movflags +faststart -t "$D" "$P/out/$3"
