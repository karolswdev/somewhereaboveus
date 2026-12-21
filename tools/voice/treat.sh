#!/usr/bin/env bash
# Silver Cord voice treatment: the small one, heard as if through old tape from a little too far away.
# in.wav out.ogg   (Opus; works for TTS placeholders and for recorded human takes alike)
set -euo pipefail
in=$1; out=$2
ffmpeg -loglevel error -y -i "$in" -filter_complex "
[0:a]aresample=48000,aformat=channel_layouts=mono,
 silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse,
 apad=pad_dur=1.6,asetrate=48000*0.97,aresample=48000,atempo=1.0,
 highpass=f=140,lowpass=f=5800,
 vibrato=f=0.55:d=0.0145,vibrato=f=6.5:d=0.0048,
 acompressor=threshold=0.12:ratio=3:attack=8:release=180,asoftclip=type=tanh,
 asplit=3[dry][pre][tail];
[pre]areverse,aecho=0.8:0.6:90|170|260|380:0.35|0.25|0.18|0.12,lowpass=f=2800,areverse,volume=0.39,adelay=0[swell];
[tail]aecho=0.8:0.7:47|113|229|431|677:0.32|0.24|0.17|0.12|0.07,lowpass=f=3400,highpass=f=220,volume=0.66[room];
[dry]volume=0.9[d];
[d][room][swell]amix=inputs=3:normalize=0,
 alimiter=limit=0.7,loudnorm=I=-21:TP=-3:LRA=7,
 silenceremove=start_periods=1:start_threshold=-60dB,areverse,silenceremove=start_periods=1:start_threshold=-58dB,areverse[v];
anoisesrc=color=pink:amplitude=0.0048:sample_rate=48000,lowpass=f=5000,highpass=f=300[h];
[v][h]amix=inputs=2:duration=first:normalize=0,afade=t=in:d=0.25,areverse,afade=t=in:d=0.4,areverse
" -ac 1 -c:a libopus -b:a 48k "$out"
