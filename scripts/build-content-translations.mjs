import fs from 'node:fs';
import assert from 'node:assert/strict';

const read = p => JSON.parse(fs.readFileSync(p, 'utf8'));
const write = (p, data) => fs.writeFileSync(p, JSON.stringify(data, null, 2) + '\n');
const bank = read('assets/question_bank.json');
const items = {
  'rice packs':'pakete ng bigas', 'water bottles':'bote ng tubig', 'eggs':'itlog', 'snack packs':'pakete ng meryenda',
  'cans of food':'lata ng pagkain', 'pencils':'lapis', 'cups':'baso', 'soap bars':'piraso ng sabon', 'notebooks':'kuwaderno', 'bananas':'saging',
  'books':'aklat', 'folders':'folder', 'school kits':'pakete ng gamit sa paaralan', 'erasers':'pambura',
  'chairs':'upuan', 'meal packs':'pakete ng pagkain', 'paper plates':'plato na papel', 'cleaning kits':'pakete ng panlinis',
  'water cups':'baso ng tubig', 'song sheets':'papel na may awit', 'food packs':'pakete ng pagkain', 'banana bunches':'piling ng saging',
  'vegetable bags':'supot ng gulay', 'supply bags':'supot ng mga kagamitan',
  'crayons':'krayola', 'rulers':'panukat', 'markers':'panandang panulat', 'paper sheets':'piraso ng papel',
  'banners':'banderola', 'prizes':'premyo', 'tables':'mesa', 'name tags':'etiketa ng pangalan',
  'bags of rice':'supot ng bigas', 'flowers':'bulaklak', 'ribbons':'laso', 'candles':'kandila',
  'fish packs':'pakete ng isda', 'fruit packs':'pakete ng prutas', 'rice bags':'supot ng bigas',
  'bread packs':'pakete ng tinapay', 'meal boxes':'kahon ng pagkain',
};
const places = {home:'bahay', school:'klase', barangay:'bulwagan ng barangay', church:'simbahan', libuacan:'Libuacan'};
const phrases = {
  'Add the supplies.':'Pagsamahin ang mga kagamitan.', 'Subtract the supplies used.':'Ibawas ang mga nagamit na kagamitan.',
  'Multiply the number of bags by the number in each bag.':'Iparami ang bilang ng mga supot sa dami sa bawat supot.',
  'Divide the supplies equally.':'Hatiin nang pantay ang mga kagamitan.', 'Subtract the cost.':'Ibawas ang gastos.',
  'First add:':'Unang pagsamahin:', 'Then subtract:':'Pagkatapos, ibawas:', 'First multiply:':'Unang iparami:',
  'Then add:':'Pagkatapos, idagdag:', 'First find the total:':'Hanapin muna ang kabuuan:', 'First divide:':'Unang hatiin:',
  'Find the cost:':'Hanapin ang gastos:', 'Then find the change:':'Pagkatapos, hanapin ang sukli:',
  'Multiply:':'Iparami:', 'Add:':'Idagdag:', 'Subtract:':'Ibawas:', 'Add the rows:':'Pagsamahin ang mga hanay:',
  'Cost:':'Gastos:', 'Planned total:':'Nakaplanong kabuuan:', 'Missing:':'Kulang:',
};
function optionFil(option) {
  if (/^[\d₱,.\s−+×÷]+$/.test(option)) return option;
  let m = option.match(/^(\d+) each, (\d+) left over$/);
  if (m) return `${m[1]} bawat isa, ${m[2]} ang natira`;
  m = option.match(/^(₱[\d,]+) left$/);
  if (m) return `${m[1]} ang natira`;
  throw Error(`Untranslated option: ${option}`);
}
function explanationFil(text) {
  let result = text;
  for (const [en, fil] of Object.entries(phrases).sort((a,b)=>b[0].length-a[0].length)) result = result.replaceAll(en,fil);
  result = result.replace(/Divide (\d+) by (\d+)\./g,'Hatiin ang $1 sa $2.')
    .replace(/, so each team gets (\d+) and (\d+) are left over\./g,', kaya $1 ang matatanggap ng bawat pangkat at $2 ang natira.')
    .replace(/(₱[\d,]+) is left\./g,'$1 ang natira.');
  assert(!/\b(?:First|Then|Multiply|Subtract|Add|Divide|Cost|Missing|each|left|total|supplies|change)\b/.test(result), `Incomplete explanation: ${result}`);
  return result;
}
let count = 0;
for (const [station, modes] of Object.entries(bank)) for (const questions of Object.values(modes)) for (const q of questions) {
  const numbers = [...q.en.matchAll(/\d+(?:,\d{3})*/g)].map(m=>m[0]);
  const [a,b,c,d] = numbers;
  const name = q.en.match(/\b(Mia|Ben|Kai|Ella|Ana|Noah|Omar|Leo|Liza|Nina)\b/)?.[0];
  const englishItem = Object.keys(items).sort((a,b)=>b.length-a.length).find(item=>q.en.includes(item));
  assert(name && englishItem, `Unrecognized vocabulary: ${q.id}`);
  const item = items[englishItem], place = places[station];
  const versions = {
    'Addition':()=>`Sa ${place}, may ${a} ${item} si ${name}. Nakakuha ang pamilya ng ${b} pa. Ilang ${item} na ang mayroon?`,
    'Subtraction':()=>`May ${a} ${item} sa ${place}. Gumamit si ${name} ng ${b} ${item}. Ilang ${item} ang natira?`,
    'Multiplication':()=>`Naglagay si ${name} ng ${a} ${item} sa bawat isa sa ${b} supot para sa ${place}. Ilang ${item} ang nailagay sa mga supot?`,
    'Division':()=>`Ibinahagi ni ${name} nang pantay ang ${a} ${item} sa ${b} pangkat sa ${place}. Ilang ${item} ang matatanggap ng bawat pangkat?`,
    'Money subtraction':()=>`May ₱${a} si ${name} at gumastos siya ng ₱${b} sa ${item} para sa ${place}. Magkano ang natirang pera?`,
    'Two-step addition and subtraction':()=>`Nakatanggap ang ${place} ng ${a} ${item} noong umaga at ${b} noong hapon. Pagkatapos, namigay si ${name} ng ${c}. Ilan ang natira?`,
    'Multiplication and addition':()=>`Naglagay si ${name} ng ${a} ${item} sa bawat isa sa ${b} supot, saka nagdagdag ng ${c} pa. Ilan lahat ang nailagay para sa ${place}?`,
    'Multiplication and subtraction':()=>`Naghanda ang ${place} ng ${a} supot na may ${b} ${item} sa bawat supot. Kung gumamit si ${name} ng ${c}, ilang ${item} ang natira?`,
    'Division and addition':()=>`Ibinahagi ni ${name} nang pantay ang ${a} ${item} sa ${b} pangkat sa ${place}. Pagkatapos, nakatanggap ang bawat pangkat ng ${c} pa. Ilan na ang mayroon ang bawat pangkat?`,
    'Multiplication and money subtraction':()=>`Bumili si ${name} ng ${a} ${item} na nagkakahalaga ng ₱${b} bawat isa para sa ${place}. Nagbayad si ${name} ng ₱${c}. Magkano ang dapat niyang matanggap na sukli?`,
    'Three-step multiplication, addition, and subtraction':()=>`Naghanda ang ${place} ng ${a} supot na may ${b} ${item} sa bawat supot, saka nakatanggap ng ${c} pa. Pagkatapos mamigay ni ${name} ng ${d}, ilan ang natira?`,
    'Multi-step addition and multiplication':()=>`Nag-ayos si ${name} ng ${a} hanay na may ${b} ${item} sa bawat hanay sa ${place}. Pagkatapos, gumawa si ${name} ng ${c} pang hanay sa parehong paraan. Ilang ${item} ang naayos?`,
    'Division with remainder':()=>`May ${a} ${item} ang ${place}. Ibinahagi ni ${name} ang mga ito nang pantay sa ${b} pangkat. Ilan ang matatanggap ng bawat pangkat, at ilan ang matitira?`,
    'Budget reasoning':()=>`May badyet na ₱${a} ang ${place}. Bumili si ${name} ng ${b} pangkat ng ${item} na nagkakahalaga ng ₱${c} bawat pangkat. Magkano ang natirang pera, o magkano pa ang kailangan?`,
    'Find the missing amount':()=>`Nagplano si ${name} ng ${a} hanay ng ${item} na may ${b} sa bawat hanay sa ${place}. ${c} lamang ang nailagay. Ilang ${item} ang kulang?`,
  };
  assert(versions[q.skill],`Unknown question template: ${q.id}`);
  q.fil = versions[q.skill]();
  q.optionsFil = q.options.map(optionFil);
  q.explanationFil = explanationFil(q.explanation);
  assert.deepEqual([...q.fil.matchAll(/\d+(?:,\d{3})*/g)].map(m=>m[0]), numbers, `Changed numbers: ${q.id}`);
  assert.equal(q.optionsFil.length,4);
  count++;
}
assert.equal(count,1500);
const tutorials = read('assets/tutorials.json'), translatedStories = read('assets/story_fil.json');
const source = fs.readFileSync('docs/content-source/story.txt','utf8').split(/\r?\n/);
const objectives = source.filter(t=>t.startsWith('Station objective:')).slice(0,5).map(t=>t.slice('Station objective: '.length));
for (const [index,[id,t]] of Object.entries(tutorials).entries()) {
  const fil = translatedStories[id];
  assert(fil && fil.dialogue.length===t.dialogue.length,`Missing story dialogue: ${id}`);
  for (const text of [fil.title,fil.objective,fil.scenario,fil.opening,fil.forge,fil.completion,...Object.values(fil.modes),...fil.dialogue]) assert(typeof text==='string' && text.trim(),`Missing Tagalog story content: ${id}`);
  t.objective = objectives[index];
  t.fil = fil.scenario; t.titleFil = fil.title;
  t.tagalog = { ...t, storyTitle:'Ang Hamon sa Pagdiriwang ng Komunidad', titleEn:fil.title, titleFil:fil.title,
    en:fil.scenario, fil:fil.scenario, scenario:fil.scenario, objective:fil.objective, opening:fil.opening, forge:fil.forge,
    modes:fil.modes, completion:fil.completion, transition:fil.completion,
    dialogue:t.dialogue.map((d,i)=>({speaker:d.speaker==='Learner'?'Mag-aaral':d.speaker,text:fil.dialogue[i]})) };
  delete t.tagalog.tagalog;
}
const guide = read('assets/forge_guide.json'), guideFil = read('assets/forge_guide_fil.json');
assert.equal(guide.steps.length,guideFil.steps.length);
guide.steps.forEach((s,i)=>{ assert.equal(s.answer,guideFil.steps[i].answer); assert.equal(s.options.length,guideFil.steps[i].options.length); });
for (const text of [guideFil.title,guideFil.introduction,guideFil.problem,guideFil.reminder,...guideFil.hints,...guideFil.steps.flatMap(s=>[s.text,...s.options,...(s.answer>=0?[s.feedback,s.retry]:[])])]) assert(typeof text==='string' && text.trim(),'Missing Tagalog guide content');
guide.tagalog=guideFil;
write('assets/question_bank.json',bank); write('assets/tutorials.json',tutorials); write('assets/forge_guide.json',guide);
write('docs/translation-validation.json',{questions:count,stations:Object.keys(tutorials).length,modes:15,guideSteps:guide.steps.length,hints:guideFil.hints.length,missing:[],checks:['Original English, IDs, keys and assignments retained','Every numerical token in each question retained in order','Four parallel options per language','All five scenarios, objectives, discussions, dialogues and completions translated','Guide answer indices and options aligned']});
console.log(`Translated ${count} questions, 5 stations, 15 mode introductions and the complete Forge guide.`);
