// @vitest-environment jsdom
import React from 'react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import bank from '../assets/question_bank.json';
import { attemptScore, challengeKey, difficultyUnlocked, newAttempt } from '../src/utils/challenges';
import { stations } from '../src/data/stations';
import { MODES } from '../src/utils/levels';
import { Level } from '../src/pages/Level';
import { Station } from '../src/pages/Station';
import type { Attempt, Attempts } from '../src/utils/challenges';
import type { Progress } from '../src/types/game';
import { masteryRequired, masteryScore } from '../src/utils/challenges';
import { ForgeGuide } from '../src/components/ForgeGuide';
import guide from '../assets/forge_guide.json';
import { questionContent } from '../src/utils/content';
import { questionHint } from '../src/utils/hints';
import userEvent from '@testing-library/user-event';

const state = vi.hoisted(() => ({ storySeen: [] as string[], completeStory: vi.fn(), equipped: {} as any, gender: 'female' as const, avatarId: 'blue' as const, playerName: 'Learner', guideCompleted: undefined as boolean | undefined, completeGuide: vi.fn(), attempts: {} as Attempts, progress: {} as Progress, startLevel: vi.fn(), saveAttempt: vi.fn(), settings: { language: 'en' }, t: (key: string) => key === 'normal' ? 'Medium' : key, go: vi.fn(), sfx: vi.fn() }));
vi.mock('../src/contexts/GameContext', () => ({ useGame: () => state }));
vi.mock('../src/components/ResourceHud', () => ({ ResourceHud: () => null }));
beforeEach(() => {
  state.storySeen=[]; state.completeStory.mockReset(); state.completeStory.mockImplementation((id:string)=>{state.storySeen=[...new Set([...state.storySeen,id])];});
  state.attempts = {}; state.progress = {}; state.settings.language = 'en'; state.startLevel.mockReset();
  state.guideCompleted = undefined;
  state.completeGuide.mockReset();
  state.completeGuide.mockImplementation(() => { state.guideCompleted = true; });
  state.saveAttempt.mockClear();
  state.saveAttempt.mockImplementation((a: Attempt) => { const key = challengeKey(a.stationId, a.mode); state.attempts[key] = a; if (a.finished) state.progress[key] = Math.max(state.progress[key] ?? 0, attemptScore(a)); });
});
afterEach(cleanup);

test('every source question has bilingual guidance matched to its task without worked answers', () => {
  const skills = new Map<string, string>();
  let count = 0;
  for (const station of Object.values(bank)) for (const questions of Object.values(station)) for (const q of questions) {
    for (const fil of [false, true]) {
      const text = questionHint(q, fil);
      const target = (fil ? q.fil : q.en).split('. ').at(-1)!;
      expect(text).toContain(target);
      const guidance = text.slice(text.indexOf(target) + target.length);
      expect(guidance.length).toBeGreaterThan(40);
      expect(guidance).not.toMatch(/[0-9=]/);
      expect(text).not.toContain('What are we trying to find in this story?');
    }
    skills.set(q.skill, questionHint(q, false).split('? ').at(-1)!);
    count++;
  }
  expect(count).toBe(1500);
  expect(new Set(skills.values()).size).toBe(15);
});

test('new students enter actual questions after an unscored mode discussion, without a tutorial offer', () => {
  state.guideCompleted = false;
  render(<Level stationId="home" mode="easy" index={0} boost={false} />);
  expect(screen.queryByRole('button',{name:'Start Forge tutorial'})).toBeNull();
  expect(state.saveAttempt).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button',{name:'Continue to questions'}));
  expect(state.completeStory).toHaveBeenCalledWith('home:mode:easy');
  const attempt=state.attempts[challengeKey('home','easy')];
  expect(screen.getByText(attempt.questions[0].en)).toBeTruthy();
  for (const q of attempt.questions) expect(bank.home.easy.some(source=>source.id===q.id && source.en===q.en)).toBe(true);
  expect(attempt.answers).toHaveLength(0);
  expect(state.progress).toEqual({});
});

