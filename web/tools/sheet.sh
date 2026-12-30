#!/bin/bash
# contact sheet: sheet.sh <dir> <prefix> <columns> <width> <out>
cd "$1"; T=.t-$2; n=$(ls $2-*.png | wc -l); rows=$(( (n + $3 - 1) / $3 ))
i=0; rm -rf $T; mkdir $T; for f in $2-*.png; do cp $f $T/$(printf %03d $i).png; i=$((i+1)); done
ffmpeg -loglevel error -y -i $T/%03d.png -vf "scale=$4:-1,tile=$3x$rows:padding=8:color=red" -frames:v 1 $5; rm -rf $T
