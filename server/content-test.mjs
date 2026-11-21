import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { DatabaseSync } from 'node:sqlite';

const dbPath = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'stepforger-content-')), 'test.db');
const bank = JSON.parse(fs.readFileSync('assets/question_bank.json', 'utf8'));
const base = 'http://localhost:3093';
let proc, identity;
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
async function start() {
  proc = spawn(process.execPath, ['server/index.mjs'], { env: { ...process.env, PORT: '3093', DB_PATH: dbPath }, stdio: 'ignore' });
  for (let i = 0; i < 60; i++) {
    try { if ((await fetch(`${base}/api/health`)).ok) return; } catch { }
    await pause(100);
  }
  throw Error('Test server did not start');
}
async function stop() { if (proc) { proc.kill(); await new Promise(resolve => proc.once('exit', resolve)); proc = undefined; } }
async function call(endpoint, data) {
  const res = await fetch(`${base}/api/student/${endpoint}`, { method: endpoint === 'save' ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: 'FairHistory', ...identity, ...data }) });
  return { status: res.status, ...await res.json() };
}
const key = 'home:easy:100';
const makeAttempt = (id, questions, selected) => ({ id, stationId: 'home', mode: 'easy', questions, answers: [{ questionId: questions[0].id, selected }], startedAt: Date.now(), finished: false });
try {
  await start();
  let r = await call('create', { gender: 'female', avatarId: 'purple', data: {coins:432, progress:{[key]:3}} });
  identity = { studentId:r.student.id, studentToken:r.studentToken };
  const firstQuestions = bank.home.easy.slice(10,15), nextQuestions = bank.home.easy.slice(15,20);
  let attempt = makeAttempt('first', firstQuestions, (firstQuestions[0].answer + 1) % 4);
  r = await call('save', { data: { ...r.student, attempts:{[key]:attempt}, guideCompleted:true, storySeen:['world:intro','home:intro','home:mode:easy','invalid:scene'] } });
  assert.deepEqual(r.student.storySeen, ['world:intro','home:intro','home:mode:easy']);
  attempt = {...makeAttempt('second', nextQuestions, nextQuestions[0].answer), startedAt:attempt.startedAt+1};
  r = await call('save', { data: { ...r.student, attempts:{[key]:attempt}, guideCompleted:false, answeredQuestionIds:[], storySeen:[] } });
  assert.deepEqual(r.student.storySeen, ['world:intro','home:intro','home:mode:easy']);
  assert.equal(r.status, 200);
  assert(r.student.answeredQuestionIds.includes(firstQuestions[0].id));
  assert(r.student.answeredQuestionIds.includes(nextQuestions[0].id));
  assert.equal(r.student.guideCompleted, true);
  const saved = r.student;
  r = await call('save', { data: { ...saved, attempts:{[key]:{...attempt,id:'repeat',questions:firstQuestions}} } });
  assert.equal(r.status,409);
  const shortQuestions = bank.home.normal.slice(0,3);
  const shortAttempt = { id:'short', stationId:'home',mode:'normal',questions:shortQuestions,startedAt:Date.now(),answers:shortQuestions.map((q,i)=>({questionId:q.id,selected:i<2?q.answer:(q.answer+1)%4})) };
  r = await call('save', { data: { ...saved, attempts:{'home:normal:100':shortAttempt} } });
  assert.equal(r.status,200);
  assert.equal(r.student.attempts['home:normal:100'].finished,true);
  assert.equal(r.student.progress['home:normal:100'],3);
  await stop();
  const db = new DatabaseSync(dbPath);
  const existing = JSON.parse(db.prepare('SELECT data FROM students WHERE id=?').get(identity.studentId).data);
  existing.attempts['school:easy:100'] = { id:'legacy-kept',stationId:'school',mode:'easy',questions:[{id:'old-question',options:['1','2','3','4'],answer:0}],answers:[{questionId:'old-question',selected:0,correct:true}],startedAt:1,finished:true };
  db.prepare('UPDATE students SET data=? WHERE id=?').run(JSON.stringify(existing),identity.studentId);
  db.close();
  await start();
  r = await call('enter');
  assert.equal(r.status,200);
  assert(r.student.answeredQuestionIds.includes(firstQuestions[0].id));
  assert(r.student.answeredQuestionIds.includes(nextQuestions[0].id));
  assert.equal(r.student.guideCompleted,true);
  assert.deepEqual(r.student.storySeen, ['world:intro','home:intro','home:mode:easy']);
  assert.equal(r.student.attempts['school:easy:100'],undefined);
  assert.equal(r.student.coins,432);
  assert.equal(r.student.progress[key],3);
  const audit = new DatabaseSync(dbPath);
  assert(audit.prepare('SELECT data FROM attempt_history WHERE student_id=? AND attempt_id=?').get(identity.studentId,'legacy-kept'));
  audit.close();
  console.log('PASS answer history, replay rejection, variable mastery, guide persistence, legacy migration, coins and progress retention');
} finally { await stop(); }
