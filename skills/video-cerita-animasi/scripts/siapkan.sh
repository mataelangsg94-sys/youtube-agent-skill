#!/bin/sh
# Memeriksa (dan bila diminta, memasang) semua alat yang dibutuhkan skill ini.
#
#   sh siapkan.sh            # periksa saja, tampilkan yang kurang
#   sh siapkan.sh --pasang   # pasang yang kurang (pip + npm), lalu periksa lagi
#
# Butuh: Node 18+, ffmpeg (dengan libass), Python 3 + numpy + Pillow,
# Playwright + Chromium. Opsional: edge-tts (suara gratis, perlu internet).
DIR=$(cd "$(dirname "$0")" && pwd)
PASANG=0
[ "$1" = "--pasang" ] && PASANG=1
kurang=""
opsional=""

ada() { command -v "$1" >/dev/null 2>&1; }
py_ada() { python3 -c "import $1" >/dev/null 2>&1; }

pip_pasang() {
  python3 -m pip install --quiet "$@" 2>/dev/null \
    || python3 -m pip install --quiet --user "$@" 2>/dev/null \
    || python3 -m pip install --quiet --break-system-packages "$@"
}

if [ $PASANG -eq 1 ]; then
  echo "== memasang yang kurang"
  ada python3 && {
    py_ada numpy || pip_pasang numpy
    py_ada PIL || pip_pasang pillow
    py_ada edge_tts || pip_pasang edge-tts
  }
  if ada node && ! node "$DIR/render_adegan.js" --cek >/dev/null 2>&1; then
    npm install -g playwright >/dev/null 2>&1 || npm install --prefix "$DIR" playwright
    npx --yes playwright install chromium || echo "  gagal memasang Chromium (Linux: coba 'npx playwright install --with-deps chromium' sebagai root)"
  fi
fi

echo "== pemeriksaan"
if ada node; then
  v=$(node -e 'console.log(process.versions.node.split(".")[0])')
  if [ "$v" -ge 18 ]; then echo "  ok   node $(node -v)"; else echo "  KURANG node 18+ (sekarang $(node -v))"; kurang="$kurang node"; fi
else echo "  KURANG node (https://nodejs.org)"; kurang="$kurang node"; fi

if ada ffmpeg && ada ffprobe; then
  if ffmpeg -hide_banner -filters 2>/dev/null | grep -q " ass "; then echo "  ok   ffmpeg (libass ada)"
  else echo "  KURANG ffmpeg tanpa libass: subtitle tidak bisa ditempel. Pasang build ffmpeg lengkap."; kurang="$kurang ffmpeg-libass"; fi
else echo "  KURANG ffmpeg (mac: brew install ffmpeg | linux: apt install ffmpeg | win: winget install ffmpeg)"; kurang="$kurang ffmpeg"; fi

if ada python3; then
  echo "  ok   python3 $(python3 -c 'import sys;print(sys.version.split()[0])')"
  py_ada numpy && echo "  ok   numpy" || { echo "  KURANG numpy (musik latar)"; kurang="$kurang numpy"; }
  py_ada PIL && echo "  ok   Pillow" || { echo "  KURANG Pillow (subtitle & lembar pratinjau)"; kurang="$kurang pillow"; }
  py_ada edge_tts && echo "  ok   edge-tts (opsional)" || { echo "  --   edge-tts belum ada (opsional: suara gratis)"; opsional="$opsional edge-tts"; }
else echo "  KURANG python3"; kurang="$kurang python3"; fi

if ada node; then
  log=$(mktemp)
  if node "$DIR/render_adegan.js" --cek 2>"$log"; then :; else
    echo "  KURANG render 3D: $(tail -n 2 "$log")"; kurang="$kurang playwright"; fi
  rm -f "$log"
fi
ada espeak-ng && echo "  --   espeak-ng ada (hanya untuk uji, suara robot)"

echo
if [ -z "$kurang" ]; then
  echo "SIAP. Semua alat wajib tersedia.${opsional:+ (opsional belum ada:$opsional)}"
  exit 0
fi
echo "BELUM SIAP, kurang:$kurang"
[ $PASANG -eq 0 ] && echo "Jalankan: sh $DIR/siapkan.sh --pasang   (node/ffmpeg/python dipasang manual)"
exit 1
