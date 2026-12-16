// End-to-end API test: node server/test.mjs   (starts its own server on a temp database)
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { createHash, randomBytes } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
const DB = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'stepforger-api-')), 'test.db');
const env = { ...process.env, DB_PATH: DB, NODE_ENV: 'test' };
let proc, B, fixtureDb;
const start = async () => {
  proc = spawn(process.execPath, ['--input-type=module', '-e',
    "import {server} from './server/index.mjs'; server.listen(0, '127.0.0.1', () => console.log(server.address().port));"
  ], { env, stdio: ['ignore', 'pipe', 'inherit'] });
  const port = await new Promise((resolve, reject) => {
    proc.stdout.once('data', chunk => resolve(Number(String(chunk).trim())));
    proc.once('error', reject);
    proc.once('exit', code => reject(new Error('Test server exited: ' + code)));
  });
  B = `http://127.0.0.1:${port}`;
};
const stop = async () => {
  await new Promise(resolve => { proc.once('exit', resolve); proc.kill(); });
};
const credentials = { username: 'Ms.Cruz', password: 'local-test-pass-123' };
const otherCredentials = { username: 'Mr.Reyes', password: 'local-test-pass-456' };
for (const {username, password} of [credentials, otherCredentials]) {
  const created = spawnSync(process.execPath, ['server/index.mjs', '--authorize-teacher', username], {env, input: password, encoding: 'utf8'});
  if (created.status !== 0) throw new Error(created.stderr);
}
const identities = new Map();
const call = async (m, p, body, token) => {
  if (p === '/api/teacher/register' && body.confirmPassword === undefined) body = {...body, confirmPassword:body.password};
  if (body?.username && !body.newProfile && p.startsWith('/api/student/')) body = {...identities.get(body.username.toLowerCase()), ...body};
  const r = await fetch(B + p, { method: m, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const result = {status: r.status, ...(await r.json())};
  if (result.studentToken) identities.set(result.student.displayName.toLowerCase(), {studentId: result.student.id, studentToken: result.studentToken});
  return result;
};
let pass = 0, fail = 0;
const ok = (c, name) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + name); };
const data = (o = {}) => ({ equipped: { hat: 'hat-none', face: 'face-smile', shirt: 'shirt-noob', pants: 'pants-noob' }, coins: 300, energy: 30, energyUpdatedAt: Date.now(), hints: 2, heartBoosts: 0, owned: ['hat-none'], progress: {}, scores: {}, ...o });

