import fs from 'node:fs';

const source = fs.readFileSync('src/data/storyBank.ts', 'utf8');
const marker = source.indexOf('export const storyBank');
const start = source.indexOf('{', marker);
const end = source.lastIndexOf('};');
const json = source.slice(start, end + 1);
const parsed = JSON.parse(json);
fs.mkdirSync('assets', { recursive: true });
fs.writeFileSync('assets/story_bank.json', `${JSON.stringify(parsed, null, 2)}\n`);
let questions = 0;
for (const station of Object.values(parsed)) {
  for (const mode of Object.values(station)) {
    questions += mode.levels.reduce((sum, versions) => sum + versions.length, 0);
  }
}
console.log(`Exported ${questions} story questions.`);
