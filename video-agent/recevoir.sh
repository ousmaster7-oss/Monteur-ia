#!/usr/bin/env bash
# Récupère une vidéo (ou un dossier) Google Drive partagée par lien, puis en fait une fiche et une planche contact.
# Usage : bash recevoir.sh "<lien Drive>" nom-du-projet     -> takes/<nom>/source/
set -euo pipefail
cd "$(dirname "$0")"; L="$1"; D="takes/$2/source"; mkdir -p "$D"
command -v gdown >/dev/null || pip install -q gdown 2>/dev/null
case "$L" in *folders/*) gdown --folder "$L" -O "$D/";; *) id=$(grep -oP '(?<=/d/|id=)[\w-]{20,}' <<<"$L" | head -1); gdown "$id" -O "$D/";; esac
find "$D" -type f \( -iname '*.mp4' -o -iname '*.mov' -o -iname '*.m4v' \) -print0 | while IFS= read -r -d '' f; do
  echo "== $f"; ffprobe -v error -select_streams v:0 -show_entries stream=codec_name,width,height,r_frame_rate,color_transfer:format=duration,size -of default=nw=1 "$f"
  ffmpeg -nostdin -v error -y -i "$f" -vf "fps=1,scale=200:-2,tile=8x6" -frames:v 1 "${f%.*}-planche.png"; done