try {
await start();
// Teacher
let r = await call('POST', '/api/teacher/register', credentials); ok(r.status === 403, 'public registration is disabled');
r = await call('GET', '/api/teacher/students'); ok(r.status === 401, 'student list requires teacher login');
r = await call('GET', '/api/teacher/students', null, 'bogus'); ok(r.status === 401, 'bogus token rejected');
r = await call('POST', '/api/teacher/login', {...credentials, password: 'wrong'}); ok(r.status === 401, 'wrong password rejected');
r = await call('POST', '/api/teacher/login', credentials); ok(r.status === 200 && r.token, 'authorized teacher can sign in');
const expired = r.token;
r = await call('POST', '/api/teacher/logout', {}, expired); ok(r.status === 200, 'teacher logout');
r = await call('GET', '/api/teacher/me', null, expired); ok(r.status === 401, 'token invalid after logout');
const t1 = (await call('POST', '/api/teacher/login', credentials)).token;
const t2 = (await call('POST', '/api/teacher/login', otherCredentials)).token;
const sql = new DatabaseSync(DB);
const row = sql.prepare("SELECT password_hash FROM teachers WHERE username='Ms.Cruz'").get();
ok(!row.password_hash.includes(credentials.password) && row.password_hash.length === 128, 'password stored as scrypt hash');
const old = (await call('POST', '/api/teacher/login', credentials)).token;
const hash = (await import('node:crypto')).createHash('sha256').update(old).digest('hex');
sql.prepare("UPDATE teacher_sessions SET created_at = datetime('now', '-2 days') WHERE token_hash = ?").run(hash);
ok((await call('GET', '/api/teacher/me', null, old)).status === 401, 'teacher session expires');
sql.close();
const room = await call('POST', '/api/teacher/classrooms', {name:'Science', grade:'5', section:'A'}, t1);
const otherRoom = await call('POST', '/api/teacher/classrooms', {name:'Math', grade:'5', section:'B'}, t2);
ok(room.status === 200 && /^[A-F0-9]{12}$/.test(room.code) && room.code !== otherRoom.code, 'class creation issues unique codes');
const roomUpdate = {id:room.id, name:'Science Lab', grade:'5', section:'A', archived:false};
ok((await call('PUT', '/api/teacher/classrooms', roomUpdate, t2)).status === 404, 'class editing is owner scoped');
ok((await call('PUT', '/api/teacher/classrooms', roomUpdate, t1)).status === 200, 'teacher can edit their class');
ok((await call('POST', '/api/teacher/classrooms', {name:' ', grade:'5', section:'A'}, t1)).status === 400, 'class fields are validated');

// Students
const streamResponse = await fetch(B + '/api/teacher/roster/events', {
  headers: { Authorization: 'Bearer ' + t2 },
  signal: AbortSignal.timeout(5000),
});
const rosterStream = streamResponse.body.pipeThrough(new TextDecoderStream()).getReader();
ok(streamResponse.status === 200 && (await rosterStream.read()).value.includes('data: connected'), 'teacher connects to live roster updates');
r = await call('POST', '/api/student/enter', { username: 'Jescel' }); ok(r.exists === false, 'unknown username -> not existing (new profile flow)');
r = await call('POST', '/api/student/create', { username: 'Jescel', gender: 'female', avatarId: 'purple', data: data() }); ok(r.status === 200 && r.student.avatarId === 'purple' && r.student.gender === 'female', 'create Jescel with gender + avatar');
ok((await rosterStream.read()).value.includes('data: registered'), 'teacher receives a live event when registration commits');
await rosterStream.cancel();
const createdStudentId = r.student.id;
const unassignedRoster = await call('GET', '/api/teacher/roster', null, t2);
ok(unassignedRoster.students.some(student => student.id === createdStudentId && student.displayName === 'Jescel'), 'newly created student is visible in the teacher dashboard before enrollment');
r = await call('GET', '/api/teacher/students', null, t2); ok(r.students.length === 0, 'unenrolled students are hidden');
r = await call('PUT', '/api/student/save', { username: 'Jescel', data: data({ coins: 450, progress: { 'home:easy:0': 3, 'home:easy:1': 2 }, scores: { 'home:easy:0': 50, 'home:easy:1': 50 } }) }); ok(r.status === 200, 'progress saved');
r = await call('POST', '/api/student/enroll', {username:'Jescel', code:'BAD'}); ok(r.status === 400, 'invalid class code is rejected');
r = await call('POST', '/api/student/enroll', {username:'Jescel', code:room.code.toLowerCase()});
ok(r.status === 200 && r.className === 'Science Lab', 'student can enroll using the generated code');
ok((await call('POST', '/api/student/enroll', {username:'Jescel', code:room.code})).status === 200, 'repeated enrollment is idempotent');
r = await call('GET', '/api/teacher/classroom', null, t1);
ok(r.classes.length === 1 && r.classes[0].enrolled === 1 && r.students.length === 1 && r.students[0].displayName === 'Jescel', 'teacher sees only the enrolled roster');
const enrolledId = r.students[0].id;
ok((await call('GET', '/api/teacher/student?id=' + enrolledId, null, t2)).status === 404, 'other teacher cannot view the student');
ok((await call('POST', '/api/teacher/student-access', {studentId:enrolledId}, t2)).status === 404, 'other teacher cannot issue recovery credentials');
ok((await call('GET', '/api/teacher/classroom', null, identities.get('jescel').studentToken)).status === 401, 'student credentials cannot authorize teacher requests');
ok((await call('PUT', '/api/teacher/classrooms', {...roomUpdate, archived:true}, t1)).status === 200, 'teacher can archive class');
ok((await call('POST', '/api/student/enroll', {username:'Jescel', code:room.code})).status === 404, 'archived classes reject enrollment');
ok((await call('GET', '/api/teacher/classroom', null, t1)).students.length === 1, 'archived class retains its roster');
r = await call('POST', '/api/student/enter', { username: 'Jescel' }); ok(r.exists && r.student.progress['home:easy:0'] === 3 && r.student.coins === 450 && r.student.avatarId === 'purple', 'entering "Jescel" again loads saved progress + avatar');
r = await call('POST', '/api/student/enter', { username: 'jescel' }); ok(r.exists, 'username match is case-insensitive');
r = await call('POST', '/api/student/create', { username: 'JESCEL', gender: 'male', avatarId: 'red', data: data() }); ok(r.exists && r.student.avatarId === 'purple', 'create with existing name does NOT duplicate / overwrite');
r = await call('PUT', '/api/student/save', { username: 'Jescel', data: data({ progress: { 'home:easy:0': 1 }, scores: {} }) });
ok(r.student.progress['home:easy:0'] === 3 && r.student.progress['home:easy:1'] === 2, 'stale save cannot erase stars');
r = await call('POST', '/api/student/create', { username: 'Marco', gender: 'male', avatarId: 'blue' }); ok(r.status === 200, 'second student');
ok(r.student.coins === 300 && r.student.energy === 50 && Object.keys(r.student.progress).length === 0, 'new player starts with 300 coins, 50 energy and no stars');
r = await call('POST', '/api/student/enter', { username: 'Jescel' });
ok(r.student.energy === 30, 'returning player keeps saved energy instead of receiving starting energy again');
r = await call('POST', '/api/student/create', { username: 'Bad', gender: 'x', avatarId: 'blue' }); ok(r.status === 400, 'invalid gender rejected');
r = await call('POST', '/api/student/create', { username: '   ', gender: 'male', avatarId: 'blue' }); ok(r.status === 400, 'blank username rejected');

// Both clients share this bilingual bank and persist the shuffled attempt verbatim.
const banks = JSON.parse(fs.readFileSync('assets/question_bank.json', 'utf8'));
const attempts = {};
for (const [stationId, modes] of Object.entries(banks)) for (const [mode, questions] of Object.entries(modes)) {
  const key = `${stationId}:${mode}:100`;
  const selected = questions.slice(0, 5);
  attempts[key] = { id: key, stationId, mode, questions: selected, startedAt: Date.now(), finished: true,
    answers: selected.map((q, i) => ({ questionId: q.id, selected: i < 3 ? q.answer : (q.answer + 1) % 4, correct: true })) };
  r = await call('PUT', '/api/student/save', { username: 'Jescel', data: data({ attempts }) });
  ok(r.student.attempts[key].answers.filter(a => a.correct).length === 3 && r.student.progress[key] === 3 && r.student.scores[key] === 3, `${stationId}/${mode}: server checks answers and persists 3/5`);
}
const key = 'home:easy:100';
const finished = attempts[key];
const stale = { ...finished, answers: finished.answers.slice(0, 1), finished: false };
r = await call('PUT', '/api/student/save', { username: 'Jescel', data: data({ attempts: { [key]: stale } }) });
ok(r.student.attempts[key].answers.length === 5 && Object.keys(r.student.attempts).length === 15, 'delayed save cannot remove answers or other station attempts');
const retryQuestions = banks.home.easy.slice(5, 10);
const retry = { ...finished, id: 'retry', startedAt: finished.startedAt + 100, questions: retryQuestions, answers: retryQuestions.map(q => ({ questionId: q.id, selected: (q.answer + 1) % 4 })) };
r = await call('PUT', '/api/student/save', { username: 'Jescel', data: data({ attempts: { [key]: retry } }) });
ok(r.student.attempts[key].id === 'retry' && r.student.progress[key] === 3, 'failed retry records zero stars while keeping best score');
const outfit = {hat:'hat-coral-cap',face:'face-glasses',shirt:'shirt-mint-varsity',pants:'pants-ocean-cargo',hair:'hair-honey-bun',shoes:'shoes-coral-sneakers'};
r = await call('PUT','/api/student/save',{username:'Jescel',data:{...r.student,equipped:outfit,owned:[...r.student.owned,...Object.values(outfit)],coins:160}});
ok(Object.entries(outfit).every(([slot,id])=>r.student.equipped[slot]===id) && r.student.owned.includes(outfit.shoes) && r.student.coins===160,'six equipped slots, purchases and coins persist together');
const jescelIdentity = { ...identities.get('jescel') };
await call('PUT', '/api/student/save', { ...jescelIdentity, currentStation: 'libuacan', data: { ...r.student, energy: 23 } });
await call('POST', '/api/student/logout', jescelIdentity);
r = await call('GET','/api/teacher/students',null,t1);
ok(r.students.find(s=>s.displayName==='Jescel').equipped.hair===outfit.hair,'teacher records include customized avatar');

// Persistence across server restart (simulates refresh / other device)
await stop(); await start();
r = await call('POST', '/api/teacher/login', credentials); ok(r.status === 200, 'teacher login works after server restart');
const t3 = r.token;
r = await call('GET', '/api/teacher/students', null, t3);
ok(r.students.length === 1 && r.students.find((s) => s.displayName === 'Jescel').progress['home:easy:1'] === 2, 'students + latest progress loaded after restart');
r = await call('POST', '/api/student/enter', { username: 'Jescel' }); ok(r.exists && r.student.progress['home:easy:0'] === 3, 'student profile reused after restart');
ok(Object.keys(r.student.attempts).length === 15 && r.student.attempts[key].answers.every(a => !a.correct), 'all 15 attempts and incorrect answers survive restart');
ok(Object.entries(outfit).every(([slot,id])=>r.student.equipped[slot]===id) && r.student.coins===160,'all six customization slots survive server restart');
ok(r.student.id === createdStudentId && r.student.displayName === 'Jescel' &&
  r.student.currentStation === 'libuacan' && r.student.energy === 23 &&
  r.student.learningPoints === 450 && r.student.progress['libuacan:hard:100'] === 3,
  'sign-in after logout and restart restores identity, current station, energy, stars, and level points');
// Protected monitoring, credential isolation, and same-name records.
const auth = await call('POST', '/api/teacher/login', credentials);
const persisted = await call('GET', '/api/teacher/classroom', null, auth.token);
ok(persisted.classes[0].archived === 1 && persisted.students[0].attempts.some(attempt => attempt.recordedAt && attempt.finished), 'class and dated assessment history persist after restart');
const first = await call('POST', '/api/student/enter', {username:'Jescel'});
const originalIdentity = {...identities.get('jescel')};
fixtureDb = new DatabaseSync(DB);
const duplicateId = Number(fixtureDb.prepare(
  "INSERT INTO students (username, display_name, name_key, gender, avatar_id, data) VALUES ('Jescel#legacy', 'Jescel', 'jescel', 'female', 'blue', ?)"
).run(JSON.stringify(data())).lastInsertRowid);
const legacyAccess = await call('POST', '/api/teacher/roster/access-code', { studentId: duplicateId }, auth.token);
const legacyToken = legacyAccess.accessCode.split(':')[1];
const duplicate = { ...(await call('POST', '/api/student/enter', {
  username: 'Jescel', studentId: duplicateId, studentToken: legacyToken, restoreProfile: true, newProfile: true,
})), studentToken: legacyToken };
ok(duplicate.student.id !== first.student.id && duplicate.student.displayName === first.student.displayName, 'legacy same-name records remain accessible by their permanent IDs');
const denied = await fetch(B+'/api/student/enter', {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username:'Jescel',studentId:first.student.id,studentToken:duplicate.studentToken})});
ok(denied.status === 401, 'student credential cannot access another student');
const noCredential = await fetch(B+'/api/student/save', {method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({username:'Jescel',data:data()})});
ok(noCredential.status === 401, 'saving by another student name without credentials is rejected');
const protectedDetail = await call('GET', '/api/teacher/student?id='+first.student.id);
ok(protectedDetail.status === 401, 'individual progress is teacher protected');
const detail = await call('GET', '/api/teacher/student?id='+first.student.id, undefined, auth.token);
ok(detail.student.metrics.questionsAnswered >= 75 && detail.student.metrics.correct + detail.student.metrics.incorrect === detail.student.metrics.questionsAnswered, 'detail counts are derived from saved attempt history');
const queried = await call('GET', '/api/teacher/students?search=jEsC&sort=stars', undefined, auth.token);
ok(queried.students.length === 1 && queried.students[0].id === first.student.id, 'server search is partial, case insensitive and sortable');
const stats = await call('GET','/api/teacher/dashboard',undefined,auth.token);
ok(stats.totalStudents === 1 && stats.activeStudents === 1 && stats.totalStars === detail.student.metrics.stars && stats.averageProgress >= 0, 'dashboard statistics reflect actual saved students and gameplay activity');
const mismatch = await call('POST','/api/teacher/register',{username:'Mismatch',password:'secret123',confirmPassword:'different'});
ok(mismatch.status === 403, 'registration cannot bypass account approval');
const access = await call('POST','/api/teacher/student-access',{studentId:first.student.id},auth.token);
ok(/^SF-\d+:[a-f0-9]{64}$/.test(access.accessCode), 'teacher can issue a private device recovery code');
// The helper reuses cached credentials; verify the new-device flow directly.
const imported = await fetch(B+'/api/student/enter',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username:'Jescel',studentId:first.student.id,studentToken:access.accessCode.split(':')[1]})});
ok(imported.status === 200 && (await imported.json()).student.id === first.student.id, 'new device restores the original student with the access code');
const revoked = await fetch(B+'/api/student/enter',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username:'Jescel',...originalIdentity})});
ok(revoked.status === 401, 'recovery replaces previous device credentials');
const missingConfirmation = await fetch(B+'/api/teacher/register',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username:'MissingConfirm',password:'secret123'})});
ok(missingConfirmation.status === 403, 'registration cannot bypass account approval without confirmation');
const duplicateIdentity = {studentId: duplicate.student.id, studentToken: duplicate.studentToken};
const roster = await call('GET', '/api/teacher/roster', null, auth.token);
const newStudent = roster.students.find(student => student.id === duplicate.student.id);
ok(newStudent?.online && newStudent.overallProgress === 0, 'unenrolled new profile appears online before any gameplay');
ok((await call('GET', '/api/teacher/roster', null, duplicate.studentToken)).status === 401, 'student cannot read the shared roster');
const monitored = await call('GET', '/api/teacher/roster/student?id=' + first.student.id, null, auth.token);
ok(monitored.student.level === 2 && monitored.student.currentStation === 'libuacan' &&
  monitored.student.overallProgress === 100 && monitored.student.visitedStations.includes('libuacan'),
  'teacher sees the restored level, last station, and completed progress for the original ID');
