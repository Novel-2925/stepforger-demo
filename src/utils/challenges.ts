import bank from '../../assets/question_bank.json';
import type { Mode, Progress, StationId } from '../types/game';

export interface Question { id: string; en: string; fil: string; options: string[]; optionsFil?: string[]; answer: number; explanation: string; explanationFil?: string }
export interface Answer { questionId: string; selected: number; correct: boolean }
export interface Attempt { id: string; stationId: StationId; mode: Mode; questions: Question[]; answers: Answer[]; finished: boolean; startedAt: number }
export type Attempts = Record<string, Attempt>;
export const challengeKey = (station: StationId, mode: Mode) => `${station}:${mode}:100`;
export const masteryRequired = (total: number) => Math.ceil(total * .6);
export const masteryScore = (attempt: Attempt) => attempt.questions.length ? Math.floor(5 * attemptScore(attempt) / attempt.questions.length) : 0;
export function difficultyUnlocked(progress: Progress, station: StationId, mode: Mode) {
  const previous = mode === 'hard' ? 'normal' : 'easy';
  return mode === 'easy' || (progress[challengeKey(station, previous)] ?? 0) >= 3;
}
export const hasUnanswered = (station: StationId, mode: Mode, ids: string[]) => bank[station][mode].some(q => !ids.includes(q.id));
export function newAttempt(stationId: StationId, mode: Mode, previous?: Attempt, answeredQuestionIds: string[] = []): Attempt {
  const used = new Set([...answeredQuestionIds, ...(previous?.questions.map(q => q.id) ?? [])]);
  const questions = (bank[stationId][mode] as Question[]).filter(q => !used.has(q.id)).map(q => ({ ...q, options: [...q.options] }));
  for (let i = questions.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [questions[i], questions[j]] = [questions[j], questions[i]]; }
  // Source A–D option order is preserved along with the imported key.
  const startedAt = Math.max(Date.now(), (previous?.startedAt ?? 0) + 1);
  return { id: `${startedAt}-${Math.random()}`, stationId, mode, questions: questions.slice(0, 5), answers: [], finished: false, startedAt };
}
export const attemptScore = (attempt: Attempt) => attempt.answers.filter(a => a.correct).length;