for (const fil of [false,true]) test(`returning ${fil?'Tagalog':'English'} students skip a viewed mode discussion`, () => {
  state.settings.language=fil?'fil':'en'; state.storySeen=['home:mode:easy'];
  const attempt=newAttempt('home','easy'); state.attempts[challengeKey('home','easy')]=attempt;
  render(<Level stationId="home" mode="easy" index={0} boost={false}/>);
  expect(screen.queryByRole('region',{name:fil?'Kuwento':'Story conversation'})).toBeNull();
  expect(screen.getByText(questionContent(attempt.questions[0],fil).text)).toBeTruthy();
  expect(state.attempts[challengeKey('home','easy')].id).toBe(attempt.id);
});

test('mastering the final mode opens an unscored completion conversation and returns to map', () => {
  state.progress[challengeKey('home','easy')]=3; state.progress[challengeKey('home','normal')]=3;
  const attempt=newAttempt('home','hard');
  attempt.answers=attempt.questions.slice(0,4).map(q=>({questionId:q.id,selected:q.answer,correct:true}));
  state.attempts[challengeKey('home','hard')]=attempt;
  render(<Level stationId="home" mode="hard" index={0} boost={false}/>);
  const q=attempt.questions[4];
  fireEvent.click(screen.getByRole('button',{name:`${'ABCD'[q.answer]}: ${q.options[q.answer]}`}));
  fireEvent.click(screen.getByRole('button',{name:'Submit answer'}));
  fireEvent.click(screen.getByRole('button',{name:'See results'}));
  expect(screen.getByRole('region',{name:'Story conversation'})).toBeTruthy();
  expect(state.attempts[challengeKey('home','hard')].answers).toHaveLength(5);
  fireEvent.click(screen.getByRole('button',{name:'Next',exact:true}));
  fireEvent.click(screen.getByRole('button',{name:'Say this'}));
  fireEvent.click(screen.getByRole('button',{name:'Return to map'}));
  expect(state.storySeen).toContain('home:completion');
  expect(state.go).toHaveBeenCalledWith({name:'map'});
  expect(state.attempts[challengeKey('home','hard')].answers).toHaveLength(5);
});

test('selection and open hint survive instant language switching until keyboard submission', async () => {
  const key = challengeKey('home', 'hard');
  const attempt = newAttempt('home', 'hard');
  attempt.questions = [bank.home.hard[2], ...bank.home.hard.slice(5, 9)];
  state.attempts[key] = attempt;
  const view = render(<Level stationId="home" mode="hard" index={0} boost={false} />);
  fireEvent.click(screen.getByRole('button', {name:'Continue to questions'}));
  const q = attempt.questions[0];
  const choiceName = (fil: boolean) => `${'ABCD'[q.answer]}: ${questionContent(q,fil).options[q.answer]}`;
  fireEvent.click(screen.getByRole('button', {name:choiceName(false)}));
  expect(state.attempts[key].answers).toHaveLength(0);
  expect(screen.queryByRole('region', {name:"Forge's Hint"})).toBeNull();
  fireEvent.click(screen.getByRole('button', {name:'Hint',exact:true}));
  expect(screen.getByText(questionHint(q,false))).toBeTruthy();
  state.settings.language='fil';
  view.rerender(<Level stationId="home" mode="hard" index={0} boost={false} />);
  expect(screen.getByText(q.fil)).toBeTruthy();
  expect(screen.getByText(questionHint(q,true))).toBeTruthy();
  expect(screen.queryByText(questionHint(q,false))).toBeNull();
  expect(screen.getByRole('button',{name:choiceName(true)}).getAttribute('aria-pressed')).toBe('true');
  expect(state.attempts[key].id).toBe(attempt.id);
  expect(state.attempts[key].answers).toHaveLength(0);
  state.settings.language='en';
  view.rerender(<Level stationId="home" mode="hard" index={0} boost={false} />);
  expect(screen.getByText(q.en)).toBeTruthy();
  const choice = screen.getByRole('button',{name:choiceName(false)});
  expect(choice.getAttribute('aria-pressed')).toBe('true');
  expect(choice.className).toContain('rounded-md');
  expect(choice.className).toContain('border-black');
  fireEvent.click(screen.getByRole('button',{name:'Hide hint'}));
  expect(screen.queryByText(questionHint(q,false))).toBeNull();
  const submit = screen.getByRole('button',{name:'Submit answer'});
  submit.focus(); await userEvent.keyboard('{Enter}');
  fireEvent.click(submit);
  expect(state.attempts[key].answers).toHaveLength(1);
  expect(state.attempts[key].answers[0].correct).toBe(true);
  fireEvent.click(screen.getByRole('button', {name:'Hint',exact:true}));
  expect(screen.getByText(questionHint(q,false))).toBeTruthy();
  fireEvent.click(screen.getByRole('button', {name:'Next question'}));
  expect(screen.queryByRole('region', {name:"Forge's Hint"})).toBeNull();
  fireEvent.click(screen.getByRole('button', {name:'Hint',exact:true}));
  expect(screen.getByText(questionHint(attempt.questions[1],false))).toBeTruthy();
});