ok(monitored.student.metrics.totalDifficulties === 15 && monitored.student.assessments.some(a => a.finished), 'monitor displays saved results and all game difficulties');
const reviewed = monitored.student.assessments.find(attempt => attempt.id === finished.id);
const reviewedRetry = monitored.student.assessments.find(attempt => attempt.id === retry.id);
ok(reviewed.recordedAt && reviewed.questions.every((question, index) => {
  const source = finished.questions[index];
  return question.submittedAnswer === source.options[finished.answers[index].selected] &&
    question.correctAnswer === source.options[source.answer] &&
    question.correct === (index < 3) && question.explanation === source.explanation;
}), 'monitor shows the actual submitted choices, answer key, and feedback in attempt order');
ok(reviewedRetry.questions.every(question => question.correct === false), 'monitor preserves incorrect answers across separate attempts');
ok((await call('GET', '/api/teacher/roster/student?id=' + first.student.id, null, duplicate.studentToken)).status === 401, 'student cannot access teacher answer review');
ok((await call('POST', '/api/student/presence', {...duplicateIdentity, stationId: 'home'})).status === 200, 'student visit is persisted');
let freshDetail = await call('GET', '/api/teacher/roster/student?id=' + duplicate.student.id, null, auth.token);
ok(freshDetail.student.currentStation === 'home' && freshDetail.student.lastActivity && freshDetail.student.visitedStations.includes('home'), 'station visit appears before the first assessment');
ok(freshDetail.student.assessments.length === 0 && freshDetail.student.stationVisits.some(visit => visit.stationId === 'home' && visit.date > 0), 'same-name profile has its own empty answer history and dated activity');
const shuffledQuestions = finished.questions.map(question => ({
  ...question, options: [...question.options].reverse(), answer: 3 - question.answer,
}));
const partial = {
  ...finished, id: 'partial', questions: shuffledQuestions, finished: false,
  answers: [{ questionId: shuffledQuestions[0].id, selected: 0 }],
};
await call('PUT', '/api/student/save', { ...duplicateIdentity, data: data({ attempts: { [key]: partial } }) });
const partialDetail = await call('GET', '/api/teacher/roster/student?id=' + duplicate.student.id, null, auth.token);
const partialReview = partialDetail.student.assessments[0];
ok(partialReview.answered === 1 && !partialReview.finished &&
  partialReview.questions[0].submittedAnswer === shuffledQuestions[0].options[0] &&
  partialReview.questions[1].submittedAnswer === null && partialReview.questions[1].correct === null,
  'monitor honors shuffled option order and distinguishes unanswered questions in a partial attempt');
