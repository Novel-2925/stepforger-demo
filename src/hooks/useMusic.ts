import { useEffect } from 'react';
import { playTone, unlockAudio } from '../utils/sound';

const MELODY = [523, 0, 659, 784, 0, 659, 587, 0, 523, 0, 440, 523, 0, 587, 659, 0];
const BASS = [131, 131, 165, 196];

export function useMusic(enabled: boolean, volume: number): void {
  useEffect(() => {
    const unlock = () => unlockAudio();
    window.addEventListener('pointerdown', unlock, { once: true });
    return () => window.removeEventListener('pointerdown', unlock);
  }, []);

  useEffect(() => {
    if (!enabled || volume <= 0) return;
    let step = 0;
    const id = window.setInterval(() => {
      const note = MELODY[step % MELODY.length];
      if (note) playTone(note, 0.28, volume * 0.35, 'triangle');
      if (step % 4 === 0) playTone(BASS[step / 4 % BASS.length], 0.5, volume * 0.3, 'sine');
      step += 1;
    }, 300);
    return () => window.clearInterval(id);
  }, [enabled, volume]);
}