test('submitted questions never repeat across the full 100-question progression', () => {
  for (const station of stations) for (const mode of MODES) {
    const used: string[] = [];
    let previous: Attempt | undefined;
    for (let i = 0; i < 20; i++) {
      const attempt = newAttempt(station.id, mode, previous, used);
      expect(attempt.questions).toHaveLength(5);
      for (const q of attempt.questions) {
        expect(used).not.toContain(q.id);
        const original = bank[station.id][mode].find(o => o.id === q.id)!;
        expect(q.options).toEqual(original.options);
        expect(q.answer).toEqual(original.answer);
        used.push(q.id);
      }
      previous = attempt;
    }
    expect(new Set(used).size).toBe(100);
    expect(newAttempt(station.id, mode, previous, used).questions).toHaveLength(0);
  }
});

test('60% mastery rounds up for short final sets', () => {
  for (let total = 1; total <= 5; total++) for (let correct = 0; correct <= total; correct++) {
    const attempt = newAttempt('home', 'easy');
    attempt.questions = attempt.questions.slice(0, total);
    attempt.answers = attempt.questions.map((q, i) => ({ questionId: q.id, selected: 0, correct: i < correct }));
    expect(masteryScore(attempt) >= 3).toBe(correct >= masteryRequired(total));
  }
});

test('Forge guide waits for learner responses, gives feedback, and completes once', () => {
  const done = vi.fn(); render(<ForgeGuide onComplete={done} />);
  for (let i = 0; i < guide.steps.length; i++) {
    const step = guide.steps[i];
    if (step.answer >= 0) {
      fireEvent.click(screen.getByRole('button', { name: step.options[(step.answer + 1) % step.options.length] }));
      expect(screen.getByText(step.retry!)).toBeTruthy();
      fireEvent.click(screen.getByRole('button', { name: step.options[step.answer] }));
      expect(screen.getByText(step.feedback!)).toBeTruthy();
    }
    fireEvent.click(screen.getByRole('button', { name: i + 1 === guide.steps.length ? 'Continue to questions' : 'Continue', exact: true }));
  }
  expect(done).toHaveBeenCalledTimes(1);
});

test('all 15 banks contain 100 distinct bilingual questions with valid unique options', () => {
  const ids = new Set();
  for (const station of stations) for (const mode of MODES) {
    const questions = bank[station.id][mode];
    expect(questions).toHaveLength(100);
    expect(new Set(questions.map(q => q.en)).size).toBe(100);
    expect(new Set(questions.map(q => q.fil)).size).toBe(100);
    for (const q of questions) { expect(ids.has(q.id)).toBe(false); ids.add(q.id); expect(new Set(q.options).size).toBe(4); expect(q.answer).toBeGreaterThanOrEqual(0); expect(q.answer).toBeLessThan(4); expect(q.explanation.length).toBeGreaterThan(0); }
  }
  expect(ids.size).toBe(1500);
});