await call('POST', '/api/student/logout', duplicateIdentity);
await call('POST', '/api/student/presence', duplicateIdentity);
freshDetail = await call('GET', '/api/teacher/roster/student?id=' + duplicate.student.id, null, auth.token);
ok(!freshDetail.student.online, 'logout preserves the account and prevents a late heartbeat marking it online');
await call('POST', '/api/student/enter', {username: 'Jescel', ...duplicateIdentity, selectProfile: true});
freshDetail = await call('GET', '/api/teacher/roster/student?id=' + duplicate.student.id, null, auth.token);
ok(freshDetail.student.online, 'returning student appears online');
const profile = await call('PUT', '/api/teacher/me', {fullName: 'Maria Cruz', email: 'maria@example.test'}, auth.token);
const savedProfile = await call('GET', '/api/teacher/me', null, auth.token);
ok(profile.fullName === 'Maria Cruz' && savedProfile.email === 'maria@example.test' && savedProfile.username === credentials.username, 'teacher profile saves without changing the sign-in username');
const deleteTarget = {studentId: duplicate.student.id};
ok((await call('DELETE', '/api/teacher/roster/student', deleteTarget, duplicate.studentToken)).status === 401, 'student cannot delete an account');
ok((await call('DELETE', '/api/teacher/roster/student', deleteTarget, auth.token)).status === 200, 'teacher can archive the selected account');
const updatedRoster = await call('GET', '/api/teacher/roster', null, auth.token);
ok(!updatedRoster.students.some(s => s.id === duplicate.student.id) && updatedRoster.students.some(s => s.id === first.student.id), 'deletion removes only the selected matching-name student');
const archivedLogin = await fetch(B + '/api/student/enter', {
  method: 'POST', headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ username: 'Jescel', ...duplicateIdentity }),
});
ok(archivedLogin.status === 401, 'archived student credentials are revoked');
ok((await call('GET', '/api/teacher/roster/student?id=' + duplicate.student.id, null, auth.token)).status === 404, 'archived profile is inaccessible from the monitor');

