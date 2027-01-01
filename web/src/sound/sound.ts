import type { Char, NarratorLine, Email, Reply } from '@lis/core';
import { mailFile, replyFile, voiceFile } from '../../../content/src/voice-files.ts';

// Effects are synthesised, so there is nothing to download. Spoken lines are files, listed with their
// lengths in audio/manifest.json. Without any files the browser's own voice reads the captions.

let ctx: AudioContext | null = null;
let mute = false;
let until = 0, faded = 0; // when the current line ends, when the interrupted one is gone
let current: { gain: GainNode; node?: AudioBufferSourceNode } | null = null;
let known: Record<string, number> | null = null;
const base = import.meta.env.BASE_URL;

const listed = fetch(`${base}audio/manifest.json`, { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : {})).then((l: Record<string, number>) => { known = l; }).catch(() => { known = {}; });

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
const LEVEL = 0.17;   // loudness of the recorded interns, RMS of the parts that are not silence

/**
 * An iPhone with its side switch on silent mutes everything a page synthesises, but not what it plays like a film.
 * Newer ones can be told which of the two this is. Older ones believe it once a real (here: silent) player is running.
 */
const IPHONE = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
let quiet: HTMLAudioElement | null = null;
const session = () => { try { const a = (navigator as unknown as { audioSession?: { type: string } }).audioSession; if (IPHONE && a && a.type !== 'playback') a.type = 'playback'; } catch { /* an older one */ } };
function likeAFilm() {
  if (!IPHONE || mute) return;
  session();
  if (!quiet) {
    const n = 4000, w = new DataView(new ArrayBuffer(44 + n)), put = (at: number, t: string) => [...t].forEach((c, i) => w.setUint8(at + i, c.charCodeAt(0)));
    put(0, 'RIFF'); w.setUint32(4, 36 + n, true); put(8, 'WAVEfmt '); w.setUint32(16, 16, true); w.setUint16(20, 1, true); w.setUint16(22, 1, true);
    w.setUint32(24, 8000, true); w.setUint32(28, 8000, true); w.setUint16(32, 1, true); w.setUint16(34, 8, true); put(36, 'data'); w.setUint32(40, n, true);
    for (let i = 0; i < n; i++) w.setUint8(44 + i, 128);
    quiet = new Audio(URL.createObjectURL(new Blob([w.buffer], { type: 'audio/wav' }))); quiet.loop = true; quiet.setAttribute('playsinline', '');
    document.addEventListener('visibilitychange', () => { if (document.hidden) quiet?.pause(); });
  }
  if (quiet.paused) void quiet.play().catch(() => {});
}
/** Waking the device takes a moment, and after a phone call it needs waking again. Nobody waits longer than this. */
const awake = async () => {
  if (ctx!.state !== 'running') await Promise.race([ctx!.resume().catch(() => {}), new Promise((ok) => setTimeout(ok, 2500))]);
  return ctx!.state === 'running';
};

/** A line that was recorded again has another length, and so another address: no phone plays yesterday's words to today's text. */
const urlOf = (f: string) => `${base}audio/${f}?v=${known?.[f] ?? 0}`;

