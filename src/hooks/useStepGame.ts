import { useCallback, useEffect, useRef, useState } from 'react';
import type { Sfx } from '../utils/sound';

export type StepPhase = 'ready' | 'showing' | 'input' | 'roundClear' | 'won' | 'lost';

interface StepGameOptions {
  gridSize: number;
  baseLength: number;
  growth: number;
  speed: number;
  rounds: number;
  maxHearts: number;
  onSfx: (name: Sfx, tile?: number) => void;
}

function makeSequence(tileCount: number, length: number): number[] {
  const seq: number[] = [];
  while (seq.length < length) {
    const next = Math.floor(Math.random() * tileCount);
    if (next !== seq[seq.length - 1]) seq.push(next);
  }
  return seq;
}

export function useStepGame(opts: StepGameOptions) {
  const { gridSize, baseLength, growth, speed, rounds, maxHearts, onSfx } = opts;
  const [phase, setPhase] = useState<StepPhase>('ready');
  const [round, setRound] = useState(0);
  const [sequence, setSequence] = useState<number[]>([]);
  const [inputIndex, setInputIndex] = useState(0);
  const [hearts, setHearts] = useState(maxHearts);
  const [lit, setLit] = useState<number | null>(null);
  const [wrongTile, setWrongTile] = useState<number | null>(null);
  const [hintTile, setHintTile] = useState<number | null>(null);
  const [mistake, setMistake] = useState(false);
  const timers = useRef<number[]>([]);
  const sfxRef = useRef(onSfx);
  sfxRef.current = onSfx;

  const clearTimers = () => {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
  };
  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  };

  useEffect(() => clearTimers, []);

  const playSequence = useCallback(
    (seq: number[]) => {
      clearTimers();
      setPhase('showing');
      setInputIndex(0);
      setHintTile(null);
      const lead = 600;
      seq.forEach((tile, i) => {
        later(() => {
          setLit(tile);
          sfxRef.current('tap', tile);
        }, lead + i * speed);
        later(() => setLit(null), lead + i * speed + speed * 0.6);
      });
      later(() => setPhase('input'), lead + seq.length * speed);
    },
    [speed]
  );

  const startRound = useCallback(
    (r: number) => {
      const seq = makeSequence(gridSize * gridSize, baseLength + r * growth);
      setRound(r);
      setSequence(seq);
      setMistake(false);
      playSequence(seq);
    },
    [gridSize, baseLength, growth, playSequence]
  );

  const start = useCallback(() => startRound(0), [startRound]);

  const tapTile = (tile: number) => {
    if (phase !== 'input') return;
    if (tile === sequence[inputIndex]) {
      sfxRef.current('correct', tile);
      setLit(tile);
      later(() => setLit((cur) => cur === tile ? null : cur), 180);
      setHintTile(null);
      const next = inputIndex + 1;
      if (next < sequence.length) {
        setInputIndex(next);
        return;
      }
      setInputIndex(next);
      if (round + 1 >= rounds) {
        setPhase('won');
      } else {
        setPhase('roundClear');
        later(() => startRound(round + 1), 1100);
      }
      return;
    }
    sfxRef.current('wrong');
    setWrongTile(tile);
    later(() => setWrongTile(null), 400);
    const remaining = hearts - 1;
    setHearts(remaining);
    setMistake(true);
    if (remaining <= 0) {
      clearTimers();
      setPhase('lost');
    } else {
      setPhase('showing');
      later(() => playSequence(sequence), 800);
    }
  };

  const revealHint = () => {
    if (phase !== 'input') return false;
    setHintTile(sequence[inputIndex]);
    return true;
  };

  return {
    phase,
    round,
    sequence,
    inputIndex,
    hearts,
    lit,
    wrongTile,
    hintTile,
    mistake,
    start,
    tapTile,
    revealHint
  };
}