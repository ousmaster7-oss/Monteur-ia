#!/usr/bin/env bash
# Installe la chaîne de montage : yt-dlp, whisper.cpp + modèle, Chromium sur le PATH, moteur des skills.
# Idempotent : relançable sans risque. Usage : bash setup.sh (depuis la racine du repo).
set -e
cd "$(dirname "$0")"
pip install -q -U yt-dlp
pip install -q "rembg[cpu]" || echo "rembg non installé"
mkdir -p tools
[ -d tools/whisper.cpp ] || git clone -q --depth 1 https://github.com/ggml-org/whisper.cpp.git tools/whisper.cpp
[ -x tools/whisper.cpp/build/bin/whisper-cli ] || { cmake -S tools/whisper.cpp -B tools/whisper.cpp/build -DCMAKE_BUILD_TYPE=Release >/dev/null && cmake --build tools/whisper.cpp/build -j"$(nproc)" --target whisper-cli >/dev/null; }
ln -sf "$PWD/tools/whisper.cpp/build/bin/whisper-cli" /usr/local/bin/whisper-cli
M=/root/.cache/whisper-cpp/ggml-large-v3-turbo-q5_0.bin
mkdir -p "$(dirname "$M")"
[ -s "$M" ] || curl -L --fail -s --retry 5 --retry-delay 5 --retry-all-errors -o "$M" https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-large-v3-turbo-q5_0.bin
C=$(ls -d /opt/pw-browsers/chromium-*/chrome-linux*/chrome 2>/dev/null | head -1)
[ -n "$C" ] && ln -sf "$C" /usr/bin/chromium
node .claude/skills/short-editing/engine/setup.mjs --check >/dev/null || node .claude/skills/short-editing/engine/setup.mjs