const registration = { username: 'New Learner', gender: 'male', avatarId: 'blue', registrationKey: randomBytes(32).toString('hex') };
async function sendRegistration(body) {
  const response = await fetch(B + '/api/student/create', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  return { status: response.status, ...(await response.json()) };
}
const [registered, repeated] = await Promise.all([sendRegistration(registration), sendRegistration(registration)]);
ok(registered.student?.id === repeated.student?.id && registered.studentToken === repeated.studentToken && registered.exists !== repeated.exists,
  'concurrent registration retries return one permanent student ID and credential');
const changedName = { ...registration, username: 'Another Name' };
ok((await sendRegistration(changedName)).status === 409, 'the same registration key cannot create a second name');
const sameSession = { ...changedName, newProfile: true, studentId: registered.student.id, studentToken: registered.studentToken };
ok((await sendRegistration(sameSession)).status === 409, 'attached student credentials cannot create a separate account');
ok((await call('POST', '/api/student/enter', sameSession)).status === 409, 'sign-in rejects an unfamiliar name paired with an existing credential');
ok((await call('GET', '/api/teacher/roster', null, auth.token)).students.filter(student => student.displayName === registration.username).length === 1,
  'refreshing the teacher roster still shows one record for the new student');
const restartedEnter = await fetch(B + '/api/student/enter', {
  method: 'POST', headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ username: registration.username, registrationKey: registration.registrationKey }),
});
ok((await restartedEnter.json()).student.id === registered.student.id, 'sign-in recovers a committed registration after a lost response');