/** Recordings fetched ahead of their moment, so that a voice starts together with its words, also on a slow phone. */
const bytes = new Map<string, Promise<ArrayBuffer>>();
function load(f: string) {
  let b = bytes.get(f);
  if (!b) { b = fetch(urlOf(f)).then((r) => { if (!r.ok) throw new Error(f); return r.arrayBuffer(); }); bytes.set(f, b); b.catch(() => bytes.delete(f)); }
  return b;
}
/** Later than this a line would talk about something that is over. Its caption is enough then. */
const TOO_LATE = 1200;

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
  warm() { if (!ctx) try { session(); ctx = new AudioContext(); noise(); } catch { /* silent office */ } },
  unlock() {
    this.warm(); if (!ctx) return;
    likeAFilm();
    // Not only 'suspended': an iPhone says 'interrupted' after a call or a visit to another app.
    if (ctx.state !== 'running') void ctx.resume().catch(() => {});
  },
  setMute(m: boolean) { mute = m; if (m) { this.hush(); quiet?.pause(); } else if (ctx) this.unlock(); },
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
  /** How long somebody will still be talking, in ms. */
  left() { return Math.max(0, until - performance.now()); },
  /** Any action by the player cuts him off at once, with a short fade. */
  hush() {
    try { window.speechSynthesis?.cancel(); } catch { /* no voice here */ }
    const c = current; current = null; until = 0; if (!c?.node) return;
    const t = ctx!.currentTime; c.gain.gain.setValueAtTime(1, t); c.gain.gain.linearRampToValueAtTime(0, t + 0.18); c.node.stop(t + 0.2); faded = t + 0.22;
  },
  play(file: string, text: string, rate: number, pitch: number): number {
    if (!on()) return 0;
    this.hush();
    const ms = known?.[file];
    if (ms) {
      // Through the same context as the effects: phones refuse an <audio> element that no finger started.
      {
        const me: NonNullable<typeof current> = { gain: ctx!.createGain() }; me.gain.connect(ctx!.destination); current = me; until = performance.now() + ms;
        const ready = awake(), asked = performance.now();
        void load(file).then((b) => ctx!.decodeAudioData(b.slice(0))).then(async (b) => {
          if (!(await ready) || current !== me) return;
          if (performance.now() - asked > TOO_LATE) { current = null; until = 0; return; }
          me.node = ctx!.createBufferSource(); me.node.buffer = b; me.node.connect(me.gain); me.node.onended = () => { if (current === me) current = null; };
          const at = Math.max(ctx!.currentTime, faded); me.node.start(at); until = performance.now() + (at - ctx!.currentTime) * 1000 + ms;
        }).catch(() => { if (current === me) until = 0; /* captions carry it */ });
      }
      return ms;
    }
    // One robot among recorded voices would stand out, so a line that was never recorded stays a caption.
    if (known && Object.keys(known).length) return 0;
    try { say(text, rate, pitch); } catch { /* captions carry it */ }
    until = performance.now() + estimate(text); return estimate(text);
  },
  /** An intern reads the reply out. Without a recording it stays a bubble: the browser's voice would be slower than reading. */
  reply(r: Reply | null) { const f = r && replyFile(r); return f && known?.[f] ? this.play(f, r.text, 1, 1) : 0; },
  /** The sender reads the message out. Like a reply, it stays silent without a recording. */
  mail(e: Email) { const f = mailFile(e.id); return known?.[f] ? this.play(f, e.text, 1, 1) : 0; },
  /** Fetches the message and the replies early, so that they start with the bubble and not after it. */
  prepare(rs: (Reply | null)[], e?: Email) { if (!mute) for (const f of [...(e ? [mailFile(e.id)] : []), ...rs.map((r) => r && replyFile(r))]) if (f && known?.[f]) void load(f).catch(() => {}); },
  /** The same for one line of an intern. */
  prepareVoice(c: Char, text: string) { const f = voiceFile(c, text); if (!mute && known?.[f]) void load(f).catch(() => {}); },
  /** And for the narrator, one after another, so that the pictures come first. */
  async prepareNarrator(ls: readonly NarratorLine[]) { await listed; for (const l of ls) { const f = `narrator/${l.audio}`; if (!mute && known?.[f]) await load(f).catch(() => {}); } },
  narrator(l: NarratorLine) { return this.play(`narrator/${l.audio}`, l.text, 0.96, 0.82); },
  /** Is there a recording of these words? */
  recorded(c: Char, text: string) { return !!known?.[voiceFile(c, text)]; },
  /** Words that did not exist a few seconds ago. Resolves with their length once they have started, 0 if they stay a caption. */
  async live(data: ArrayBuffer): Promise<number> {
    if (!on() || !(await awake())) return 0;
    try {
      const b = await ctx!.decodeAudioData(data); if (mute) return 0;
      this.hush();
      // Recorded lines were levelled by hand; this one is brought to about the same loudness here.
      const d = b.getChannelData(0); let sum = 0, n = 0; for (let i = 0; i < d.length; i += 4) if (Math.abs(d[i]) > 0.02) { sum += d[i] ** 2; n++; }
      const gain = n ? Math.min(3, Math.max(0.4, LEVEL / Math.sqrt(sum / n))) : 1;
      const me: NonNullable<typeof current> = { gain: ctx!.createGain(), node: ctx!.createBufferSource() }, trim = ctx!.createGain(), ms = b.duration * 1000;
      trim.gain.value = gain; me.node!.buffer = b; me.node!.connect(trim).connect(me.gain).connect(ctx!.destination);
      me.node!.onended = () => { if (current === me) current = null; }; current = me; until = performance.now() + ms; me.node!.start(Math.max(ctx!.currentTime, faded));
      return ms;
    } catch { return 0; }
  },
  voice(c: Char, text: string) { return this.play(voiceFile(c, text), text, { kip: 1.12, morrow: 0.86, dot: 0.94 }[c], { kip: 1.45, morrow: 1.0, dot: 1.2 }[c]); },
};

// Every tap is a chance to wake the sound up. Phones allow it only from a finger, and only some of its events count.
for (const e of ['click', 'touchend', 'keydown'] as const) addEventListener(e, () => { if (ctx && !mute && (ctx.state !== 'running' || (IPHONE && quiet?.paused !== false))) sound.unlock(); }, { capture: true, passive: true });
