#!/bin/bash
# from-hd.sh <folder of Full HD mp4 files> <site folder>: website video set from the Colab render
# <scene>.mp4 = Full HD, <scene>-s.mp4 = 1280 px for phones, <scene>.webm = 1280 px fallback, img/<scene>.jpg = still
IN=$1; OUT=$2; mkdir -p "$OUT/film" "$OUT/img"
one(){ s=$1; IN=$2; OUT=$3; declare -A PICK=([hero]=84 [pack]=54 [rail]=60 [lift]=90 [ocean]=120 [arrive]=60 [yard]=60 [clear]=66 [ware]=114 [deliver]=72)
 C="-colorspace bt709 -color_primaries bt709 -color_trc bt709 -an"
 cp "$IN/$s.mp4" "$OUT/film/$s.mp4"
 ffmpeg -y -nostdin -loglevel error -i "$IN/$s.mp4" -vf scale=1280:-2:flags=lanczos -c:v libx264 -profile:v high -preset slow -crf 27 -g 1 -bf 0 $C -movflags +faststart "$OUT/film/$s-s.mp4"
 ffmpeg -y -nostdin -loglevel error -i "$IN/$s.mp4" -vf scale=1280:-2:flags=lanczos -c:v libvpx-vp9 -crf 50 -b:v 0 -g 1 -row-mt 1 -cpu-used 5 $C "$OUT/film/$s.webm"
 ffmpeg -y -nostdin -loglevel error -i "$IN/$s.mp4" -vf "select=eq(n\,${PICK[$s]}),scale=1280:-2" -frames:v 1 -q:v 4 "$OUT/img/$s.jpg"; echo "$s done"; }
export -f one
for f in "$IN"/*.mp4; do basename "$f" .mp4; done | xargs -P4 -I{} bash -c 'one "$@"' _ {} "$IN" "$OUT"
