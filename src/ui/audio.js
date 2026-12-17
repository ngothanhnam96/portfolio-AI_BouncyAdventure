// Every sound is synthesised with WebAudio: no audio files.

let ctx = null;
let muted = false;

export function setMuted(value) {
  muted = Boolean(value);
}

export function isMuted() {
  return muted;
}

function ac() {
  if (muted) return null;
  try {
    ctx ??= new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(freq, dur, { type = "sine", vol = 0.12, slide = 0, delay = 0 } = {}) {
  const a = ac();
  if (!a) return;
  const t = a.currentTime + delay;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}

function noise(dur, { vol = 0.12, freq = 800, delay = 0 } = {}) {
  const a = ac();
  if (!a) return;
  const t = a.currentTime + delay;
  const buf = a.createBuffer(1, Math.max(1, Math.floor(a.sampleRate * dur)), a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const src = a.createBufferSource();
  src.buffer = buf;
  const f = a.createBiquadFilter();
  f.type = "lowpass";
  f.frequency.value = freq;
  const g = a.createGain();
  g.gain.value = vol;
  src.connect(f).connect(g).connect(a.destination);
  src.start(t);
}

export const sfx = {
  jump: () => tone(330, 0.16, { type: "square", vol: 0.05, slide: 260 }),
  bounce: (impact = 500) => tone(180 + impact / 6, 0.12, { type: "sine", vol: 0.08, slide: 120 }),
  land: (impact = 300, form = "normal") => (form === "stone" ? noise(0.18, { vol: 0.2, freq: 300 }) : tone(140, 0.08, { vol: 0.06, slide: -40 })),
  pad: () => { tone(110, 0.3, { type: "triangle", vol: 0.16, slide: 60 }); noise(0.15, { vol: 0.08, freq: 500 }); },
  seed: () => { tone(880, 0.08, { type: "triangle", vol: 0.07 }); tone(1320, 0.1, { type: "triangle", vol: 0.06, delay: 0.05 }); },
  secret: () => [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.18, { type: "triangle", vol: 0.08, delay: i * 0.07 })),
  form: () => { tone(400, 0.25, { type: "sawtooth", vol: 0.04, slide: 500 }); tone(800, 0.2, { type: "sine", vol: 0.05, delay: 0.1 }); },
  checkpoint: () => [392, 523, 659].forEach((f, i) => tone(f, 0.14, { type: "triangle", vol: 0.07, delay: i * 0.06 })),
  break: () => noise(0.3, { vol: 0.22, freq: 900 }),
  thud: () => noise(0.12, { vol: 0.08, freq: 250 }),
  death: () => { tone(300, 0.4, { type: "square", vol: 0.06, slide: -240 }); noise(0.2, { vol: 0.08, freq: 600 }); },
  finish: () => [523, 659, 784, 1046, 784, 1046].forEach((f, i) => tone(f, 0.2, { type: "triangle", vol: 0.08, delay: i * 0.1 })),
  click: () => tone(600, 0.05, { type: "square", vol: 0.03 }),
};
