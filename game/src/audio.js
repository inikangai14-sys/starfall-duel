// audio.js — procedural WebAudio: no audio files, everything synthesized.
// Card snap = filtered noise burst; hits = low thump; combo/win = arpeggio.

let ctx = null;
let muted = false;

function ac() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.16, when = 0, slideTo = null) {
  if (muted) return;
  const a = ac(), t = a.currentTime + when;
  const osc = a.createOscillator(), g = a.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(a.destination);
  osc.start(t); osc.stop(t + dur + 0.02);
}

function snap() {
  if (muted) return;
  const a = ac(), t = a.currentTime;
  const len = a.sampleRate * 0.07;
  const buf = a.createBuffer(1, len, a.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = a.createBufferSource(); src.buffer = buf;
  const filter = a.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = 2400;
  const g = a.createGain(); g.gain.value = 0.5;
  src.connect(filter).connect(g).connect(a.destination);
  src.start(t);
}

export const sfx = {
  deal() { snap(); },
  play() { snap(); tone(520, 0.12, 'triangle', 0.12, 0.02, 780); },
  hit(big) { tone(big ? 90 : 130, 0.28, 'sine', 0.34, 0, 45); snap(); },
  counter() { tone(880, 0.14, 'square', 0.07); tone(1320, 0.2, 'square', 0.07, 0.07); },
  combo(n) { [523, 659, 784, 1047].slice(0, 2 + n).forEach((f, i) => tone(f, 0.22, 'triangle', 0.15, i * 0.07)); },
  heal() { tone(392, 0.3, 'sine', 0.14, 0, 587); tone(587, 0.34, 'sine', 0.12, 0.1, 784); },
  denied() { tone(180, 0.16, 'sawtooth', 0.08, 0, 130); },
  turn() { tone(440, 0.14, 'triangle', 0.1); tone(660, 0.18, 'triangle', 0.1, 0.09); },
  win() { [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, 0.5, 'triangle', 0.17, i * 0.12)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.55, 'sine', 0.17, i * 0.2)); },
  toggleMute() { muted = !muted; return muted; },
  get muted() { return muted; },
};
