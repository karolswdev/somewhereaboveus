#!/bin/sh
# Side-by-side sheet of the lace stills: a row per pixel ratio and distance; before (whole frame, then its lace 1:1
# blown up with no smoothing) beside after. Run in analysis/qa/cord/cloth/fine after stills.mjs (TAG=before, TAG=after).
set -e
rows=""
i=0
for pr in 1 2; do for d in 1 3 8; do
  case $d in 1) c="270:270:240:200";; 3) c="200:200:380:110";; 8) c="100:100:430:190";; esac
  cc=$(echo $c | awk -F: -v p=$pr '{print $1*p":"$2*p":"$3*p":"$4*p}')
  for t in before after; do
    ffmpeg -y -loglevel error -i $t-${pr}x-${d}m.png -filter_complex "[0]scale=480:270[f];[0]crop=$cc,scale=270:270:flags=neighbor[z];[f][z]hstack,drawtext=text='$t  ${pr}x  ${d} m':x=8:y=8:fontcolor=white:fontsize=18:box=1:boxcolor=black@0.6" _cell_$t.png 2>/dev/null || ffmpeg -y -loglevel error -i $t-${pr}x-${d}m.png -filter_complex "[0]scale=480:270[f];[0]crop=$cc,scale=270:270:flags=neighbor[z];[f][z]hstack" _cell_$t.png
  done
  ffmpeg -y -loglevel error -i _cell_before.png -i _cell_after.png -filter_complex "[0][1]hstack=2,pad=iw+0:ih+4:0:0:black" row$i.png
  rows="$rows -i row$i.png"; i=$((i+1))
done; done
ffmpeg -y -loglevel error $rows -filter_complex "vstack=inputs=$i" sheet.png
rm row*.png _cell_before.png _cell_after.png