const originalToken = randomBytes(32).toString('hex');
const newerToken = randomBytes(32).toString('hex');
for (const [id, name, token] of [[32, 'hugjh', originalToken], [53, 'hugjh#53', newerToken], [54, 'hugjh#54', newerToken]]) {
  const savedProgress = id === 32 ? Object.fromEntries(Object.keys(attempts).slice(0, 12).map(key => [key, 3])) : {};
  fixtureDb.prepare(`INSERT INTO students (id, username, display_name, name_key, gender, avatar_id, data, access_hash, current_station)
    VALUES (?, ?, 'hugjh', 'hugjh', 'male', 'blue', ?, ?, 'church')`)
    .run(id, name, JSON.stringify(data({ coins: id === 32 ? 625 : 300, energy: 26, progress: savedProgress, scores: { 'home:easy:0': id === 32 ? 500 : 0 } })),
      createHash('sha256').update(token).digest('hex'));
}
const originalLogin = { username: ' HUGJH ', studentId: 32, studentToken: originalToken };
ok((await call('POST', '/api/student/name-status', { username: ' HUGJH ' })).status === 'registered' &&
  (await call('POST', '/api/student/name-status', { username: 'Unused Name' })).status === 'available',
  'live name checks distinguish registered and unused names');
const enterWithId = body => call('POST', '/api/student/sign-in', body);
ok((await enterWithId({ username: 'hugjh' })).status === 400, 'existing student must enter an ID');
ok((await enterWithId({ ...originalLogin, studentId: 99999 })).error?.startsWith('Incorrect Student ID.'),
  'incorrect ID is rejected with the requested message');
