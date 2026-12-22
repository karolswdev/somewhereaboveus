#!/bin/zsh
# The owner's reel, cut from the takes. reel.sh <work dir> <out dir>
set -e
S=$1;O=$2;F=analysis/qa/cord/r25/merge/film;mkdir -p $S/cut;rm -f $S/cut/*(N)
cut(){ # name source from length label
  local A=(-ss $3 -t $4 -i $2);local map=0:a
  if [[ -z $(ffprobe -v error -select_streams a -show_entries stream=index -of csv $2) ]];then A+=(-f lavfi -t $4 -i anullsrc=r=48000:cl=stereo);map=1:a;local n=2;else local n=1;fi
  local e=$(( $4 - 0.12 ))
  ffmpeg -y -v error $A -i $S/lab/$5.png -filter_complex "[0:v]scale=1280:720,fps=60,setsar=1[v];[v][$n:v]overlay,format=yuv420p[o];[$map]aresample=48000,aformat=channel_layouts=stereo,apad,atrim=0:$4,afade=in:d=0.1,afade=out:st=$e:d=0.12[s]" -map "[o]" -map "[s]" -t $4 -c:v libx264 -crf 19 -preset medium -c:a aac -b:a 224k $S/cut/$1.mp4
}
join(){ local out=$1;shift;: > $S/cut/list.txt;for n in $@;do echo "file '$n.mp4'" >> $S/cut/list.txt;done;ffmpeg -y -v error -f concat -safe 0 -i $S/cut/list.txt -c:v copy -c:a aac -b:a 224k -movflags +faststart $O/$out; }
R=$S/reel
cut a1 $R/pools.mp4 0 6.3 pools;cut a2 $R/inside.mp4 0 6.9 inside;cut a3 $R/mall.mp4 0 6.3 mall;cut a4 $R/turn.mp4 0 10 turn;join car.mp4 a1 a2 a3 a4
for r in curtain citadel;do for k in old backwards printed felt;do cut $r-$k $R/$r-$k.mp4 0.1 7.2 $r-$k;done;done
join pulse-sound.mp4 curtain-{old,backwards,printed,felt} citadel-{old,backwards,printed,felt}
cut l1 $F/lessons.mp4 8.8 22.4 l1
cut m1 $F/again.mp4 3.9 3.6 l2;cut m2 $F/again.mp4 22.5 3.2 l2;cut m3 $F/again.mp4 38.9 2.6 l2;cut m4 $F/again.mp4 49.2 6.4 l2
cut n1 $F/arch.mp4 6 8.6 l3;cut n2 $F/arch.mp4 20.2 7.9 l3
join yes-no.mp4 l1 m1 m2 m3 m4 n1 n2
