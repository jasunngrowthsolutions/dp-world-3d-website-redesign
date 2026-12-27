#!/bin/bash
# encode.sh <frames folder> <site folder> [fps multiplier]: PNG frames -> scrubbable film + still
IN=$1; OUT=$2; mkdir -p $OUT/film $OUT/img
declare -A PICK=([hero]=0.7 [pack]=0.45 [rail]=0.5 [lift]=0.75 [ocean]=1 [arrive]=0.5 [yard]=0.5 [clear]=0.55 [ware]=0.95 [deliver]=0.6)
for d in $IN/*/; do s=$(basename $d); n=$(ls $d*.png|wc -l); [ -n "$ONLY" ] && [ "$ONLY" != $s ] && continue
 F="eq=saturation=1.06:contrast=1.03,noise=alls=3:allf=t,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p"; [ -n "$3" ] && F="minterpolate=fps=$((24*$3)):mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1:scd=none,$F"
 C="-colorspace bt709 -color_primaries bt709 -color_trc bt709 -an"
 ffmpeg -y -loglevel error -framerate 24 -pattern_type glob -i "$d*.png" -vf "$F" -c:v libx264 -profile:v high -preset slow -crf ${CRF:-25} -g 1 -bf 0 $C -movflags +faststart $OUT/film/$s.mp4
 [ -z "$NOWEBM" ] && ffmpeg -y -loglevel error -framerate 24 -pattern_type glob -i "$d*.png" -vf "$F" -c:v libvpx-vp9 -crf ${VCRF:-50} -b:v 0 -g 1 -row-mt 1 -cpu-used 4 $C $OUT/film/$s.webm
 k=$(python3 -c "print(round(${PICK[$s]}*($n-1)))"); f=$(ls $d*.png|sed -n "$((k+1))p"); ffmpeg -y -loglevel error -i $f -vf "eq=saturation=1.06:contrast=1.03,scale=1280:-2" -q:v 4 $OUT/img/$s.jpg
 echo $s $n frames $(du -k $OUT/film/$s.mp4|cut -f1)KB mp4; done
