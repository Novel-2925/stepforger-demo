// End-to-end API test: node server/test.mjs   (starts its own server on a temp database)
import { spawn } from 'node:child_process';
import fs from 'node:fs';
const PORT = 3077, DB = '/tmp/sf-test.db', B = `http://localhost:${PORT}`;
for (const f of [DB, DB + '-wal', DB + '-shm']) fs.rmSync(f, { force: true });
let proc;
const start = async () => { proc = spawn('node', ['server/index.mjs'], { env: { ...process.env, NODE_ENV: 'test', PORT, DB_PATH: DB }, stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 1200)); };
const stop = async () => { proc.kill(); await new Promise((r) => setTimeout(r, 400)); };
const identities = new Map();
const call = async (m, p, body, token) => {
  if (p === '/api/teacher/register' && body.confirmPassword === undefined) body = {...body, confirmPassword:body.password};
  if (body?.username && !body.newProfile && p.startsWith('/api/student/')) body = {...body, ...identities.get(body.username.toLowerCase())};
  const r = await fetch(B + p, { method: m, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const result = {status: r.status, ...(await r.json())};
  if (result.studentToken) identities.set(result.student.displayName.toLowerCase(), {studentId: result.student.id, studentToken: result.studentToken});
  return result;
};
let pass = 0, fail = 0;
const ok = (c, name) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + name); };
const data = (o = {}) => ({ equipped: { hat: 'hat-none', face: 'face-smile', shirt: 'shirt-noob', pants: 'pants-noob' }, coins: 300, energy: 30, energyUpdatedAt: Date.now(), hints: 2, heartBoosts: 0, owned: ['hat-none'], progress: {}, scores: {}, ...o });

await start();
// Teacher
let r = await call('POST', '/api/teacher/register', { username: 'Ms.Cruz', password: 'abc' }); ok(r.status === 400, 'short password rejected');
r = await call('POST', '/api/teacher/register', { username: 'Ms.Cruz', password: 'secret123' }); ok(r.status === 200 && r.token, 'teacher register (username+password only)');
const t1 = r.token;
r = await call('POST', '/api/teacher/register', { username: 'ms.cruz', password: 'other123' }); ok(r.status === 409, 'duplicate teacher username rejected (case-insensitive)');
r = await call('GET', '/api/teacher/students'); ok(r.status === 401, 'student list requires teacher login');
r = await call('GET', '/api/teacher/students', null, 'bogus'); ok(r.status === 401, 'bogus token rejected');
r = await call('POST', '/api/teacher/logout', {}, t1); ok(r.status === 200, 'teacher logout');
r = await call('GET', '/api/teacher/me', null, t1); ok(r.status === 401, 'token invalid after logout');
r = await call('POST', '/api/teacher/login', { username: 'Ms.Cruz', password: 'wrong' }); ok(r.status === 401, 'wrong password rejected');
r = await call('POST', '/api/teacher/login', { username: 'Ms.Cruz', password: 'secret123' }); ok(r.status === 200 && r.token, 'login again after logout with same credentials');
r = await call('POST', '/api/teacher/register', { username: 'Mr.Reyes', password: 'pass1234' }); ok(r.status === 200, 'second teacher account can be created');
const t2 = r.token;
const sql = new (await import('node:sqlite')).DatabaseSync(DB);
const row = sql.prepare("SELECT password_hash FROM teachers WHERE username='Ms.Cruz'").get();
ok(!row.password_hash.includes('secret123') && row.password_hash.length === 128, 'password stored as scrypt hash, not plaintext'); sql.close();

// Students
r = await call('POST', '/api/student/enter', { username: 'Jescel' }); ok(r.exists === false, 'unknown username -> not existing (new profile flow)');
r = await call('POST', '/api/student/create', { username: 'Jescel', gender: 'female', avatarId: 'purple', data: data() }); ok(r.status === 200 && r.student.avatarId === 'purple' && r.student.gender === 'female', 'create Jescel with gender + avatar');
r = await call('GET', '/api/teacher/students', null, t2); ok(r.students.length === 1 && r.students[0].displayName === 'Jescel', 'student auto-appears in teacher list (any teacher)');
r = await call('PUT', '/api/student/save', { username: 'Jescel', data: data({ coins: 450, progress: { 'home:easy:0': 3, 'home:easy:1': 2 }, scores: { 'home:easy:0': 50, 'home:easy:1': 50 } }) }); ok(r.status === 200, 'progress saved');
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
r = await call('GET','/api/teacher/students',null,t2);
ok(r.students.find(s=>s.displayName==='Jescel').equipped.hair===outfit.hair,'teacher records include customized avatar');

