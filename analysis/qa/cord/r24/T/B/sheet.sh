#!/bin/sh
# sheet.sh <out.jpg> <columns> <stills...>
o=$1;c=$2;shift 2
montage -font /System/Library/Fonts/Helvetica.ttc "$@" -tile ${c}x -geometry 640x360+3+3 -background '#111' "$o"
