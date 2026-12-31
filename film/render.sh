# bash film/render.sh SHOT [renderers] [painters]   renders and inks one drawn shot; frames that already exist are kept
cd "$(dirname "$0")/.."; S=$1; K=${2:-3}; PY=art/blender/.venv/Scripts/python; N=$($PY -c "import sys; sys.path.insert(0,'film'); import shots; print(shots.length('$S'))")
mkdir -p film/frames/$S film/out; for ((i=0;i<K;i++)); do (cd art/blender && .venv/Scripts/python ../../film/set.py $S $((N*i/K)) $((N*(i+1)/K)) 1 > ../../film/out/$S-$i.log 2>&1) & done
$PY film/paint.py $S ${3:-8}; wait