const missingAccount = await enterWithId({ ...originalLogin, username: 'Other Name' });
ok(missingAccount.status === 404 && missingAccount.error === 'Student account not found.', 'an unknown name reports that the account was not found');
ok((await enterWithId({ ...originalLogin, username: 'Jescel' })).status === 401, 'a student ID must match the submitted name');
const freshDeviceLogin = await enterWithId({ username: 'hugjh', studentId: 32 });
ok(freshDeviceLogin.status === 200 && freshDeviceLogin.student.id === 32 &&
  freshDeviceLogin.studentToken && freshDeviceLogin.student.coins === 625,
  'matching name and ID open the original student on a new device without a teacher code');
ok((await call('POST', '/api/student/presence', {
  studentId: 32, studentToken: freshDeviceLogin.studentToken,
})).status === 200, 'the device credential authorizes subsequent game requests');
ok((await enterWithId(originalLogin)).student.id === 32, 'matching name and ID sign in using the saved credential');
const recovered = await call('POST', '/api/student/enter', originalLogin);
ok(recovered.status === 200 && recovered.student.id === 32 && recovered.student.displayName === 'hugjh' &&
  recovered.student.coins === 625 && recovered.student.energy === 26 && recovered.student.currentStation === 'church',
  'typing the existing name with its saved credential opens SF-32 and restores progress');
ok((await call('POST', '/api/student/enter', { ...originalLogin, studentId: 53, studentToken: newerToken })).status === 409,
  'plain name sign-in never silently substitutes a newer duplicate for SF-32');
