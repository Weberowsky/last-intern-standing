import type { Char, NarratorLine } from '@lis/core';

// Effects are synthesised, so there is nothing to download. Spoken lines are files when they exist
// (audio/narrator/*.mp3); until then the browser's own voice reads the captions.

let ctx: AudioContext | null = null;
let mute = false;
let current: { el: HTMLAudioElement; gain?: GainNode } | null = null;
let known: Set<string> | null = null;
const base = import.meta.env.BASE_URL;

fetch(`${base}audio/manifest.json`).then((r) => (r.ok ? r.json() : [])).then((l: string[]) => { known = new Set(l); }).catch(() => { known = new Set(); });

let hiss: AudioBuffer | null = null;
/** One second of noise, made once and looped, so pulling a lever never costs a frame. */
function noise() {
  if (!hiss) {
    hiss = ctx!.createBuffer(1, ctx!.sampleRate, ctx!.sampleRate); const d = hiss.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const s = ctx!.createBufferSource(); s.buffer = hiss; s.loop = true; return s;
}
function env(peak: number, attack: number, end: number, at = 0) {
  const g = ctx!.createGain(), t = ctx!.currentTime + at;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + end);
  g.connect(ctx!.destination); return g;
}
function tone(type: OscillatorType, from: number, to: number, dur: number, peak: number, at = 0) {
  const o = ctx!.createOscillator(), t = ctx!.currentTime + at;
  o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + dur);
  o.connect(env(peak, 0.006, dur, at)); o.start(t); o.stop(t + dur + 0.05);
}
function burst(freq: number, q: number, dur: number, peak: number, at = 0) {
  const s = noise(), f = ctx!.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
  s.connect(f).connect(env(peak, 0.004, dur, at)); s.start(ctx!.currentTime + at); s.stop(ctx!.currentTime + at + dur + 0.05);
}
const on = () => ctx && !mute;

/** Rough length of a spoken line, for when nothing can report it. */
const estimate = (t: string) => 500 + t.split(/\s+/).length * 330;

function say(text: string, rate: number, pitch: number) {
  const v = window.speechSynthesis; if (!v) return;
  const u = new SpeechSynthesisUtterance(text), all = v.getVoices();
  u.lang = 'en-GB'; u.rate = rate; u.pitch = pitch;
  u.voice = all.find((x) => /en-GB/i.test(x.lang) && /daniel|arthur|george|ryan|male/i.test(x.name)) ?? all.find((x) => /en-GB/i.test(x.lang)) ?? all.find((x) => /^en/i.test(x.lang)) ?? null;
  v.speak(u);
}

export const sound = {
  /** Opening the audio device can take 100 ms or more, so do it while nobody is pulling anything. */
  warm() { if (!ctx) try { ctx = new AudioContext(); noise(); } catch { /* silent office */ } },
  unlock() {
    this.warm(); if (!ctx) return;
    if (ctx.state === 'suspended') void ctx.resume();
  },
  setMute(m: boolean) { mute = m; if (m) this.hush(); },
  lever() { if (!on()) return; burst(900, 3, 0.05, 0.5); tone('square', 170, 70, 0.09, 0.16, 0.05); burst(300, 2, 0.12, 0.7, 0.09); },
  trapdoor() { if (!on()) return; burst(240, 1.2, 0.18, 1.1); tone('triangle', 140, 46, 0.22, 0.6); burst(700, 4, 0.07, 0.4, 0.2); burst(620, 4, 0.06, 0.25, 0.34); },
  fall(ms: number) {
    if (!on()) return;
    const s = noise(), f = ctx!.createBiquadFilter(), g = ctx!.createGain(), t = ctx!.currentTime, d = ms / 1000;
    f.type = 'bandpass'; f.Q.value = 1.4; f.frequency.setValueAtTime(240, t); f.frequency.exponentialRampToValueAtTime(1500, t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.22, t + d * 0.9); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.05);
    s.connect(f).connect(g).connect(ctx!.destination); s.start(t + 0.1); s.stop(t + d + 0.2);
  },
  thump() { if (!on()) return; tone('sine', 120, 38, 0.32, 0.95); burst(180, 0.8, 0.22, 0.8); tone('sine', 210, 330, 0.12, 0.1, 0.16); },
  pop() { if (!on()) return; tone('sine', 420, 640, 0.07, 0.14); },
  lift() { if (!on()) return; tone('triangle', 90, 180, 0.9, 0.14); tone('sine', 1180, 1170, 0.5, 0.14, 0.95); },
  nudge() { if (!on()) return; burst(1500, 6, 0.04, 0.16); },
  /** Any action by the player cuts him off at once, with a short fade. */
  hush() {
    try { window.speechSynthesis?.cancel(); } catch { /* no voice here */ }
    const c = current; current = null; if (!c) return;
    const from = c.el.volume, t0 = performance.now();
    const fade = () => { const p = (performance.now() - t0) / 90; if (p >= 1) { c.el.pause(); return; } c.el.volume = from * (1 - p); requestAnimationFrame(fade); };
    fade();
  },
  play(file: string, text: string, rate: number, pitch: number): number {
    if (!on()) return 0;
    this.hush();
    if (known?.has(file)) {
      const el = new Audio(`${base}audio/${file}`); current = { el }; void el.play().catch(() => {});
      return estimate(text);
    }
    try { say(text, rate, pitch); } catch { /* captions carry it */ }
    return estimate(text);
  },
  narrator(l: NarratorLine) { return this.play(`narrator/${l.audio}`, l.text, 0.96, 0.82); },
  voice(c: Char, text: string) { return this.play(`voices/${c}-${slug(text)}.mp3`, text, c === 'kip' ? 1.12 : 0.86, c === 'kip' ? 1.45 : 1.0); },
};

export const slug = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