// Persistence across server restart (simulates refresh / other device)
await stop(); await start();
r = await call('POST', '/api/teacher/login', { username: 'Ms.Cruz', password: 'secret123' }); ok(r.status === 200, 'teacher login works after server restart');
const t3 = r.token;
r = await call('GET', '/api/teacher/students', null, t3);
ok(r.students.length === 2 && r.students.find((s) => s.displayName === 'Jescel').progress['home:easy:1'] === 2, 'students + latest progress loaded after restart');
r = await call('POST', '/api/student/enter', { username: 'Jescel' }); ok(r.exists && r.student.progress['home:easy:0'] === 3, 'student profile reused after restart');
ok(Object.keys(r.student.attempts).length === 15 && r.student.attempts[key].answers.every(a => !a.correct), 'all 15 attempts and incorrect answers survive restart');
ok(Object.entries(outfit).every(([slot,id])=>r.student.equipped[slot]===id) && r.student.coins===160,'all six customization slots survive server restart');
// Protected monitoring, credential isolation, and same-name records.
const auth = await call('POST', '/api/teacher/login', {username:'Ms.Cruz', password:'secret123'});
const first = await call('POST', '/api/student/enter', {username:'Jescel'});
const originalIdentity = {...identities.get('jescel')};
const duplicate = await call('POST', '/api/student/create', {username:'Jescel', gender:'female', avatarId:'blue', newProfile:true});
ok(duplicate.student.id !== first.student.id && duplicate.student.displayName === first.student.displayName, 'same display names have separate permanent student ids');
const denied = await fetch(B+'/api/student/enter', {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username:'Jescel',studentId:first.student.id,studentToken:duplicate.studentToken})});
ok(denied.status === 401, 'student credential cannot access another student');
const noCredential = await fetch(B+'/api/student/save', {method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({username:'Jescel',data:data()})});
ok(noCredential.status === 401, 'saving by another student name without credentials is rejected');
const protectedDetail = await call('GET', '/api/teacher/student?id='+first.student.id);
ok(protectedDetail.status === 401, 'individual progress is teacher protected');
const detail = await call('GET', '/api/teacher/student?id='+first.student.id, undefined, auth.token);
ok(detail.student.metrics.questionsAnswered >= 75 && detail.student.metrics.correct + detail.student.metrics.incorrect === detail.student.metrics.questionsAnswered, 'detail counts are derived from saved attempt history');
const queried = await call('GET', '/api/teacher/students?search=jEsC&sort=stars', undefined, auth.token);
ok(queried.students.length === 2 && queried.students[0].metrics.stars >= queried.students[1].metrics.stars, 'server search is partial, case insensitive and sortable');
const stats = await call('GET','/api/teacher/dashboard',undefined,auth.token);
ok(stats.totalStudents === 3 && stats.activeStudents === 1 && stats.totalStars === detail.student.metrics.stars && stats.averageProgress >= 0, 'dashboard statistics reflect actual saved students and gameplay activity');
const mismatch = await call('POST','/api/teacher/register',{username:'Mismatch',password:'secret123',confirmPassword:'different'});
ok(mismatch.status === 400, 'registration rejects mismatched passwords');
const access = await call('POST','/api/teacher/student-access',{studentId:first.student.id},auth.token);
ok(/^SF-\d+:[a-f0-9]{64}$/.test(access.accessCode), 'teacher can issue a private device recovery code');
// The helper reuses cached credentials; verify the new-device flow directly.
const imported = await fetch(B+'/api/student/enter',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username:'Jescel',studentId:first.student.id,studentToken:access.accessCode.split(':')[1]})});
ok(imported.status === 200 && (await imported.json()).student.id === first.student.id, 'new device restores the original student with the access code');
const revoked = await fetch(B+'/api/student/enter',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username:'Jescel',...originalIdentity})});
ok(revoked.status === 401, 'recovery replaces previous device credentials');
const missingConfirmation = await fetch(B+'/api/teacher/register',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username:'MissingConfirm',password:'secret123'})});
ok(missingConfirmation.status === 400, 'registration requires password confirmation on the backend');
await stop();
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
