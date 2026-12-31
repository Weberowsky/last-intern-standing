# bash film/ad/queue.sh SHOT...   renders the shots one after another, whole frames only, two at a time on the graphics card
cd "$(dirname "$0")/../.."; PY=art/blender/.venv/Scripts/python
for s in "$@"; do $PY film/ad/render.py $s 0 9999 ${STEP:-1} ${W:-1600} ${SPP:-32} > film/out/ad/r-${SET:-ad}-$s.log 2>&1 || echo "FAILED $s"; echo "$s $(ls film/frames/${SET:-ad}/$s/*.jpg | wc -l) $(date +%T)"; done
