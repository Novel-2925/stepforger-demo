import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

if (process.argv[2] !== '--worker') {
  const script = fileURLToPath(import.meta.url);
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'stepforger-firebase-http-'));
  const result = spawnSync(process.execPath, [script, '--worker'], {
    encoding: 'utf8',
    env: { ...process.env, NODE_ENV: 'test', DB_PATH: path.join(tempDir, 'stepforger.db') },
  });
  process.stdout.write(result.stdout ?? '');
  process.stderr.write(result.stderr ?? '');
  fs.rmSync(tempDir, { recursive: true, force: true });
  if (result.error) throw result.error;
  process.exit(result.status ?? 1);
}

const PROJECT_ID = 'stepforger-b4ae8';
const TEACHER_UID = 'XDqPX0EoQmdr61QBFjuUxaeqVFW2';
const TEACHER_EMAIL = 'mimingkobi@gmail.com';
const now = Date.now();
const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
const publicCertificate = publicKey.export({ type: 'spki', format: 'pem' });
const { createApiServer } = await import('./index.mjs');
const { DatabaseSync } = await import('node:sqlite');
const seedDb = new DatabaseSync(process.env.DB_PATH);
const existingTeacherId = Number(seedDb.prepare('INSERT INTO teachers (username, salt, password_hash) VALUES (?, ?, ?)')
  .run(TEACHER_EMAIL, 'test-salt', 'test-hash').lastInsertRowid);
seedDb.close();

const { createFirebaseIdTokenVerifier, FirebaseTokenVerifierUnavailableError } = await import('./firebase-auth.mjs');
const verifyFirebaseIdToken = createFirebaseIdTokenVerifier({
  projectId: PROJECT_ID,
  teacherUid: TEACHER_UID,
  now: () => now,
  fetcher: async () => new Response(JSON.stringify({ 'http-test-key': publicCertificate }), {
    status: 200,
    headers: { 'cache-control': 'public, max-age=300', 'content-type': 'application/json' },
  }),
});

function makeToken({ uid = TEACHER_UID, email = TEACHER_EMAIL } = {}) {
  const header = Buffer.from(JSON.stringify({ alg: 'RS256', kid: 'http-test-key', typ: 'JWT' })).toString('base64url');
  const claims = Buffer.from(JSON.stringify({
    aud: PROJECT_ID,
    iss: `https://securetoken.google.com/${PROJECT_ID}`,
    sub: uid,
    exp: Math.floor(now / 1000) + 3600,
    iat: Math.floor(now / 1000),
    auth_time: Math.floor(now / 1000),
    email,
  })).toString('base64url');
  const message = `${header}.${claims}`;
  return `${message}.${crypto.sign('RSA-SHA256', Buffer.from(message), privateKey).toString('base64url')}`;
}

