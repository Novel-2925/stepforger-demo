import fs from 'node:fs';
import crypto from 'node:crypto';

const source = 'docs/content-source';
const lines = name => fs.readFileSync(`${source}/${name}.txt`, 'utf8').split(/\r?\n/).filter(Boolean);
const stationIds = { Home: 'home', School: 'school', 'Barangay Hall': 'barangay', Church: 'church', Libuacan: 'libuacan' };
const modes = { Easy: 'easy', Medium: 'normal', Hard: 'hard' };
const bank = {}, sections = [], issues = [], seen = new Map();
let section, phase, current;
for (const line of lines('questions')) {
  const heading = line.match(/^(Home|School|Barangay Hall|Church|Libuacan) Station — (Easy|Medium|Hard) Mode$/);
  if (heading) {
    section = { station: stationIds[heading[1]], mode: modes[heading[2]], heading: line, questions: [], keys: {}, solutions: {} };
    sections.push(section); phase = 'questions'; current = null; continue;
  }
  if (!section) continue;
  if (line === 'Answer Key') { phase = 'keys'; continue; }
  if (line === 'Worked Solutions (Teacher Review)') { phase = 'solutions'; continue; }
  if (phase === 'questions') {
    const q = line.match(/^(\d+)\. (.+)$/), option = line.match(/^([A-D])\. (.*)$/);
    if (q) { current = { number: Number(q[1]), text: q[2], options: [] }; section.questions.push(current); }
    else if (option && current) current.options.push({ letter: option[1], text: option[2] });
  } else if (phase === 'keys') {
    for (const match of line.matchAll(/(\d+)\. ([A-D])\b/g)) {
      if (section.keys[match[1]]) issues.push({ section: section.heading, number: match[1], reason: 'Duplicate answer key' });
      section.keys[match[1]] = match[2];
    }
  } else {
    const solution = line.match(/^(\d+)\. Answer: (.+?) \| Skill: (.+?) \| Solution: (.+)$/);
    if (solution) section.solutions[solution[1]] = { answerText: solution[2], skill: solution[3], explanation: solution[4] };
  }
}
const canonical = s => s.replaceAll('₱', '').replace(/\bleft\b/g, '').replace(/[\s,]/g, '').toLowerCase();
for (const s of sections) {
  bank[s.station] ??= {}; bank[s.station][s.mode] = [];
  for (const q of s.questions) {
    const id = `fair-v1-${s.station}-${s.mode}-${String(q.number).padStart(3, '0')}`;
    const answer = 'ABCD'.indexOf(s.keys[q.number]), solution = s.solutions[q.number];
    const reasons = [];
    if (q.options.map(o => o.letter).join('') !== 'ABCD' || new Set(q.options.map(o => o.text)).size !== 4) reasons.push('Incomplete or duplicate choices');
    if (answer < 0) reasons.push('Missing answer key');
    if (!solution) reasons.push('Missing worked solution');
    if (solution && answer >= 0 && canonical(q.options[answer]?.text ?? '') !== canonical(solution.answerText)) reasons.push('Answer key and worked answer disagree');
    if (solution && answer >= 0) {
      const n = [...q.text.matchAll(/\d[\d,]*/g)].map(m => Number(m[0].replaceAll(',', '')));
      const [a,b,c,d] = n;
      const calculations = {
        'Addition': () => a+b, 'Subtraction': () => a-b, 'Multiplication': () => a*b, 'Division': () => a/b, 'Money subtraction': () => a-b,
        'Two-step addition and subtraction': () => a+b-c, 'Multiplication and addition': () => a*b+c,
        'Multiplication and subtraction': () => a*b-c, 'Division and addition': () => a/b+c,
        'Multiplication and money subtraction': () => c-a*b,
        'Three-step multiplication, addition, and subtraction': () => a*b+c-d,
        'Multi-step addition and multiplication': () => (a+c)*b,
        'Division with remainder': () => `${Math.floor(a/b)} each, ${a%b} left over`,
        'Budget reasoning': () => `₱${a-b*c} left`, 'Find the missing amount': () => a*b-c,
      };
      const expected = calculations[solution.skill]?.();
      if (expected === undefined) reasons.push(`Unreviewed source skill: ${solution.skill}`);
      else if (canonical(String(expected)) !== canonical(q.options[answer].text)) reasons.push(`Source mathematical answer disagrees with the supplied key: calculated ${expected}`);
    }
    if (solution) for (const equation of solution.explanation.matchAll(/([\d,]+)\s*([+×−÷])\s*₱?([\d,]+)\s*=\s*₱?([\d,]+)/g)) {
      const [a, b, c] = [equation[1], equation[3], equation[4]].map(n => Number(n.replaceAll(',', '')));
      const actual = equation[2] === '+' ? a + b : equation[2] === '×' ? a * b : equation[2] === '−' ? a - b : a / b;
      if (actual !== c) reasons.push(`Worked arithmetic disagrees: ${equation[0]}`);
    }
    if (seen.has(q.text)) reasons.push(`Duplicate problem wording: ${seen.get(q.text)}`);
    if (bank[s.station][s.mode].some(o => o.sourceNumber === q.number)) reasons.push('Duplicate question number');
    seen.set(q.text, id);
    if (reasons.length) { issues.push({ id, section: s.heading, number: q.number, reasons, question: q }); continue; }
    bank[s.station][s.mode].push({ id, sourceNumber: q.number, sourceSection: s.heading, en: q.text,
      // The sources supply English only. Retain it in Filipino UI rather than inventing translations.
      fil: q.text, options: q.options.map(o => o.text), answer, ...solution, explanationFil: solution.explanation });
  }
}
const report = { sourceDocuments: ['StepForger_Story_Scenarios_Grade4_Readability (4).docx', 'StepForger_1500_Grade4_Multiple_Choice_Test (3).docx'],
  sourceHashes: Object.fromEntries(['story', 'questions'].map(n => [n, crypto.createHash('sha256').update(fs.readFileSync(`${source}/${n}.txt`)).digest('hex')])),
  found: sections.reduce((n, s) => n + s.questions.length, 0), imported: Object.values(bank).flatMap(s => Object.values(s)).flat().length,
  counts: Object.fromEntries(Object.entries(bank).map(([s, modes]) => [s, Object.fromEntries(Object.entries(modes).map(([m, q]) => [m, q.length]))])), issues };