for (const station of stations) for (const mode of MODES) {
  test(`${station.id}/${mode}: sampling, retry freshness, and station-specific unlock threshold`, () => {
    const first = newAttempt(station.id, mode), retry = newAttempt(station.id, mode, first);
    expect(new Set(first.questions.map(q => q.id)).size).toBe(5);
    expect(retry.questions.some(q => first.questions.some(old => old.id === q.id))).toBe(false);
    for (const q of first.questions) { const original = bank[station.id][mode].find(o => o.id === q.id)!; expect(q.options[q.answer]).toBe(original.options[original.answer]); }
    for (const score of [0, 1, 2, 3, 4, 5]) {
      const p = { [challengeKey(station.id, 'easy')]: score, [challengeKey(station.id, 'normal')]: score };
      expect(difficultyUnlocked(p, station.id, 'easy')).toBe(true);
      expect(difficultyUnlocked(p, station.id, 'normal')).toBe(score >= 3);
      expect(difficultyUnlocked(p, station.id, 'hard')).toBe(score >= 3);
      const other = stations.find(s => s.id !== station.id)!;
      expect(difficultyUnlocked(p, other.id, 'normal')).toBe(false);
    }
  });
  for (const targetScore of [0, 2, 3, 5]) test(`${station.id}/${mode}: complete five questions with ${targetScore} stars`, () => {
    const key = challengeKey(station.id, mode);
    render(<Level stationId={station.id} mode={mode} index={0} boost={false} />);
    expect(screen.queryByRole('group', {name:'Answer choices'})).toBeNull();
    fireEvent.click(screen.getByRole('button', {name:'Continue to questions'}));
    const ids: string[] = [];
    for (let i = 0; i < 5; i++) {
      const q = state.attempts[key].questions[i]; ids.push(q.id);
      const correct = i < targetScore;
      const selected = correct ? q.answer : (q.answer + 1) % 4;
      fireEvent.click(screen.getByRole('button', { name: `${'ABCD'[selected]}: ${q.options[selected]}` }));
      fireEvent.click(screen.getByRole('button', { name: 'Submit answer' }));
      const answerButtons = screen.getAllByRole('button').filter(b => /^[ABCD]:/.test(b.getAttribute('aria-label') ?? ''));
      expect(answerButtons.every(b => (b as HTMLButtonElement).disabled)).toBe(true);
      expect(state.attempts[key].answers).toHaveLength(i + 1);
      expect(screen.getByText(correct ? 'Correct! +1 star' : 'Incorrect. No star for this question.')).toBeTruthy();
      fireEvent.click(screen.getByRole('button', { name: i === 4 ? 'See results' : 'Next question' }));
    }
    expect(new Set(ids).size).toBe(5);
    expect(screen.getByText(`Correct: ${targetScore} · Incorrect: ${5 - targetScore}`)).toBeTruthy();
    expect(state.attempts[key].finished).toBe(true);
    expect(attemptScore(state.attempts[key])).toBe(targetScore);
    expect(!!screen.queryByRole('button', { name: 'Continue' })).toBe(targetScore >= 3);
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(state.startLevel).toHaveBeenCalledWith(station.id, mode, 0, false);
  });
}

test('difficulty cards replace numbered levels; bilingual questions and incomplete attempt resume', () => {
  const a = newAttempt('home', 'easy');
  a.answers.push({ questionId: a.questions[0].id, selected: a.questions[0].answer, correct: true });
  state.attempts[challengeKey('home', 'easy')] = a;
  state.storySeen=["home:intro"];
  render(<Station stationId="home" />);
  expect(screen.getByRole('button', { name: /^Medium/ }).hasAttribute('disabled')).toBe(true);
  expect(screen.getByRole('button', { name: /Resume/ })).toBeTruthy();
  cleanup(); state.settings.language = 'fil';
  render(<Level stationId="home" mode="easy" index={0} boost={false} />);
  expect(screen.getByText('Tanong 2/5')).toBeTruthy();
  expect(screen.getByText(a.questions[1].fil)).toBeTruthy();
});
