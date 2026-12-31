"""WAV takes -> trimmed, evenly loud MP3 files and audio/manifest.json with their lengths. Called by ops/voice.mjs.

Never stretches the voice. A pause longer than 0.6 s is shortened. A line is odd when it is much faster or slower than the
same voice usually is, or when the voice stopped in the middle for longer than 0.85 s; odd lines are recorded again and the best take wins.
"""
import json, math, os, re, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from statistics import median
import numpy as np

SR, LONGEST = 24000, 0.6

def load(path):
    # Streamed WAV: the header claims 2 GB, so the wave module would reserve that much for every file.
    with open(path, 'rb') as f: b = f.read()
    at = b.index(b'data') + 8
    assert int.from_bytes(b[22:24], 'little') == 1 and int.from_bytes(b[24:28], 'little') == SR, path
    return np.frombuffer(b[at:at + (len(b) - at) // 2 * 2], dtype='<i2').astype(np.float32) / 32768

def syllables(text):
    n = 0
    for w in re.findall(r"[a-z']+|\d+", text.lower()):
        if w.isdigit(): n += 5 if len(w) == 4 else 2 * len(w); continue
        w = w.replace("'", ''); k = len(re.findall(r'[aeiouy]+', w))
        if w.endswith('e') and not w.endswith(('le', 'ee')) and k > 1: k -= 1
        if w.endswith('ed') and not w.endswith(('ted', 'ded')) and k > 1: k -= 1
        n += max(1, k)
    return n

def quiet(x):
    h = SR // 100
    e = np.sqrt(np.convolve(x * x, np.ones(h * 2) / (h * 2), 'same'))[::h]
    low = e < max(np.percentile(e, 95) * 0.035, 1e-4)
    out, a = [], None
    for i, q in enumerate(list(low) + [False]):
        if q and a is None: a = i
        if not q and a is not None:
            if i - a >= 6: out.append((a * h, min(i * h, len(x))))
            a = None
    return out

def look(path, text):
    x = load(path); q = quiet(x)
    a = q[0][1] if q and q[0][0] == 0 else 0
    b = q[-1][0] if q and q[-1][1] >= len(x) - SR // 50 else len(x)
    inner = [(s, e) for s, e in q if s > a and e < b]
    speech = max((b - a - sum(e - s for s, e in inner)) / SR, 0.05)
    return dict(path=path, x=x, a=a, b=b, inner=inner, rate=syllables(text) / speech, gap=max([(e - s) / SR for s, e in inner] or [0]))

def write(t, out):
    x, keep, at, most = t['x'], [], max(0, t['a'] - int(.03 * SR)), int(LONGEST * SR)
    for s, e in t['inner']:
        if e - s > most: keep.append(x[at:s + most // 2]); at = e - most // 2
    keep.append(x[at:min(len(x), t['b'] + int(.12 * SR))])
    y = (np.clip(np.concatenate(keep), -1, 1) * 32767).astype('<i2')
    os.makedirs(os.path.dirname(out), exist_ok=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-', '-af', 'loudnorm=I=-17:TP=-1.5:LRA=7', '-ar', str(SR), '-ac', '1', '-b:a', '48k', out], input=y.tobytes(), check=True)
    return len(y) * 1000 // SR

plan = json.load(open(sys.argv[1], encoding='utf8'))
jobs = {j['file']: j for j in plan['jobs']}; todo = [f for f in plan['todo']]
wav = lambda d, f: os.path.join(d, f[:-3] + 'wav')
with ThreadPoolExecutor(4) as pool:
    takes = dict(zip(todo, pool.map(lambda f: [look(wav(d, f), jobs[f]['text']) for d in plan['takes'] if os.path.exists(wav(d, f))], todo)))
usual = {m: median([t[0]['rate'] for f, t in takes.items() if jobs[f]['model'] == m and syllables(jobs[f]['text']) >= 8] or [4.3]) for m in {jobs[f]['model'] for f in todo}}
def off(f, t):
    n = syllables(jobs[f]['text'])
    return abs(math.log(t['rate'] / usual[jobs[f]['model']])) * min(1, n / 12) + 1.5 * max(0, t['gap'] - LONGEST)
best = {f: min(t, key=lambda k: off(f, k)) for f, t in takes.items()}
odd = [f for f in todo if off(f, best[f]) > 0.27]
path = os.path.join(plan['audio'], 'manifest.json')
try: lengths = json.load(open(path, encoding='utf8'))
except Exception: lengths = {}
if not isinstance(lengths, dict): lengths = {}
# Lines that were not recorded again in this round are already on disk.
first = len(plan['takes']) == 1   # everything here is new or has new words, so what is on disk is out of date
changed = [f for f in todo if first or f in set(plan['fresh']) and best[f]['path'] != takes[f][0]['path'] or f not in lengths or not os.path.exists(os.path.join(plan['audio'], f))]
with ThreadPoolExecutor(4) as pool:
    lengths.update(zip(changed, pool.map(lambda f: write(best[f], os.path.join(plan['audio'], f)), changed)))
lengths = {f: lengths[f] for f in jobs}
json.dump(lengths, open(path, 'w', encoding='utf8'), separators=(',', ':'))
rates = [best[f]['rate'] / usual[jobs[f]['model']] for f in todo]
note = f"{len(changed)} written, usual pace {({m: round(r, 1) for m, r in usual.items()})}, slowest {min(rates):.2f}x fastest {max(rates):.2f}x, odd tempo: {len(odd)}" + ''.join(f"\n  {f}  {best[f]['rate'] / usual[jobs[f]['model']]:.2f}x  gap {best[f]['gap']:.2f}  {jobs[f]['text']}" for f in odd)
print(json.dumps(dict(odd=odd, note=note)))
