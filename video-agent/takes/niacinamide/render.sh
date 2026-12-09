#!/usr/bin/env bash
# Coupe le début (démarre sur « Du coup, j'ai reçu la crème… »), passe en 1080x1920, petit logo, fin Djolof Boutik.
set -e; cd "$(dirname "$0")"; mkdir -p out
A0=4.56      # début de la voix (« Du coup »)
V0=4.7333    # premier plan après la coupe ; on fige sa 1re image le temps du « Du »
HOLD=$(printf "%.4f" $(echo "$V0-$A0" | bc)); SRC=22.31; MAIN=$(echo "$SRC-$A0" | bc); END=3.0; XF=0.35
OFF=$(echo "$MAIN-$XF" | bc); TOTAL=$(echo "$MAIN+$END-$XF" | bc)
ffmpeg -v error -y -i source.mp4 -loop 1 -t $MAIN -i overlays/bug.png -loop 1 -t $END -framerate 30 -i overlays/end.png \
 -stream_loop -1 -i ../../../.claude/skills/short-editing/assets/music/bali.mp3 -filter_complex "
 [0:v]trim=start=$V0:end=$SRC,setpts=PTS-STARTPTS,tpad=start_duration=$HOLD:start_mode=clone,fps=30,
   scale=1080:1920:flags=lanczos,unsharp=5:5:0.6,eq=contrast=1.03:saturation=1.05,format=yuv420p[v0];
 [1]format=rgba,fade=in:st=0.3:d=0.4:alpha=1[bug];
 [v0][bug]overlay=0:0,format=yuv420p,setsar=1[main];
 [2]format=yuv420p,setsar=1,fps=30[endc];
 [main][endc]xfade=transition=fade:duration=$XF:offset=$OFF[vout];
 [0:a]atrim=start=$A0:end=$SRC,asetpts=PTS-STARTPTS,afade=t=in:d=0.03,loudnorm=I=-14:TP=-1.5:LRA=11,apad[voice];
 [3:a]atrim=0:$TOTAL,asetpts=PTS-STARTPTS,volume=0.35,afade=t=in:st=$(echo "$MAIN-0.6" | bc):d=0.6,afade=t=out:st=$(echo "$TOTAL-0.8" | bc):d=0.8,
   volume='if(lt(t,$(echo "$MAIN-0.6" | bc)),0,1)':eval=frame[mus];
 [voice][mus]amix=inputs=2:duration=first:normalize=0,atrim=0:$TOTAL[aout]" \
 -map "[vout]" -map "[aout]" -c:v libx264 -preset slow -crf 18 -profile:v high -pix_fmt yuv420p -r 30 \
 -c:a aac -b:a 192k -ar 48000 -movflags +faststart -t $TOTAL out/djolof-boutik-mixa-niacinamide.mp4
ffprobe -v error -show_entries format=duration -of csv=p=0 out/djolof-boutik-mixa-niacinamide.mp4