fs.writeFileSync('docs/content-import-report.json', JSON.stringify(report, null, 2) + '\n');
if (sections.length !== 15 || report.found !== 1500 || issues.length) {
  console.log(JSON.stringify(report, null, 2));
  throw Error('Import requires review; active content has not been replaced. See docs/content-import-report.json.');
}
fs.writeFileSync('assets/question_bank.json', JSON.stringify(bank, null, 2) + '\n');
const story = lines('story');
const quoted = text => (text.includes('Forge:') ? text.slice(text.indexOf('Forge:') + 6) : text.replace(/^[^:]+:\s*/, '')).trim().replace(/^“|”$/g, '');
const tutorials = {};
const mainStarts = story.map((t, i) => /^Station [1-5] — .+: /.test(t) ? i : -1).filter(i => i >= 0).slice(0, 5);
const conversationStart = story.indexOf('C. Station Dialogues');
const conversations = story.slice(conversationStart + 1, story.indexOf('D. Dialogue Prompts That Build HOTS'));
for (const [index, id] of Object.values(stationIds).entries()) {
  const start = mainStarts[index], end = mainStarts[index + 1] ?? story.indexOf('Teacher / Developer Reference: Sample Solution Walkthroughs');
  const block = story.slice(start, end);
  const dialogStart = conversations.findIndex(t => t.startsWith(`Station ${index + 1} —`));
  const next = conversations.findIndex((t, i) => i > dialogStart && t.startsWith('Station '));
  const dialogue = conversations.slice(dialogStart + 1, next < 0 ? undefined : next).map(t => ({ speaker: t.startsWith('Forge:') ? 'Forge' : t.startsWith('Learner prompt:') ? 'Learner' : ['Nanay Rosa', "Ma'am Santos", 'Kapitan Ramon', 'Father Miguel', 'Mang Isko'][index], text: quoted(t) }));
  const scenario = block[block.indexOf('Scenario introduction') + 1];
  const completion = block[block.indexOf('Station completion') + 1];
  const title = block[0].split(': ').slice(1).join(': ');
  const modeIntros = Object.fromEntries(Object.entries(modes).map(([name, key]) => [key, block.find(t => t.startsWith(`${name}: `)).slice(name.length + 3).replace(/”$/, '')]));
  tutorials[id] = { storyTitle: 'The Community Fair Challenge', setting: 'Maglambing, Tagbina', titleEn: title, titleFil: title, en: scenario, fil: scenario, scenario,
    opening: dialogue[0].text, forge: dialogue.find(d => d.speaker === 'Forge').text,
    modes: modeIntros, completion, transition: completion, nextStation: Object.values(stationIds)[index + 1] ?? null, dialogue };
}
const find = fragment => quoted(story.find(t => t.includes(fragment)) ?? (() => { throw Error(`Missing story passage: ${fragment}`); })());
const guide = {
  title: 'How to Solve a StepForger Question — Grade 4 Guide',
  introduction: find('Hi, builder!'),
  problem: find('FORGE SHOWS THE PROBLEM:'),
  reminder: find('INTERACTIVE REMINDER:').replace(/^Forge: “/, '').replace(/”$/, ''),
  steps: [
    { text: find('Step 1: Read or listen'), options: [], answer: -1 },
    { text: find('Step 2: What do we need'), options: ['The money they had at first', 'The money they have left', 'The cost of the food'], answer: 1, feedback: find('That’s right! We need'), retry: find('Good try! Look at the last') },
    { text: find('Step 3: Which numbers'), options: ['₱500, ₱185, and ₱76', 'Only ₱500', 'Only ₱185 and ₱76'], answer: 0, feedback: find('Yes! ₱500 is the money'), retry: find('Almost! We need the starting') },
    { text: find('Step 4: What should'), options: ['Add ₱185 and ₱76', 'Take ₱76 away from ₱185', 'Multiply ₱185 by ₱76'], answer: 0, feedback: find('Correct! Add the two costs'), retry: find('Think about it. We have two') },
    { text: find('Let’s add: ₱185'), options: ['Subtract ₱261 from ₱500', 'Add ₱261 to ₱500', 'Multiply ₱500 by ₱261'], answer: 0, feedback: find('That’s it! Take the amount'), retry: find('The family had ₱500 and spent') },
    { text: find('Step 5 and 6:'), options: [], answer: -1 },
    { text: find('Step 7: Let’s check'), options: ['Yes. ₱261 spent and ₱239 left make ₱500.', 'No. The money left should be more than ₱500.'], answer: 0, feedback: find('Well done! ₱261'), retry: find('Let’s check together.') },
    { text: find('Step 8: You’re ready'), options: ['₱239', '₱261', '₱324'], answer: 0, feedback: find('Great job! The answer is ₱239.'), retry: find('Not yet, but that’s okay!') },
  ],
  hints: story.slice(story.indexOf('D. Dialogue Prompts That Build HOTS') + 2, story.indexOf('E. How the Dialogue Appears in the Game')).map(quoted),
};
fs.writeFileSync('assets/tutorials.json', JSON.stringify(tutorials, null, 2) + '\n');
fs.writeFileSync('assets/forge_guide.json', JSON.stringify(guide, null, 2) + '\n');
console.log(JSON.stringify({ found: report.found, imported: report.imported, counts: report.counts, issues: report.issues }, null, 2));

// Reapply the reviewed translations whenever authoritative content is rebuilt.
await import('./build-content-translations.mjs');
