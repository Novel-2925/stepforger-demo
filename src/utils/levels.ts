import { challengeKey, difficultyUnlocked } from './challenges';
import type { Mode, Progress, StationId } from '../types/game';
import { stations } from '../data/stations';

export const MODES: Mode[] = ['easy', 'normal', 'hard'];
export const LEVELS_PER_MODE = 1;
export const LEVELS_PER_STATION = 3;
export const MODE_POINTS: Record<Mode, number> = { easy: 50, normal: 100, hard: 200 };
export const MODE_COLORS: Record<Mode, string> = { easy: '#02a35f', normal: '#335fff', hard: '#e5373a' };
export const ENERGY_COST = 6;
export const BASE_HEARTS = 3;
export const BOOST_HEARTS = 6;

const GRID: Record<Mode, number> = { easy: 3, normal: 4, hard: 5 };
const LENGTH: Record<Mode, number[]> = {
  easy: [3, 3, 4, 4, 5],
  normal: [4, 4, 5, 5, 6],
  hard: [5, 5, 6, 6, 7]
};
const SPEED: Record<Mode, number[]> = {
  easy: [650, 630, 610, 580, 550],
  normal: [560, 540, 510, 480, 450],
  hard: [460, 440, 410, 380, 350]
};

export interface LevelConfig {
  grid: number;
  length: number;
  speed: number;
  rounds: number;
}

export function getLevelConfig(mode: Mode, index: number): LevelConfig {
  return { grid: GRID[mode], length: LENGTH[mode][index], speed: SPEED[mode][index], rounds: 3 };
}

export function levelKey(stationId: StationId, mode: Mode, index: number): string {
  return `${stationId}:${mode}:${index}`;
}

function toSeq(mode: Mode, index: number): number {
  return MODES.indexOf(mode) * LEVELS_PER_MODE + index;
}

function fromSeq(i: number): {mode: Mode;index: number;} {
  return { mode: MODES[Math.floor(i / LEVELS_PER_MODE)], index: i % LEVELS_PER_MODE };
}

export function isLevelUnlocked(progress: Progress, stationId: StationId, mode: Mode, index: number): boolean {
  return index === 0 && difficultyUnlocked(progress, stationId, mode);
}

export function getNextLevel(mode: Mode, index: number): {mode: Mode;index: number;} | null {
  const i = toSeq(mode, index) + 1;
  return i >= LEVELS_PER_STATION ? null : fromSeq(i);
}

export function stationClearedCount(progress: Progress, stationId: StationId): number {
  return MODES.filter(mode => (progress[challengeKey(stationId, mode)] ?? 0) >= 3).length;
}

export function stationStars(progress: Progress, stationId: StationId): number {
  return MODES.reduce((sum, mode) => sum + (progress[challengeKey(stationId, mode)] ?? 0), 0);
}

export function isStationUnlocked(progress: Progress, stationIndex: number): boolean {
  if (stationIndex === 0) return true;
  return stationClearedCount(progress, stations[stationIndex - 1].id) >= 3 || Object.keys(progress).filter(k => k.startsWith(stations[stationIndex - 1].id + ':') && !k.endsWith(':100') && progress[k] > 0).length >= 5;
}

export function starsFor(hearts: number, maxHearts: number): number {
  if (hearts >= maxHearts) return 3;
  if (hearts >= Math.ceil(maxHearts / 2)) return 2;
  return 1;
}