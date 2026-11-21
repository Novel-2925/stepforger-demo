import { expect, test } from 'vitest';
import fs from 'node:fs';
import bank from '../assets/question_bank.json';
import stories from '../assets/tutorials.json';
import guide from '../assets/forge_guide.json';
import report from '../docs/content-import-report.json';
import { questionContent } from '../src/utils/content';

test('saved attempts resolve new translations by ID while retaining their option order',()=>{
  const source=bank.home.hard[2];
  const legacy={...source,fil:source.en,explanationFil:source.explanation,optionsFil:undefined,
    options:[...source.options].reverse(),answer:3-source.answer};
  const display=questionContent(legacy,true);
  expect(display.text).toBe(source.fil);
  expect(display.explanation).toBe(source.explanationFil);
  expect(display.options).toEqual([...source.optionsFil].reverse());
  expect(display.options[legacy.answer]).toBe(source.optionsFil[source.answer]);
});

test('all 1500 bilingual questions retain numbers, mathematical symbols, options and answer positions', () => {
  const numbers = (text: string) => text.match(/\d+(?:,\d{3})*/g) ?? [];
  let count=0;
  for (const station of Object.values(bank)) for (const questions of Object.values(station)) for (const q of questions) {
    expect(q.fil).not.toBe(q.en);
    expect(numbers(q.fil)).toEqual(numbers(q.en));
    expect(q.optionsFil).toHaveLength(4);
    q.options.forEach((option,i)=>expect(numbers(q.optionsFil[i])).toEqual(numbers(option)));
    expect(numbers(q.explanationFil)).toEqual(numbers(q.explanation));
    expect(q.explanationFil.match(/[+×÷−=]/g)).toEqual(q.explanation.match(/[+×÷−=]/g));
    expect(q.answer).toBeGreaterThanOrEqual(0); expect(q.answer).toBeLessThan(4);
    count++;
  }
  expect(count).toBe(1500);
  for (const story of Object.values(stories)) {
    expect(story.tagalog.scenario).not.toBe(story.scenario);
    for (const text of [story.tagalog.scenario,story.tagalog.objective,story.tagalog.opening,story.tagalog.forge,story.tagalog.completion,...Object.values(story.tagalog.modes),...story.tagalog.dialogue.map(d=>d.text)]) expect(text.trim().length).toBeGreaterThan(0);
    expect(story.tagalog.dialogue.length).toBe(story.dialogue.length);
  }
  guide.steps.forEach((step,i)=>{
    expect(guide.tagalog.steps[i].answer).toBe(step.answer);
    expect(guide.tagalog.steps[i].options).toHaveLength(step.options.length);
    expect(numbers(guide.tagalog.steps[i].text)).toEqual(numbers(step.text));
  });
});

test('all imported problems and A–D choices match their source sections verbatim', () => {
  const source = fs.readFileSync('docs/content-source/questions.txt', 'utf8').replaceAll('\r\n', '\n');
  let count = 0;
  for (const station of Object.values(bank)) for (const questions of Object.values(station)) {
    for (const q of questions) {
      const section = source.slice(source.indexOf(q.sourceSection)).split(/\n(?:Home|School|Barangay Hall|Church|Libuacan) Station —/)[0];
      const block = [`${q.sourceNumber}. ${q.en}`, ...q.options.map((o, i) => `${'ABCD'[i]}. ${o}`)].join('\n');
      expect(section).toContain(block);
      count++;
    }
  }
  expect(count).toBe(1500);
  expect(report.found).toBe(1500);
  expect(report.imported).toBe(1500);
  expect(report.issues).toEqual([]);
});

test('the connected story and all fifteen mode introductions use the source passages', () => {
  const source = fs.readFileSync('docs/content-source/story.txt', 'utf8');
  const order = ['home', 'school', 'barangay', 'church', 'libuacan'] as const;
  order.forEach((id, index) => {
    const story = stories[id];
    expect(story.nextStation).toBe(order[index + 1] ?? null);
    for (const passage of [story.scenario, story.opening, story.forge, story.completion, ...Object.values(story.modes), ...story.dialogue.map(d => d.text)]) expect(source).toContain(passage);
  });
  for (const step of guide.steps) {
    expect(source).toContain(step.text);
    for (const option of step.options) expect(source).toContain(option);
    if (step.feedback) expect(source).toContain(step.feedback);
    if (step.retry) expect(source).toContain(step.retry);
  }
});
