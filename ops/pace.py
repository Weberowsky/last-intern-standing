"""Even pacing for one narrator line made of separately recorded sentences.

  python ops/pace.py plan.json       plan: [{"out": "x.mp3", "parts": [["s0.wav", "Its text."], ...], "radio": false}]

Trims every sentence, shortens the holes the voice leaves in the middle of a phrase, brings all sentences to a similar
number of syllables per second, and puts the same pause between them. Needs numpy and ffmpeg.
"""
import json, os, re, subprocess, sys, tempfile, wave
from concurrent.futures import ThreadPoolExecutor
import numpy as np

SR = 24000
RATE = 4.7            # syllables per second of actual speech
BETWEEN = 0.42        # between sentences
COMMA, HOLE = 0.20, 0.07   # the longest silence at a comma, and anywhere else inside a sentence

def load(path):
    with wave.open(path) as w:
        assert w.getframerate() == SR and w.getnchannels() == 1, path
        return np.frombuffer(w.readframes(w.getnframes()), dtype='<i2').astype(np.float32) / 32768

def syllables(text):
    n = 0
    for w in re.findall(r"[a-z']+|\d+", text.lower()):
        w = w.replace("'", '')
        k = len(re.findall(r'[aeiouy]+', w))
        if w.endswith('e') and not w.endswith(('le', 'ee')) and k > 1: k -= 1
        if w.endswith('ed') and not w.endswith(('ted', 'ded')) and k > 1: k -= 1
        n += max(1, k)
    return n

def quiet(x):
    """[(start, end)] of silences of at least 60 ms, in samples."""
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

def tidy(x, text):
    """-> trimmed sentence with short holes, and its seconds of speech."""
    q = quiet(x)
    a = q[0][1] if q and q[0][0] == 0 else 0
    b = q[-1][0] if q and q[-1][1] >= len(x) - SR // 50 else len(x)
    pad = int(0.025 * SR); a, b = max(0, a - pad), min(len(x), b + int(0.06 * SR))
    inner = [(s, e) for s, e in q if s > a + pad and e < b - pad]
    # The longest silences belong to the punctuation, the rest are the voice losing its place.
    stops = len(re.findall(r'[,.;:?!]\S*\s', text))
    kept = set(sorted(inner, key=lambda p: p[0] - p[1])[:stops])
    out, at, silent = [], a, 0
    for s, e in inner:
        most = int((COMMA if (s, e) in kept else HOLE) * SR); n = min(e - s, most); silent += n
        out += [x[at:s + n // 2], x[e - (n - n // 2):e]]; at = e
    out.append(x[at:b])
    fade = int(0.004 * SR); r = np.linspace(0, 1, fade)
    for i in range(len(out)):
        if len(out[i]) > 2 * fade: out[i] = out[i].copy(); out[i][:fade] *= r; out[i][-fade:] *= r[::-1]
    y = np.concatenate(out)
    return y, (len(y) - silent) / SR

def stretch(x, tempo, dirname, tag):
    if abs(tempo - 1) < 0.02: return x
    a, b = os.path.join(dirname, f'{tag}-a.wav'), os.path.join(dirname, f'{tag}-b.wav'); save(a, x)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', a, '-af', f'rubberband=tempo={tempo:.3f}:pitchq=quality', '-ar', str(SR), b], check=True)
    return load(b)

def save(path, x):
    with wave.open(path, 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(x, -1, 1) * 32767).astype('<i2').tobytes())

EVEN = 'loudnorm=I=-17:TP=-1.5:LRA=7'
# A ceiling loudspeaker in an office: a narrow band, a little pressure and a small room behind it.
RADIO = 'highpass=f=260,lowpass=f=4200,equalizer=f=1500:t=q:w=1.1:g=4,acompressor=threshold=-20dB:ratio=4:attack=4:release=90:makeup=3,aecho=0.9:0.5:23|41:0.16|0.09'

def build(job, dirname, i, report):
    parts, rates = [], []
    for k, (path, text) in enumerate(job['parts']):
        y, spoken = tidy(load(path), text); rate = syllables(text) / max(spoken, 0.1)
        tempo = float(np.clip(RATE / rate, 0.84, 1.16)); rates.append((round(rate, 2), round(tempo, 2)))
        y = stretch(y, tempo, dirname, f'{i}-{k}')
        rms = np.sqrt(np.mean(y[np.abs(y) > 0.01] ** 2)) if np.any(np.abs(y) > 0.01) else 0.1
        parts += [y * min(0.11 / rms, 4), np.zeros(int(BETWEEN * SR), np.float32)]
    y = np.concatenate([np.zeros(int(0.03 * SR), np.float32), *parts[:-1], np.zeros(int(0.12 * SR), np.float32)])
    tmp = os.path.join(dirname, f'{i}.wav'); save(tmp, y); os.makedirs(os.path.dirname(os.path.abspath(job['out'])), exist_ok=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', tmp, '-af', (RADIO + ',' if job.get('radio') else '') + EVEN, '-ar', '24000', '-ac', '1', '-b:a', '56k', job['out']], check=True)
    if report: print(os.path.basename(job['out']), f'{len(y) / SR:.2f} s', rates)

if __name__ == '__main__':
    plan = json.load(open(sys.argv[1], encoding='utf8'))
    with tempfile.TemporaryDirectory() as d, ThreadPoolExecutor(4) as pool:
        list(pool.map(lambda p: build(p[1], d, p[0], len(plan) < 40), enumerate(plan)))
    print(f'{len(plan)} lines')
