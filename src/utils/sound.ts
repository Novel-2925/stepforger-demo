let ctx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const AC =
    window.AudioContext ||
    (window as unknown as {webkitAudioContext?: typeof AudioContext;}).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

export function playTone(
freq: number,
duration: number,
volume: number,
type: OscillatorType = 'square',
delay = 0)
: void {
  const c = getCtx();
  if (!c || c.state !== 'running' || volume <= 0) return;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  const t0 = c.currentTime + delay;
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, volume * 0.12), t0 + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  osc.connect(gain).connect(c.destination);
  osc.start(t0);
  osc.stop(t0 + duration + 0.02);
}

export function unlockAudio(): void {
  getCtx();
}

export type Sfx = 'tap' | 'correct' | 'wrong' | 'win' | 'lose' | 'coin' | 'click';

const TILE_NOTES = [262, 294, 330, 392, 440, 523, 587, 659, 784, 880, 988, 1047, 1175, 1319, 1568];

export function playSfx(name: Sfx, volume: number, tile = 0): void {
  switch (name) {
    case 'tap':
      playTone(TILE_NOTES[tile % TILE_NOTES.length], 0.22, volume, 'triangle');
      break;
    case 'correct':
      playTone(TILE_NOTES[tile % TILE_NOTES.length], 0.16, volume, 'square');
      break;
    case 'wrong':
      playTone(180, 0.25, volume, 'sawtooth');
      playTone(130, 0.3, volume, 'sawtooth', 0.1);
      break;
    case 'win':
      [523, 659, 784, 1047].forEach((f, i) => playTone(f, 0.2, volume, 'square', i * 0.1));
      break;
    case 'lose':
      [392, 330, 262].forEach((f, i) => playTone(f, 0.25, volume, 'triangle', i * 0.14));
      break;
    case 'coin':
      playTone(988, 0.08, volume, 'square');
      playTone(1319, 0.18, volume, 'square', 0.07);
      break;
    case 'click':
      playTone(660, 0.05, volume * 0.6, 'square');
      break;
  }
}