#!/bin/zsh
# evidence.sh <thing>: compare.jpg, turntable.mp4 and the game's stills, into the round's evidence folder ($EV)
set -e; cd ${0:h}; n=$1; O=$EV/$n; C=$O/concept; V=$WORK/v/$n; mkdir -p $O/game $O/renders
s(){ SIZE=$1 node shoot.mjs $V "$n.glb&exp=.95&$2" ${@:3} 2>&1 | grep -v 404 || true; }
case $n in
 citadel) C=$EV/../O/concepts/bicycle; s 1536x1024 'floor=%23605c5a' hero:1.45,1.12,2.35:.10,.52,.25:34 threequarter-back:-2.0,1.42,2.2:-.02,.58,.42:28; s 1536x1024 'hide=citadel_rail' side:.02,1.65,7.4:.02,.545,.40:20:.64
  s 900x900 '' c1:.52,1.36,.68:.29,1.0,.12:20 c2:-.95,1.20,.42:-.30,.91,.22:18 c3:.05,.55,1.5:.02,.26,.45:20 c4:.80,.52,1.15:.60,.34,.45:20 c5:1.15,.95,1.15:.47,.72,.36:24 c6:-1.0,.62,.75:-1.28,.27,0:22; $PY sheet.py $V/details.png 3 512 $V/{c1,c2,c3,c4,c5,c6}.png
  R=(hero side threequarter-back details); T=(.0,.55,.25 3.6 1.25); G=(door:.75,16.3:.0,.6,14.3 play:.95,15.7:.0,.6,14.2 close:.55,15.0:.05,.75,14.2 bell:.78,14.95:.32,.98,14.05 river:1.5,11.6:0,.5,14.1) ;;
 pool) s 1774x887 'floor=%23a99d91' hero:.95,.75,4.05:.10,.0,2.05:36; s 900x900 'floor=%23a99d91' c1:.75,.12,2.45:0,.06,2.45:12 c2:.02,.22,3.35:-.02,.05,2.62:12 c3:.02,.42,3.12:-.05,0,3.08:26 c4:.32,.24,2.52:.0,.08,2.42:20 c5:.55,.20,2.28:.0,.065,2.28:12 c6:1.2,.45,.6:.0,.05,.2:26; $PY sheet.py $V/details.png 2 627 $V/{c1,c2,c3,c4,c5,c6}.png; R=(hero details); T=(.3,.0,1.0 4.6 1.6); G=(play:-2.1,8.4:-4.7,0,6.6 walk:-3.2,9.4:-4.8,0,7.2 close:-4.0,8.0:-4.85,0,7.7 mid:-3.9,3.8:-4.6,0,2.6) ;;
 *) source ./views.sh ;;
esac
a=(); for r in $R; do a+=($C/$r.png $V/$r.png); cp $V/$r.png $O/renders/; done; $PY compare.py $O/compare.jpg 4200 $a
node turn.mjs $n $O/turntable.mp4 $T; GLB=$WORK/$n.glb node game.mjs $n $O/game $G; for f in $O/renders/*.png(N); do sips -s format jpeg -s formatOptions 88 $f --out ${f:r}.jpg >/dev/null; rm $f; done
