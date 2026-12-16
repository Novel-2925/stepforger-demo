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
function withDb(operation) {
  const db = new DatabaseSync(process.env.DB_PATH);
  try { return operation(db); } finally { db.close(); }
}
async function check(name, operation) {
  await operation();
  passed++;
  console.log(`PASS ${name}`);
}
async function api(pathname, { token, method = 'GET', origin } = {}) {
  return fetch(base + pathname, {
    method,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(origin ? { Origin: origin } : {}),
    },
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
    assert.deepEqual(await response.json(), { username: TEACHER_EMAIL });
    assert.equal(withDb(db => db.prepare('SELECT id FROM teachers WHERE username = ?').get(TEACHER_EMAIL).id), existingTeacherId);
  });
  await check('different Firebase UID is rejected', async () => {
    withDb(db => db.prepare('DELETE FROM teachers WHERE username = ?').run(TEACHER_EMAIL));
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
    assert.deepEqual(await response.json(), { username: TEACHER_EMAIL });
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
