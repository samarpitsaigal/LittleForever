let audioCtx = null;
let lastTick = 0;

function getCtx() {
  if (typeof window === 'undefined') return null;
  if (!audioCtx || audioCtx.state === 'closed') {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    audioCtx = new AudioCtx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function tone(freq, { duration = 0.12, type = 'sine', gain = 0.05, when = 0, glide = 0 } = {}) {
  const ctx = getCtx();
  if (!ctx) return;
  const t0 = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (glide) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq * glide), t0 + duration);
  }

  amp.gain.setValueAtTime(0.0001, t0);
  amp.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

  osc.connect(amp);
  amp.connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + duration + 0.05);
}

export function playTick() {
  const now = Date.now();
  if (now - lastTick < 45) return;
  lastTick = now;
  tone(1180, { duration: 0.045, type: 'sine', gain: 0.02 });
}

export function playPop() {
  tone(520, { duration: 0.1, type: 'triangle', gain: 0.05, glide: 1.9 });
}

export function playClick() {
  tone(660, { duration: 0.07, type: 'sine', gain: 0.045 });
  tone(990, { duration: 0.06, type: 'sine', gain: 0.03, when: 0.05 });
}

export function playChime() {
  [523.25, 659.25, 783.99].forEach((freq, i) => {
    tone(freq, { duration: 0.45, type: 'sine', gain: 0.045, when: i * 0.075 });
  });
}
