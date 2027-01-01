# The ad

About 131 seconds, 1920x1080, 24 fps. A miniature office, sculpted and animated in code, lit and rendered with Blender Cycles.

| File | What it does |
|---|---|
| `plan.py` | Shots, times, voices and captions. Everything else reads it. |
| `kit.py` | Sculpting with distance fields, materials, lights, camera, render settings. |
| `people.py` | Kip and Morrow as puppets: heads, swappable mouths, arms, clothes. |
| `sets.py` | The office, the four floors below, trapdoors, lever, cartons, the interns' computers. |
| `shots.py` | What happens in each of the 22 miniature shots. |
| `pictures.py` | Posters, screens and labels. |
| `score.py` | Music and effects, composed in code, played on recorded orchestra samples. |
| `edit.py` | The three full-screen scenes of the real game, the card that fills up with rules, the learning loop, the drawn email, colour, glow, grain, captions, titles, final file. |
| `taps.py` | The fingertip on the phone. |
| `assets.py` | Fetches the borrowed models, surfaces and samples (about 1 GB). |
| `lines.mjs` | Records the spoken lines (Deepgram connector). |

**Borrowed, all CC0:** some furniture and surface textures from [Poly Haven](https://polyhaven.com), orchestra samples from [VSCO 2 Community Edition](https://github.com/sgossner/VSCO-2-CE). The people, the sets, the lever, the machines, the animation and the score are made here.

**What is real:** the phone and the three full-screen scenes show the real game, filmed from the page by `film/capture.mjs`. The message, the two replies and the result come from one genuine drop; only the waiting is cut, and the two replies are read out by the game's own voices. On the phone, the narrator's line under "Why Morrow?" is left out and a fingertip is added. The computer `intern-b0067076`, its `200` and its `404` are from that drop, on 31 December 2026. The email after "Open in Gmail" is a drawing, and its label says so. The rest is a dramatisation, and the film says so.

```
python film/ad/assets.py                       # once
node film/ad/lines.mjs                         # the voices
node film/capture.mjs phone && node film/capture.mjs real && node film/capture.mjs keep && node film/capture.mjs style      # the real game; needs the site on :8797
python film/ad/taps.py
art/blender/.venv/Scripts/python film/ad/pictures.py
bash film/ad/queue.sh mail intro kip lever glance pull open fall land title back morrow phone clone thursday machine drop gone job boss plunge end   # about 1.5 hours on a laptop RTX 5060
cd film/ad && python score.py && python edit.py
```

Mouths: `words.py` times every word of the characters, `lips.py` cuts the recordings into sounds (`lips.json`), and `say()` in `shots.py` picks the mouth for each sound. Run both again after changing a character's line. `edit.py part K` now takes K 0 to 11.
