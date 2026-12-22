#!/bin/zsh
# the built car in the running game, with stream E's effect
cd ${0:h}/../../../../../; S=${WORK:-/tmp/car};O=analysis/qa/cord/r25/O
cp $O/car.glb public/models/cord/leak-gallery.glb; pkill -f O/serve.mjs; sleep 1
(EFFECT=${EFFECT:-} CACHE=$S/vite-O nohup node $O/serve.mjs > $S/vite.log 2>&1 &); sleep 5
node $O/game.mjs $S/v/g $@; $O/sheet.sh $S/v/g.jpg 2 $S/v/g/{outside,front,near,low,back,mid,left,dash}.jpg
