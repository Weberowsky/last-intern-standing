# The first film

The film we submit is the miniature one in [`ad/`](ad/README.md). This is the earlier, drawn version.

About 80 seconds, 1920x1080, 60 fps, made from scratch for Hack-mas.

| File | What it does |
|---|---|
| `cut.py` | The whole film as one list of times. Picture, sound and captions all read it. |
| `shots.py` | What happens in the three drawn shots: camera, people, trapdoors, papers. |
| `set.py` | The game's building and town as one 3D scene in Blender. |
| `paint.py` | Inks every 3D frame the way the game is drawn. |
| `cast.mjs` | Poses, made from the game's own SVG people. |
| `real.mjs` | Plays one genuine drop on the private site and keeps the server's answers. |
| `capture.mjs` | Films the real page frame by frame, with a clock that waits for the camera. |
| `lines.mjs` | Records the lines the game does not have (Deepgram connector). |
| `sound.py` | Voices, effects and music. No borrowed recordings. |
| `edit.py` | Puts it all together into `out/film.mp4`. |

What is real: the real-floor part shows drop #6 on 31 December 2026. The message, both replies, the last words, the Sprite's name, `200` and `404` came from the server. Waiting was cut. The rack that falls through the floor is a drawing.

```
node film/cast.mjs && node film/lines.mjs
node film/real.mjs                                          # deletes one real intern
for n in practice clone real; do node film/capture.mjs $n; done   # needs the site on :8797
bash film/render.sh a && bash film/render.sh b && bash film/render.sh c
python film/sound.py && python film/edit.py
```

`frames/` and `out/` stay out of git: they are large, and `out/real.json` holds the message and the replies.