const server = createApiServer({ enforceFirebaseAuth: true, verifyFirebaseToken: verifyFirebaseIdToken });
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const base = `http://127.0.0.1:${server.address().port}`;
let passed = 0;
let eventStudent;
function withDb(operation) {
  const db = new DatabaseSync(process.env.DB_PATH);
  try { return operation(db); } finally { db.close(); }
}
async function check(name, operation) {
  await operation();
  passed++;
  console.log(`PASS ${name}`);
}
async function api(pathname, { token, method = 'GET', origin, body } = {}) {
  return fetch(base + pathname, {
    method,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(origin ? { Origin: origin } : {}),
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

try {
  await check('missing Firebase token is rejected on teacher route', async () => {
    const response = await api('/api/teacher/me');
    assert.equal(response.status, 401);
  });
  await check('legacy username/password login endpoint is disabled in Firebase mode', async () => {
    const response = await api('/api/teacher/login', { method: 'POST' });
    assert.equal(response.status, 410);
  });
  await check('public teacher registration is disabled in Firebase mode', async () => {
    const response = await api('/api/teacher/register', { method: 'POST' });
    assert.equal(response.status, 403);
  });
  await check('valid signed token for configured teacher opens existing teacher record', async () => {
    const response = await api('/api/teacher/me', { token: makeToken() });
    assert.equal(response.status, 200);
    const profile = await response.json();
    assert.equal(profile.username, TEACHER_EMAIL);
    assert.equal(profile.email, TEACHER_EMAIL);
    assert.equal(profile.fullName, '');
    assert.equal(typeof profile.createdAt, 'string');
    assert.equal(withDb(db => db.prepare('SELECT id FROM teachers WHERE username = ?').get(TEACHER_EMAIL).id), existingTeacherId);
  });
  await check('teacher profile update is authenticated and returns normalized fields', async () => {
    const response = await api('/api/teacher/me', { token: makeToken(), method: 'PUT', body: { fullName: 'Miming Kobi', email: TEACHER_EMAIL } });
    assert.equal(response.status, 200);
    const profile = await response.json();
    assert.equal(profile.fullName, 'Miming Kobi');
    assert.equal(profile.email, TEACHER_EMAIL);
    const changedEmail = await api('/api/teacher/me', { token: makeToken(), method: 'PUT', body: { fullName: 'Miming Kobi', email: 'someone@example.com' } });
    assert.equal(changedEmail.status, 400);
  });
  await check('empty roster returns a safe empty collection', async () => {
    const response = await api('/api/teacher/students', { token: makeToken() });
    assert.equal(response.status, 200);
    assert.deepEqual((await response.json()).students, []);
  });
  await check('roster event stream rejects requests without Firebase authentication', async () => {
    const response = await api('/api/teacher/roster/events');
    assert.equal(response.status, 401);
  });
  await check('authenticated roster event stream reports connection and new registrations', async () => {
    const response = await api('/api/teacher/roster/events', { token: makeToken() });
    assert.equal(response.status, 200);
    assert.match(response.headers.get('content-type') ?? '', /text\/event-stream/);
    const reader = response.body.getReader();
    const connected = await reader.read();
    assert.match(new TextDecoder().decode(connected.value), /data: connected/);
    const created = await api('/api/student/create', { method: 'POST', body: { username: 'EventStudent', gender: 'female', avatarId: 'purple' } });
    assert.equal(created.status, 200);
    eventStudent = await created.json();
    const registered = await reader.read();
    assert.match(new TextDecoder().decode(registered.value), /data: registered/);
    await reader.cancel();
  });
  await check('student archive hides roster row but preserves the student record', async () => {
    const classResponse = await api('/api/teacher/classrooms', {
      token: makeToken(), method: 'POST', body: { name: 'Integration class', grade: '5', section: 'A' },
    });
    assert.equal(classResponse.status, 200);
    const classroom = await classResponse.json();
    const enrollment = await api('/api/student/enroll', {
      method: 'POST',
      body: { studentId: eventStudent.student.id, studentToken: eventStudent.studentToken, code: classroom.code },
    });
    assert.equal(enrollment.status, 200);
    const students = await api('/api/teacher/students', { token: makeToken() });
    const student = (await students.json()).students[0];
    assert.equal(student.displayName, 'EventStudent');
    const recovery = await api('/api/teacher/student-access', { token: makeToken(), method: 'POST', body: { studentId: student.id } });
    assert.equal(recovery.status, 200);
    assert.match((await recovery.json()).accessCode, new RegExp(`^SF-${student.id}:`));
    const before = withDb(db => db.prepare('SELECT data, access_hash FROM students WHERE id = ?').get(student.id));
    withDb(db => db.prepare('INSERT INTO attempt_history (student_id, attempt_id, station_id, mode, data) VALUES (?, ?, ?, ?, ?)')
      .run(student.id, 'archive-history', 'home', 'easy', '{"preserved":true}'));
    const response = await api('/api/teacher/roster/student', { token: makeToken(), method: 'DELETE', body: { studentId: student.id } });
    assert.equal(response.status, 200);
    assert.equal((await response.json()).archived, true);
    const after = withDb(db => db.prepare('SELECT data, access_hash, deleted_at FROM students WHERE id = ?').get(student.id));
    assert.ok(after.deleted_at);
    assert.equal(after.data, before.data);
    assert.equal(after.access_hash, before.access_hash);
    const roster = await api('/api/teacher/students', { token: makeToken() });
    assert.deepEqual((await roster.json()).students, []);
    assert.equal((await api(`/api/teacher/student?id=${student.id}`, { token: makeToken() })).status, 404);
    const count = withDb(db => db.prepare('SELECT COUNT(*) AS count FROM students WHERE id = ?').get(student.id).count);
    assert.equal(count, 1);
    const history = withDb(db => db.prepare('SELECT data FROM attempt_history WHERE student_id = ? AND attempt_id = ?').get(student.id, 'archive-history'));
    assert.deepEqual(JSON.parse(history.data), { preserved: true });
  });
  await check('different Firebase UID is rejected', async () => {
    withDb(db => {
      db.prepare('DELETE FROM enrollments WHERE class_id IN (SELECT id FROM classrooms WHERE teacher_id IN (SELECT id FROM teachers WHERE username = ?))').run(TEACHER_EMAIL);
      db.prepare('DELETE FROM classrooms WHERE teacher_id IN (SELECT id FROM teachers WHERE username = ?)').run(TEACHER_EMAIL);
      db.prepare('DELETE FROM teachers WHERE username = ?').run(TEACHER_EMAIL);
    });
    const response = await api('/api/teacher/me', { token: makeToken({ uid: 'another-uid' }) });
    assert.equal(response.status, 401);
    assert.equal(withDb(db => db.prepare('SELECT COUNT(*) AS count FROM teachers').get().count), 0);
  });
  await check('different Firebase email is forbidden', async () => {
    const response = await api('/api/teacher/me', { token: makeToken({ email: 'other@example.com' }) });
    assert.equal(response.status, 403);
    assert.equal(withDb(db => db.prepare('SELECT COUNT(*) AS count FROM teachers').get().count), 0);
  });
  await check('tampered Firebase token is rejected', async () => {
    const token = makeToken();
    const parts = token.split('.');
    parts[2] = `${parts[2][0] === 'A' ? 'B' : 'A'}${parts[2].slice(1)}`;
    const response = await api('/api/teacher/me', { token: parts.join('.') });
    assert.equal(response.status, 401);
    assert.equal(withDb(db => db.prepare('SELECT COUNT(*) AS count FROM teachers').get().count), 0);
  });
  await check('valid Firebase user creates a missing linked teacher row with a hash only', async () => {
    const response = await api('/api/teacher/me', { token: makeToken() });
    assert.equal(response.status, 200);
    assert.equal((await response.json()).email, TEACHER_EMAIL);
    const row = withDb(db => db.prepare('SELECT username, salt, password_hash FROM teachers WHERE username = ?').get(TEACHER_EMAIL));
    assert.equal(row.username, TEACHER_EMAIL);
    assert.equal(row.salt.length, 32);
    assert.match(row.password_hash, /^[a-f0-9]{128}$/);
  });
  await check('simultaneous Firebase first logins create exactly one teacher row', async () => {
    withDb(db => db.prepare('DELETE FROM teachers WHERE username = ?').run(TEACHER_EMAIL));
    const responses = await Promise.all(Array.from({ length: 12 }, () => api('/api/teacher/me', { token: makeToken() })));
    assert.ok(responses.every(response => response.status === 200));
    assert.equal(withDb(db => db.prepare('SELECT COUNT(*) AS count FROM teachers WHERE username = ? COLLATE NOCASE').get(TEACHER_EMAIL).count), 1);
  });
  await check('authorized Firebase Hosting origin receives restricted CORS headers', async () => {
    const response = await api('/api/teacher/me', { method: 'OPTIONS', origin: 'https://stepforger-teacher-dashboard.web.app' });
    assert.equal(response.status, 204);
    assert.equal(response.headers.get('access-control-allow-origin'), 'https://stepforger-teacher-dashboard.web.app');
    assert.match(response.headers.get('access-control-allow-headers') ?? '', /authorization/i);
  });
  await check('localhost teacher origin receives CORS headers', async () => {
    const response = await api('/api/teacher/me', { method: 'OPTIONS', origin: 'http://localhost:5174' });
    assert.equal(response.headers.get('access-control-allow-origin'), 'http://localhost:5174');
  });
  await check('unlisted teacher origin receives no CORS permission', async () => {
    const response = await api('/api/teacher/me', { method: 'OPTIONS', origin: 'https://unlisted.example' });
    assert.equal(response.headers.get('access-control-allow-origin'), null);
  });
  await check('student name check remains public and works without teacher authentication', async () => {
    const response = await fetch(base + '/api/student/enter', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'NewStudent' }),
    });
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { exists: false, username: 'NewStudent' });
  });
  await check('certificate provider failure returns retryable 503', async () => {
    const unavailable = createApiServer({
      enforceFirebaseAuth: true,
      verifyFirebaseToken: async () => { throw new FirebaseTokenVerifierUnavailableError('test'); },
    });
    await new Promise(resolve => unavailable.listen(0, '127.0.0.1', resolve));
    try {
      const response = await fetch(`http://127.0.0.1:${unavailable.address().port}/api/teacher/me`, {
        headers: { Authorization: `Bearer ${makeToken()}` },
      });
      assert.equal(response.status, 503);
    } finally {
      await new Promise((resolve, reject) => unavailable.close(error => error ? reject(error) : resolve()));
    }
  });
} finally {
  await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
}

console.log(`\n${passed} passed, 0 failed`);
