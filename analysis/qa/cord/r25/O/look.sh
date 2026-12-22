#!/bin/zsh
# look.sh <query> <outname> : the four stock views on one sheet
cd ${0:h};O=${WORK:-/tmp/car}/v
node shoot.mjs $O "$1" hero:3.3,1.55,3.0:0.05,.62,-1.0:32 side:9,.7,-1.21:0,.7,-1.21:20:1.2 rear:3,1.5,-5.2:0,.65,-1.4:32 front:0,.7,9:0,.7,0:20:.95
./sheet.sh $O/$2.png 2 $O/{hero,side,rear,front}.png