ok((await call('POST', '/api/student/enter', { ...originalLogin, studentId: 53, studentToken: newerToken, selectProfile: true })).student.id === 53,
  'explicitly selecting a legacy duplicate by ID still opens that account');
const anonymousEnter = await fetch(B + '/api/student/enter', {
  method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: 'hugjh' }),
});
ok(anonymousEnter.status === 409 &&
  (await sendRegistration({ username: 'Hugjh', gender: 'male', avatarId: 'blue', newProfile: true })).status === 409,
  'an existing name cannot enter registration or use the old separate-profile bypass');
await call('POST', '/api/student/logout', originalLogin);
const signedBackIn = await enterWithId(originalLogin);
const originalDetail = await call('GET', '/api/teacher/roster/student?id=32', null, auth.token);
ok(signedBackIn.student.id === 32 && signedBackIn.student.coins === 625 &&
  originalDetail.student.level === 3 && originalDetail.student.overallProgress === 80,
  'SF-32 retains Level 3 and 80% progress after logout and sign-in');
ok((await call('POST', '/api/teacher/roster/access-code', { studentId: 32 }, newerToken)).status === 401,
  'students cannot issue recovery codes');
const originalAccess = await call('POST', '/api/teacher/roster/access-code', { studentId: 32 }, auth.token);
ok((await call('POST', '/api/student/presence', {
  studentId: 32, studentToken: freshDeviceLogin.studentToken,
})).status === 401, 'teacher credential rotation revokes issued device credentials');
ok((await enterWithId({ username: 'hugjh', studentId: 32, studentToken: originalAccess.accessCode.split(':')[1] })).student.id === 32,
  'teacher-issued code opens the original unenrolled record on a new device');
const race = await Promise.all(['New Name', ' new   name '].map(username => sendRegistration({
  username, gender: 'male', avatarId: 'blue', registrationKey: randomBytes(32).toString('hex'),
})));
ok(race.map(result => result.status).sort().join(',') === '200,409', 'simultaneous registrations with different keys and the same normalized name create only one ID');
const finalRoster = await call('GET', '/api/teacher/roster', null, auth.token);
ok(finalRoster.students.filter(student => student.displayName === 'hugjh').map(student => student.id).join(',') === '32,53,54',
  'teacher roster still contains exactly the original three legacy records');
// After the primary fixtures are verified, confirm v1 records remain reviewable with v2.
const { gunzipSync } = await import('node:zlib');
const v1Banks = JSON.parse(gunzipSync(fs.readFileSync('server/legacy-question-bank.json.gz')));
const v1Question = v1Banks.home.easy[0];
const v1Attempt = {
  id: 'retained-v1-assessment', stationId: 'home', mode: 'easy',
  questions: [v1Question], answers: [{ questionId: v1Question.id, selected: v1Question.answer }],
  finished: true, startedAt: retry.startedAt + 1000,
};
const v1Save = await call('PUT', '/api/student/save', {
  studentId: createdStudentId, studentToken: access.accessCode.split(':')[1],
  username: 'Jescel', data: data({ attempts: { 'home:easy:100': v1Attempt } }),
});
ok(v1Save.status === 200 && v1Save.student.attempts['home:easy:100'].questions[0].id === v1Question.id,
  'v1 assessment question IDs remain accepted after v2 bank activation');
const finalMonitor = await call('GET', '/api/teacher/roster/student?id=' + createdStudentId, null, auth.token);
const v1Review = finalMonitor.student.assessments.find(attempt => attempt.id === v1Attempt.id);
const v2Review = finalMonitor.student.assessments.find(attempt => attempt.id === finished.id);
ok(v1Review?.questions[0].text === v1Question.en &&
  v1Review.questions[0].submittedAnswer === v1Question.options[v1Question.answer] &&
  v2Review,
  'teacher monitoring retains v1 answers alongside the current v2 assessment');
await stop();
} finally {
  fixtureDb?.close();
  if (proc?.exitCode === null && proc?.signalCode === null) await stop();
  fs.rmSync(path.dirname(DB), {recursive:true, force:true});
}
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
