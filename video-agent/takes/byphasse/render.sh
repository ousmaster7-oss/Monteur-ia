#!/usr/bin/env bash
# Montage final : couleurs, calques texte, fin Djolof Boutik à la place du logo Byphasse. Usage : bash render.sh
set -e; cd "$(dirname "$0")"; mkdir -p out; O=overlays
CUT=21.0; END=2.8; XF=0.4; TOTAL=$(echo "$CUT+$END-$XF" | bc)
ffmpeg -v error -y -i source.mp4 \
 -loop 1 -t $CUT -i $O/hook.png -loop 1 -t $CUT -i $O/step1.png -loop 1 -t $CUT -i $O/step2.png \
 -loop 1 -t $CUT -i $O/step3.png -loop 1 -t $CUT -i $O/step4.png -loop 1 -t $CUT -i $O/final.png \
 -loop 1 -t $END -framerate 25 -i $O/end.png \
 -filter_complex "
 [0:v]trim=0:$CUT,setpts=PTS-STARTPTS,fps=25,eq=contrast=1.04:saturation=1.07:gamma=0.99,unsharp=5:5:0.35,format=yuv420p[v];
 [1]format=rgba,fade=in:st=0.15:d=0.3:alpha=1,fade=out:st=2.75:d=0.3:alpha=1[o1];
 [2]format=rgba,fade=in:st=3.3:d=0.3:alpha=1,fade=out:st=5.6:d=0.3:alpha=1[o2];
 [3]format=rgba,fade=in:st=6.1:d=0.3:alpha=1,fade=out:st=9.4:d=0.3:alpha=1[o3];
 [4]format=rgba,fade=in:st=9.9:d=0.3:alpha=1,fade=out:st=14.0:d=0.3:alpha=1[o4];
 [5]format=rgba,fade=in:st=15.35:d=0.3:alpha=1,fade=out:st=17.4:d=0.3:alpha=1[o5];
 [6]format=rgba,fade=in:st=18.1:d=0.35:alpha=1,fade=out:st=20.3:d=0.35:alpha=1[o6];
 [v][o1]overlay=enable='between(t,0,3.1)'[a1];[a1][o2]overlay=enable='between(t,3.2,6)'[a2];
 [a2][o3]overlay=enable='between(t,6,9.8)'[a3];[a3][o4]overlay=enable='between(t,9.8,14.4)'[a4];
 [a4][o5]overlay=enable='between(t,15.3,17.8)'[a5];[a5][o6]overlay=enable='between(t,18,20.7)',format=yuv420p,setsar=1[main];
 [7]format=yuv420p,setsar=1,fps=25,zoompan=z='1.06-0.06*on/70':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s=1080x1920:fps=25[endc];
 [main][endc]xfade=transition=fade:duration=$XF:offset=$(echo "$CUT-$XF" | bc)[vout];
 [0:a]atrim=0:$TOTAL,asetpts=PTS-STARTPTS,afade=t=out:st=$(echo "$TOTAL-0.7" | bc):d=0.7,loudnorm=I=-14:TP=-1.5:LRA=11[aout]" \
 -map "[vout]" -map "[aout]" -c:v libx264 -preset slow -crf 18 -profile:v high -pix_fmt yuv420p -r 25 \
 -c:a aac -b:a 192k -ar 44100 -movflags +faststart out/djolof-boutik-routine-vitamine-c.mp4
ffprobe -v error -show_entries format=duration,size -of compact out/djolof-boutik-routine-vitamine-c.mp4
