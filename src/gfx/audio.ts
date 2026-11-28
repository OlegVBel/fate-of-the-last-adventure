/** Tiny procedural sound effects (WebAudio) — no audio files needed. */
let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let muted = false;

function ac(): AudioContext | null {
  if (muted) return null;
  try {
    if (!ctx) {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.22;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(freq: number, dur: number, type: OscillatorType = 'square', vol = 1, slideTo?: number, delay = 0): void {
  const a = ac();
  if (!a || !master) return;
  const t = a.currentTime + delay;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + dur + 0.02);
}

function noise(dur: number, vol = 1, hp = 800, delay = 0): void {
  const a = ac();
  if (!a || !master) return;
  const t = a.currentTime + delay;
  const buf = a.createBuffer(1, Math.ceil(a.sampleRate * dur), a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const src = a.createBufferSource();
  src.buffer = buf;
  const f = a.createBiquadFilter();
  f.type = 'highpass';
  f.frequency.value = hp;
  const g = a.createGain();
  g.gain.value = vol;
  src.connect(f).connect(g).connect(master);
  src.start(t);
}

export const sfx = {
  click: () => tone(520, 0.05, 'square', 0.35),
  hover: () => tone(880, 0.025, 'sine', 0.15),
  roll: () => { for (let i = 0; i < 5; i++) noise(0.03, 0.5, 2500, i * 0.06 + Math.random() * 0.02); },
  land: () => { noise(0.04, 0.6, 1500); tone(180, 0.06, 'triangle', 0.5); },
  lock: () => tone(700, 0.05, 'triangle', 0.4, 900),
  hit: () => { noise(0.1, 0.9, 500); tone(160, 0.12, 'sawtooth', 0.5, 60); },
  bigHit: () => { noise(0.2, 1, 200); tone(110, 0.25, 'sawtooth', 0.7, 40); },
  block: () => { tone(900, 0.05, 'square', 0.3); tone(1300, 0.08, 'triangle', 0.3, 800, 0.03); },
  heal: () => { tone(520, 0.1, 'sine', 0.5); tone(780, 0.14, 'sine', 0.5, undefined, 0.08); },
  poison: () => tone(300, 0.18, 'sawtooth', 0.3, 140),
  burn: () => noise(0.22, 0.6, 1200),
  mana: () => { tone(900, 0.08, 'sine', 0.4, 1400); tone(1400, 0.1, 'sine', 0.3, 1800, 0.06); },
  coin: () => { tone(1200, 0.05, 'square', 0.3); tone(1700, 0.1, 'square', 0.3, undefined, 0.05); },
  combo: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.1, 'square', 0.35, undefined, i * 0.06)),
  debuff: () => tone(400, 0.25, 'triangle', 0.4, 150),
  death: () => { noise(0.3, 0.7, 300); tone(300, 0.35, 'sawtooth', 0.4, 50); },
  win: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.16, 'square', 0.4, undefined, i * 0.1)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.3, 'triangle', 0.5, undefined, i * 0.18)),
  buy: () => { tone(1000, 0.06, 'square', 0.3); tone(1500, 0.12, 'square', 0.3, undefined, 0.06); },
  deny: () => tone(160, 0.15, 'square', 0.35),
  step: () => tone(260, 0.08, 'triangle', 0.4, 380),
};

export function setMuted(m: boolean): void {
  muted = m;
  if (master) master.gain.value = m ? 0 : 0.22;
}

export const isMuted = () => muted;
