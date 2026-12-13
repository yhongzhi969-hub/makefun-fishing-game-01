// Tiny synthesised sound effects (WebAudio only, no audio files).
// Every sound is built from oscillators and filtered noise at play time.
let ctx = null;
let muted = false;

function audio() {
  if (ctx === null) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

export function unlockAudio() {
  audio();
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}

function tone(freq0, freq1, dur, type, gain) {
  if (muted) return;
  const ac = audio();
  if (!ac) return;
  const t = ac.currentTime;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq0, t);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, freq1), t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function noise(dur, filterFreq, gain) {
  if (muted) return;
  const ac = audio();
  if (!ac) return;
  const t = ac.currentTime;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq;
  const g = ac.createGain();
  g.gain.value = gain;
  src.connect(filter).connect(g).connect(ac.destination);
  src.start(t);
}

export const sfx = {
  cast() { noise(0.18, 2400, 0.12); tone(520, 240, 0.18, 'sine', 0.08); },
  splash() { noise(0.35, 900, 0.25); tone(300, 90, 0.25, 'sine', 0.1); },
  nibble() { tone(880, 660, 0.09, 'sine', 0.09); },
  bite() { tone(1180, 1180, 0.08, 'square', 0.1); tone(1560, 1560, 0.1, 'square', 0.1); },
  reelTick() { tone(1900, 1500, 0.03, 'square', 0.04); },
  snap() { tone(220, 60, 0.3, 'sawtooth', 0.16); noise(0.15, 3000, 0.12); },
  escape() { tone(420, 140, 0.4, 'sine', 0.1); },
  buy() { tone(660, 660, 0.07, 'triangle', 0.12); tone(880, 880, 0.09, 'triangle', 0.12); },
  denied() { tone(180, 140, 0.16, 'square', 0.08); },
  catchFanfare() {
    [523, 659, 784, 1047].forEach((f, i) => {
      setTimeout(() => tone(f, f, 0.22, 'triangle', 0.14), i * 95);
    });
  },
  dayEnd() {
    [392, 494, 587, 784].forEach((f, i) => {
      setTimeout(() => tone(f, f, 0.4, 'sine', 0.1), i * 160);
    });
  },
};
