// StepForger backend: persistent shared storage (SQLite) + JSON API + static hosting of the built game.
// Zero extra dependencies: uses Node's built-in http, crypto and node:sqlite (Node 22.5+).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { gunzipSync } from 'node:zlib';
import { createNarrationService } from './narration.mjs';
import { classroomRoutes } from './classrooms.mjs';
import { createFirebaseIdTokenVerifier, FirebaseTokenVerifierUnavailableError, InvalidFirebaseIdTokenError } from './firebase-auth.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT ?? 3001);
const DB_PATH = process.env.DB_PATH ?? path.join(__dirname, 'data', 'stepforger.db');
const DIST = path.resolve(process.env.STUDENT_DIST ?? path.join(__dirname, '..', 'flutter-deploy'));
const FIREBASE_PROJECT_ID = process.env.FIREBASE_PROJECT_ID ?? 'stepforger-b4ae8';
const FIREBASE_TEACHER_UID = process.env.FIREBASE_TEACHER_UID ?? 'XDqPX0EoQmdr61QBFjuUxaeqVFW2';
const FIREBASE_TEACHER_EMAIL = (process.env.FIREBASE_TEACHER_EMAIL ?? 'mimingkobi@gmail.com').trim().toLowerCase();
const verifyFirebaseIdToken = createFirebaseIdTokenVerifier({
  projectId: FIREBASE_PROJECT_ID,
  teacherUid: FIREBASE_TEACHER_UID,
});

fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
const db = new DatabaseSync(DB_PATH);
db.exec(`
  PRAGMA busy_timeout = 5000;
  PRAGMA journal_mode = WAL;
  CREATE TABLE IF NOT EXISTS teachers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE COLLATE NOCASE,
    salt TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS teacher_sessions (
    token_hash TEXT PRIMARY KEY,
    teacher_id INTEGER NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS students (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE COLLATE NOCASE,
    gender TEXT NOT NULL CHECK (gender IN ('male','female')),
    avatar_id TEXT NOT NULL,
    data TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
`);

// Additive migration: preserve every existing student id and game-data document.
const columns = new Set(db.prepare('PRAGMA table_info(students)').all().map(c => c.name));
for (const [name, type] of [
  ['display_name', 'TEXT'], ['access_hash', 'TEXT'], ['last_activity', 'TEXT'],
  ['deleted_at', 'TEXT'], ['last_seen', 'INTEGER'], ['last_login', 'INTEGER'],
  ['signed_out', 'INTEGER'], ['current_station', 'TEXT'], ['registration_hash', 'TEXT'], ['name_key', 'TEXT'],
]) {
  if (!columns.has(name)) db.exec(`ALTER TABLE students ADD COLUMN ${name} ${type}`);
}
db.exec(`UPDATE students SET display_name = username WHERE display_name IS NULL;
  CREATE UNIQUE INDEX IF NOT EXISTS students_registration_hash ON students(registration_hash);
  CREATE INDEX IF NOT EXISTS students_name_key ON students(name_key, id);
  CREATE TABLE IF NOT EXISTS student_device_credentials (
    token_hash TEXT PRIMARY KEY,
    student_id INTEGER NOT NULL REFERENCES students(id)
  );
  CREATE INDEX IF NOT EXISTS student_device_credentials_student ON student_device_credentials(student_id);
  CREATE TABLE IF NOT EXISTS attempt_history (
    student_id INTEGER NOT NULL REFERENCES students(id), attempt_id TEXT NOT NULL,
    station_id TEXT NOT NULL, mode TEXT NOT NULL, data TEXT NOT NULL,
    PRIMARY KEY(student_id, attempt_id)
  );
  CREATE TABLE IF NOT EXISTS student_station_visits (
    student_id INTEGER NOT NULL REFERENCES students(id),
    station_id TEXT NOT NULL,
    last_visited INTEGER NOT NULL,
    PRIMARY KEY(student_id, station_id)
  );`);

const AVATARS = ['classic', 'blue', 'red', 'green', 'purple'];
const SESSION_DAYS = 1;
if (!db.prepare('PRAGMA table_info(teachers)').all().some(c => c.name === 'approved')) {
  db.exec('ALTER TABLE teachers ADD COLUMN approved INTEGER NOT NULL DEFAULT 0');
}
const teacherColumns = new Set(db.prepare('PRAGMA table_info(teachers)').all().map(c => c.name));
for (const name of ['full_name', 'email']) {
  if (!teacherColumns.has(name)) db.exec(`ALTER TABLE teachers ADD COLUMN ${name} TEXT`);
}
if (!db.prepare('PRAGMA table_info(attempt_history)').all().some(c => c.name === 'recorded_at')) {
  db.exec('ALTER TABLE attempt_history ADD COLUMN recorded_at TEXT');
}
if (process.argv[2] === '--authorize-teacher') {
  const username = process.argv[3]?.trim();
  const password = fs.readFileSync(0, 'utf8').replace(/\r?\n$/, '');
  if (!username || !/^[a-zA-Z0-9_.@+-]{3,80}$/.test(username) || password.length < 12 || password.length > 128) {
    console.error('Supply a 3?80 character username or email and a 12?128 character password via stdin.');
    process.exit(1);
  }
  const salt = crypto.randomBytes(16).toString('hex');
  transaction(() => {
    db.prepare(`INSERT INTO teachers (username, salt, password_hash, approved) VALUES (?, ?, ?, 1)
      ON CONFLICT(username) DO UPDATE SET salt = excluded.salt, password_hash = excluded.password_hash, approved = 1`)
      .run(username, salt, hashPassword(password, salt));
    db.prepare('DELETE FROM teacher_sessions WHERE teacher_id = (SELECT id FROM teachers WHERE username = ?)').run(username);
  });
  console.log('Teacher authorized.');
  process.exit(0);
}
const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');
const rosterStreams = new Map();
const alreadyRegistered = 'You already have a registered student name. Please use your existing name to continue.';

// ---------- helpers ----------
class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
function transaction(operation) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = operation();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

const cleanName = (v, max) => (typeof v === 'string' ? v.trim().replace(/\s+/g, ' ').slice(0, max) : '');
const studentNameKey = name => cleanName(name, 14).normalize('NFKC').toLowerCase();
transaction(() => {
  const update = db.prepare('UPDATE students SET name_key = ? WHERE id = ?');
  for (const row of db.prepare('SELECT id, display_name FROM students WHERE name_key IS NULL').all()) {
    update.run(studentNameKey(row.display_name), row.id);
  }
});

function hashPassword(password, salt) {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}
function verifyPassword(password, salt, expected) {
  const a = Buffer.from(hashPassword(password, salt), 'hex');
  const b = Buffer.from(expected, 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
function newSession(teacherId) {
  const token = crypto.randomBytes(32).toString('hex');
  db.prepare('INSERT INTO teacher_sessions (token_hash, teacher_id) VALUES (?, ?)').run(sha256(token), teacherId);
  return token;
}
function requireLegacyTeacher(req) {
  const token = (req.headers.authorization ?? '').replace(/^Bearer\s+/i, '');
  if (!token) throw new HttpError(401, 'Please log in as a teacher.');
  const row = db.prepare(
    `SELECT t.id, t.username, s.created_at FROM teacher_sessions s JOIN teachers t ON t.id = s.teacher_id WHERE s.token_hash = ? AND t.approved = 1`
  ).get(sha256(token));
  if (!row) throw new HttpError(401, 'Your session expired. Please log in again.');
  const ageDays = (Date.now() - Date.parse(row.created_at.replace(' ', 'T') + 'Z')) / 86400000;
  if (ageDays > SESSION_DAYS) {
    db.prepare('DELETE FROM teacher_sessions WHERE token_hash = ?').run(sha256(token));
    throw new HttpError(401, 'Your session expired. Please log in again.');
  }
  return { id: row.id, username: row.username, tokenHash: sha256(token) };
}
function requireTeacher(req) {
  if (req.stepforgerTeacher) return req.stepforgerTeacher;
  if (req.enforceFirebaseAuth !== true && process.env.NODE_ENV === 'test') return requireLegacyTeacher(req);
  throw new HttpError(401, 'Please sign in with the authorized Firebase teacher account.');
}
async function authorizeFirebaseTeacher(req, verifier = verifyFirebaseIdToken) {
  const token = (req.headers.authorization ?? '').replace(/^Bearer\s+/i, '');
  if (!token) throw new HttpError(401, 'Please sign in with the authorized Firebase teacher account.');

  let claims;
  try {
    claims = await verifier(token);
  } catch (error) {
    if (error instanceof FirebaseTokenVerifierUnavailableError) {
      throw new HttpError(503, 'Unable to verify your sign-in right now. Please try again.');
    }
    if (error instanceof InvalidFirebaseIdTokenError) {
      throw new HttpError(401, 'Your Firebase sign-in is invalid or expired. Please sign in again.');
    }
    throw error;
  }
  if (typeof claims.email !== 'string' || claims.email.toLowerCase() !== FIREBASE_TEACHER_EMAIL) {
    throw new HttpError(403, 'This Firebase account is not authorized to use the Teacher Dashboard.');
  }

  // The verified Firebase identity is linked to the existing SQLite teacher key,
  // or gets a passwordless legacy row so class ownership remains stable.
  let teacherRow = db.prepare('SELECT id, username FROM teachers WHERE username = ? COLLATE NOCASE').get(FIREBASE_TEACHER_EMAIL)
    ?? db.prepare('SELECT id, username FROM teachers WHERE email = ? COLLATE NOCASE').get(FIREBASE_TEACHER_EMAIL);
  if (!teacherRow) {
    const salt = crypto.randomBytes(16).toString('hex');
    const oneTimeSecret = crypto.randomBytes(32).toString('hex');
    db.prepare('INSERT INTO teachers (username, salt, password_hash) VALUES (?, ?, ?) ON CONFLICT(username) DO NOTHING')
      .run(FIREBASE_TEACHER_EMAIL, salt, hashPassword(oneTimeSecret, salt));
    teacherRow = db.prepare('SELECT id, username FROM teachers WHERE username = ? COLLATE NOCASE').get(FIREBASE_TEACHER_EMAIL);
  }
  if (!teacherRow) throw new HttpError(500, 'The authorized Firebase teacher could not be linked to StepForger.');
  return { id: teacherRow.id, username: teacherRow.username, tokenHash: sha256(token), uid: claims.sub };
}

const num = (v, d, min = 0, max = 1e9) => (Number.isFinite(v) ? Math.min(max, Math.max(min, Math.floor(v))) : d);
const questionBanks = JSON.parse(fs.readFileSync(path.join(__dirname, '../assets/question_bank.json'), 'utf8'));
const legacyQuestions = JSON.parse(gunzipSync(fs.readFileSync(path.join(__dirname, 'legacy-question-bank.json.gz'))));
const knownQuestions = Object.fromEntries(Object.entries(questionBanks).map(([station, difficulties]) => [
  station, Object.fromEntries(Object.entries(difficulties).map(([mode, questions]) => [
    mode, new Map([...legacyQuestions[station][mode], ...questions].map(q => [q.id, q])),
  ])),
]));
const knownQuestionIds = new Set(Object.values(knownQuestions).flatMap(modes => Object.values(modes)).flatMap(bank => [...bank.keys()]));
const masteredScore = a => Math.floor(5 * a.answers.filter(r => r.correct).length / a.questions.length);
function sanitizeAttempts(value) {
  const result = {};
  for (const [key, a] of Object.entries(value ?? {})) {
    if (!a || typeof a.id !== 'string' || !a.id.trim() || key !== `${a.stationId}:${a.mode}:100`) continue;
    const bank = knownQuestions[a.stationId]?.[a.mode];
    if (!(bank instanceof Map)) continue;
    if (!Array.isArray(a.questions) || a.questions.length < 1 || a.questions.length > 5 || new Set(a.questions.map(q => q?.id)).size !== a.questions.length) continue;
    const questions = a.questions.map(q => {
      const original = bank.get(q?.id);
      if (!original || !Array.isArray(q.options) || q.options.length !== 4 || new Set(q.options).size !== 4 || !q.options.every(o => original.options.includes(o))) return null;
      return { ...original, options: q.options, optionsFil: q.options.map(option => original.optionsFil[original.options.indexOf(option)]),
        answer: q.options.indexOf(original.options[original.answer]) };
    });
    if (questions.some(q => !q)) continue;
    const answers = [];
    for (const [i, answer] of (Array.isArray(a.answers) ? a.answers.slice(0, questions.length) : []).entries()) {
      if (!answer || answer.questionId !== questions[i].id || !Number.isInteger(answer.selected) || answer.selected < 0 || answer.selected > 3) break;
      answers.push({ questionId: answer.questionId, selected: answer.selected, correct: answer.selected === questions[i].answer });
    }
    result[key] = { id: String(a.id).slice(0, 100), stationId: a.stationId, mode: a.mode, questions, answers, finished: answers.length === questions.length, startedAt: num(a.startedAt, Date.now(), 0, 1e15) };
  }
  return result;
}
function sanitizeMap(v) {
  const out = {};
  if (v && typeof v === 'object' && !Array.isArray(v)) {
    for (const [k, val] of Object.entries(v)) {
      if (/^[a-z]+:[a-z]+:\d+$/.test(k) && Number.isFinite(val)) out[k] = Math.min(k.endsWith(':100') ? 5 : 1e9, Math.max(0, Math.floor(val)));
    }
  }
  return out;
}
function sanitizeGameData(d = {}) {
  d ??= {};
  const eq = d.equipped && typeof d.equipped === 'object' ? d.equipped : {};
  const strs = (a) => (Array.isArray(a) ? a.filter((x) => typeof x === 'string').slice(0, 500) : []);
  return {
    equipped: {
      hat: String(eq.hat ?? 'hat-none'), face: String(eq.face ?? 'face-smile'),
      shirt: String(eq.shirt ?? 'shirt-noob'), pants: String(eq.pants ?? 'pants-noob')
      ,hair: String(eq.hair ?? 'hair-auto'), shoes: String(eq.shoes ?? 'shoes-white')
    },
    coins: num(d.coins, 300), energy: num(d.energy, 50), energyUpdatedAt: num(d.energyUpdatedAt, Date.now(), 0, 1e15),
    hints: num(d.hints, 2), heartBoosts: num(d.heartBoosts, 0),
    attempts: sanitizeAttempts(d.attempts),
    guideCompleted: d.guideCompleted === true,
    storySeen: [...new Set(strs(d.storySeen).filter(id => id === 'world:intro' || /^(home|school|barangay|church|libuacan):(intro|completion|mode:(easy|normal|hard))$/.test(id)))],
    answeredQuestionIds: [...new Set(Array.isArray(d.answeredQuestionIds) ? d.answeredQuestionIds.filter(id => knownQuestionIds.has(id)) : [])],
    owned: [...new Set([...strs(d.owned), 'hair-auto', 'shoes-white'])], progress: sanitizeMap(d.progress), scores: sanitizeMap(d.scores)
  };
}
function studentToJson(row) {
  const data = JSON.parse(row.data);
  const history = db.prepare('SELECT data FROM attempt_history WHERE student_id = ?').all(row.id).map(r => JSON.parse(r.data));
  const answeredQuestionIds = [...new Set([...(data.answeredQuestionIds ?? []), ...history.flatMap(a => (a.answers ?? []).map(r => r.questionId)), ...Object.values(data.attempts ?? {}).flatMap(a => (a.answers ?? []).map(r => r.questionId))])].filter(id => knownQuestionIds.has(id));
  return {
    id: row.id, profileCode: `SF-${row.id}`, displayName: row.display_name ?? row.username, lastActivity: row.last_activity, gender: row.gender, avatarId: row.avatar_id,
    ...data, currentStation: row.current_station, learningPoints: learningPoints(row, data), attempts: sanitizeAttempts(data.attempts), answeredQuestionIds, createdAt: row.created_at, updated_at: row.updated_at
  };
}
function learningPoints(row, data = JSON.parse(row.data)) {
  const legacyPoints = Object.values(sanitizeMap(data.scores)).reduce((sum, score) => sum + score, 0);
  const { correct } = db.prepare(`
    SELECT COUNT(DISTINCT json_extract(answer.value, '$.questionId')) AS correct
    FROM attempt_history AS history, json_each(history.data, '$.answers') AS answer
    WHERE history.student_id = ? AND json_extract(answer.value, '$.correct') = 1
  `).get(row.id);
  return Math.max(legacyPoints, correct * 10);
}
const findStudent = (name) => db.prepare('SELECT * FROM students WHERE username = ?').get(name);
const existingStudentMessage = 'This student name is already registered. Choose the saved profile or ask your teacher for its profile access code.';
const studentNamed = (name, activeOnly = false) => db.prepare(`
  SELECT id, deleted_at FROM students WHERE name_key = ? AND (? = 0 OR deleted_at IS NULL) ORDER BY id LIMIT 1
`).get(studentNameKey(name), Number(activeOnly));

function credential(row) {
  const token = crypto.randomBytes(32).toString('hex');
  transaction(() => {
    db.prepare('UPDATE students SET access_hash = ? WHERE id = ?').run(sha256(token), row.id);
    db.prepare('DELETE FROM student_device_credentials WHERE student_id = ?').run(row.id);
  });
  return token;
}
function hasStudentCredential(row, token) {
  if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) return false;
  const hash = sha256(token);
  return hash === row.access_hash || Boolean(db.prepare(
    'SELECT 1 FROM student_device_credentials WHERE token_hash = ? AND student_id = ?'
  ).get(hash, row.id));
}
function requireStudent(body) {
  const row = Number.isSafeInteger(body.studentId) ? db.prepare('SELECT * FROM students WHERE id = ?').get(body.studentId) : findStudent(cleanName(body.username, 14));
  if (!row || row.deleted_at || !hasStudentCredential(row, body.studentToken)) {
    throw new HttpError(401, 'Use this student’s saved profile on their device or restore with a profile access code.');
  }
  return row;
}
function signInStudent(row) {
  const now = Date.now();
  db.prepare('UPDATE students SET last_login = ?, last_seen = ?, signed_out = NULL WHERE id = ?').run(now, now, row.id);
  return { exists: true, student: studentToJson(row) };
}
function signInNamedStudent(body, name) {
  const row = requireStudent(body);
  if (studentNameKey(row.display_name) !== studentNameKey(name)) {
    throw new HttpError(409, alreadyRegistered);
  }
  if (!body.selectProfile && studentNamed(name, true)?.id !== row.id) {
    throw new HttpError(409, 'This name has more than one saved record. Choose the correct Student ID or ask your teacher for its profile access code.');
  }
  return signInStudent(row);
}
function registeredWithKey(key) {
  if (typeof key !== 'string' || !/^[a-f0-9]{64}$/.test(key)) return undefined;
  return db.prepare('SELECT * FROM students WHERE registration_hash = ?').get(sha256('registration:' + key));
}
function recordStationVisit(studentId, stationId, now) {
  db.prepare(`INSERT INTO student_station_visits (student_id, station_id, last_visited) VALUES (?, ?, ?)
    ON CONFLICT(student_id, station_id) DO UPDATE SET last_visited = excluded.last_visited`).run(studentId, stationId, now);
  db.prepare("UPDATE students SET last_activity = datetime('now') WHERE id = ?").run(studentId);
}
function recordAttempts(studentId, attempts, backfill = false) {
  let activity = false;
  for (const a of Object.values(attempts ?? {})) {
    const old = db.prepare('SELECT data FROM attempt_history WHERE student_id = ? AND attempt_id = ?').get(studentId, a.id);
    const previous = old ? JSON.parse(old.data) : null;
    if (!previous || a.answers.length > previous.answers.length) {
      db.prepare('INSERT OR REPLACE INTO attempt_history(student_id, attempt_id, station_id, mode, data, recorded_at) VALUES (?, ?, ?, ?, ?, ?)').run(studentId, a.id, a.stationId, a.mode, JSON.stringify(a), backfill ? null : new Date().toISOString());
      activity = true;
    }
  }
  if (activity && !backfill) db.prepare("UPDATE students SET last_activity = datetime('now') WHERE id = ?").run(studentId);
}
// Backfill the attempts that were retained by previous versions; older overwritten attempts are unavailable.
for (const row of db.prepare('SELECT * FROM students').all()) {
  // Archive retained legacy attempts before retiring their questions from active play.
  const attempts = JSON.parse(row.data).attempts ?? {};
  const hadActivity = row.last_activity;
  recordAttempts(row.id, attempts, true);
  if (!hadActivity && Object.keys(attempts).length) db.prepare('UPDATE students SET last_activity = ? WHERE id = ?').run(row.updated_at, row.id);
}
const stationIds = Object.keys(questionBanks), modes = ['easy', 'normal', 'hard'];
function metrics(row, attemptsHistory) {
  const data = JSON.parse(row.data), progress = data.progress ?? {};
  const history = attemptsHistory ?? db.prepare('SELECT data FROM attempt_history WHERE student_id = ?').all(row.id).map(r => JSON.parse(r.data));
  const difficulties = stationIds.flatMap((stationId, index) => modes.map((mode, mi) => {
    const key = `${stationId}:${mode}:100`, best = progress[key] ?? null;
    const attempts = history.filter(a => a.stationId === stationId && a.mode === mode);
    const answers = attempts.flatMap(a => a.answers);
    const priorStation = stationIds[index - 1];
    const stationOpen = index === 0 ||
      modes.every(m => (progress[`${priorStation}:${m}:100`] ?? 0) >= 3) ||
      Object.entries(progress).filter(([k, stars]) =>
        k.startsWith(priorStation + ':') && !k.endsWith(':100') && stars > 0).length >= 5;
    const open = stationOpen && (mi === 0 || (progress[`${stationId}:${modes[mi - 1]}:100`] ?? 0) >= 3);
    return { stationId, mode, bestScore: best, stars: best ?? 0, questionsAnswered: answers.length, correct: answers.filter(a => a.correct).length,
      incorrect: answers.filter(a => !a.correct).length, completedAttempts: attempts.filter(a => a.finished).length,
      status: best >= 3 ? 'completed' : !open ? 'locked' : attempts.length ? 'in-progress' : 'available' };
  }));
  const completed = difficulties.filter(d => d.status === 'completed').length;
  const questionsAnswered = difficulties.reduce((n, d) => n + d.questionsAnswered, 0);
  const correct = difficulties.reduce((n, d) => n + d.correct, 0);
  return { completed, totalDifficulties: difficulties.length, overallProgress: Math.round(completed / difficulties.length * 100), stars: difficulties.reduce((n, d) => n + d.stars, 0),
    questionsAnswered, correct, incorrect: questionsAnswered - correct, difficulties,
    historyNote: 'Answer counts include retained attempts and attempts saved since this upgrade. Older overwritten attempts are unavailable.',
    active: !!row.last_activity && Date.now() - Date.parse(row.last_activity.replace(' ', 'T') + 'Z') <= 7 * 86400000 };
}
function teacherStudents(teacherId) {
  return db.prepare(`SELECT s.* FROM students s WHERE s.deleted_at IS NULL AND EXISTS (
    SELECT 1 FROM enrollments e JOIN classrooms c ON c.id = e.class_id
    WHERE e.student_id = s.id AND c.teacher_id = ?
  ) ORDER BY s.display_name COLLATE NOCASE, s.id`).all(teacherId)
    .map(row => ({ ...studentToJson(row), metrics: metrics(row) }));
}
function teacherStudent(teacherId, studentId) {
  if (!Number.isSafeInteger(studentId) || studentId <= 0) throw new HttpError(400, 'Invalid student.');
  const row = db.prepare(`SELECT s.* FROM students s WHERE s.id = ? AND s.deleted_at IS NULL AND EXISTS (
    SELECT 1 FROM enrollments e JOIN classrooms c ON c.id = e.class_id
    WHERE e.student_id = s.id AND c.teacher_id = ?
  )`).get(studentId, teacherId);
  if (!row) throw new HttpError(404, 'Student profile not found.');
  return row;
}
const loginAttempts = new Map();
function limitLogin(req) {
  const now = Date.now();
  for (const [ip, record] of loginAttempts) if (record.until < now) loginAttempts.delete(ip);
  const ip = req.socket.remoteAddress;
  const record = loginAttempts.get(ip) ?? { count: 0, until: now + 60_000 };
  if (record.count >= 20) throw new HttpError(429, 'Too many sign-in attempts. Try again in a minute.');
  record.count++;
  loginAttempts.set(ip, record);
}
function dashboardSummary(students) {
  return { totalStudents: students.length, activeStudents: students.filter(s => s.metrics.active).length,
    totalStars: students.reduce((n, s) => n + s.metrics.stars, 0),
    averageProgress: students.length ? Math.round(students.reduce((n, s) => n + s.metrics.overallProgress, 0) / students.length) : 0,
    activityDefinition: 'Active means a saved gameplay attempt within the last 7 days.' };
}

function teacherProfile(id) {
  const row = db.prepare('SELECT username, full_name, email, created_at FROM teachers WHERE id = ?').get(id);
  return { username: row.username, fullName: row.full_name ?? '', email: row.email ?? (row.username.includes('@') ? row.username : ''), createdAt: row.created_at };
}

function monitorStudent(row, detailed = false) {
  const history = detailed
    ? db.prepare('SELECT data, recorded_at FROM attempt_history WHERE student_id = ?').all(row.id)
      .map(record => ({ ...JSON.parse(record.data), recordedAt: record.recorded_at }))
    : [];
  const progress = metrics(row, history);
  const visits = detailed ? db.prepare(`
    SELECT station_id AS stationId, last_visited AS date
    FROM student_station_visits WHERE student_id = ?
  `).all(row.id) : [];
  const latest = db.prepare(`
    SELECT station_id AS stationId, mode FROM attempt_history WHERE student_id = ?
    ORDER BY COALESCE(unixepoch(recorded_at) * 1000, json_extract(data, '$.startedAt')) DESC, rowid DESC LIMIT 1
  `).get(row.id);
  const next = progress.difficulties.find(d => d.status !== 'completed' && d.status !== 'locked');
  const currentStation = row.current_station ?? latest?.stationId ?? (progress.completed ? next?.stationId : null);
  return {
    id: row.id, displayName: row.display_name, avatarId: row.avatar_id, gender: row.gender, createdAt: row.created_at,
    lastActivity: row.last_activity, lastSeen: row.last_seen, lastLogin: row.last_login,
    online: !row.signed_out && Boolean(row.last_seen) && Date.now() - row.last_seen < 90_000,
    currentStation, mode: latest?.stationId === currentStation ? latest.mode : null,
    overallProgress: progress.overallProgress,
    level: 1 + Math.floor(learningPoints(row) / 250),
    ...(detailed ? {
      metrics: progress,
      visitedStations: visits.map(visit => visit.stationId),
      stationVisits: visits,
      assessments: history.map((a) => ({
        id: a.id, stationId: a.stationId, mode: a.mode, finished: a.finished,
        correct: a.answers.filter(answer => answer.correct).length, answered: a.answers.length,
        total: a.questions.length, date: Date.parse(a.recordedAt) || a.startedAt,
        recordedAt: a.recordedAt,
        questions: a.questions.map((question, index) => {
          const response = a.answers[index]?.questionId === question.id
            ? a.answers[index] : a.answers.find(answer => answer.questionId === question.id);
          return {
            text: question.en, skill: question.skill, explanation: question.explanation,
            submittedAnswer: response ? question.options[response.selected] ?? null : null,
            correctAnswer: question.options[question.answer] ?? null,
            correct: response?.correct ?? null,
          };
        }),
      })).sort((a, b) => b.date - a.date),
    } : {}),
  };
}

function monitoredStudent(id) {
  if (!Number.isSafeInteger(id) || id <= 0) throw new HttpError(400, 'Invalid student ID.');
  const row = db.prepare('SELECT * FROM students WHERE id = ? AND deleted_at IS NULL').get(id);
  if (!row) throw new HttpError(404, 'Student profile not found.');
  return row;
}

// ---------- routes ----------
const routes = {
  'GET /api/health': () => ({service: 'StepForger', ok: true}),
  ...classroomRoutes({db, HttpError, requireTeacher, requireStudent, metrics}),
  'POST /api/teacher/register': () => { throw new HttpError(403, 'Ask your StepForger administrator to authorize a teacher account.'); },
  'POST /api/teacher/login': ({ req, body }) => {
    if (req.enforceFirebaseAuth) throw new HttpError(410, 'Teacher sign-in now uses Firebase Authentication.');
    limitLogin(req);
    const username = typeof body.username === 'string' ? body.username.trim() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    if (!username || username.length > 80 || !password || password.length > 128) throw new HttpError(401, 'Incorrect username or password.');
    const row = db.prepare('SELECT * FROM teachers WHERE username = ?').get(username);
    const valid = verifyPassword(password, row?.salt ?? 'unassigned-teacher', row?.password_hash ?? '');
    if (!row?.approved || !valid) {
      throw new HttpError(401, 'Incorrect username or password.');
    }
    return { token: newSession(row.id), username: row.username };
  },
  'GET /api/teacher/me': ({ req }) => teacherProfile(requireTeacher(req).id),
  'PUT /api/teacher/me': ({ req, body }) => {
    const teacher = requireTeacher(req);
    const fullName = typeof body.fullName === 'string' ? body.fullName.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    if (!fullName || fullName.length > 80 || email.length > 254 ||
        (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) ||
        (req.enforceFirebaseAuth && email !== FIREBASE_TEACHER_EMAIL)) {
      throw new HttpError(400, req.enforceFirebaseAuth
        ? 'The authorized teacher email cannot be changed here.'
        : 'Enter a full name and a valid email address.');
    }
    db.prepare('UPDATE teachers SET full_name = ?, email = ? WHERE id = ?').run(fullName, email, teacher.id);
    return teacherProfile(teacher.id);
  },
  'GET /api/teacher/roster': ({ req }) => {
    requireTeacher(req);
    return { students: db.prepare('SELECT * FROM students WHERE deleted_at IS NULL ORDER BY display_name COLLATE NOCASE, id')
      .all().map(row => monitorStudent(row)) };
  },
  'GET /api/teacher/roster/student': ({ req }) => {
    requireTeacher(req);
    const id = Number(new URL(req.url, 'http://x').searchParams.get('id'));
    return { student: monitorStudent(monitoredStudent(id), true) };
  },
  'POST /api/teacher/roster/access-code': ({ req, body }) => {
    requireTeacher(req);
    const row = monitoredStudent(body.studentId);
    return { accessCode: `SF-${row.id}:${credential(row)}` };
  },
  'DELETE /api/teacher/roster/student': ({ req, body }) => {
    requireTeacher(req);
    const row = monitoredStudent(body.studentId);
    transaction(() => {
      db.prepare("UPDATE students SET deleted_at = datetime('now') WHERE id = ?").run(row.id);
      db.prepare('DELETE FROM student_device_credentials WHERE student_id = ?').run(row.id);
    });
    return { ok: true, archived: true };
  },
  'POST /api/teacher/logout': ({ req }) => {
    const t = requireTeacher(req);
    if (process.env.NODE_ENV === 'test') db.prepare('DELETE FROM teacher_sessions WHERE token_hash = ?').run(t.tokenHash);
    return { ok: true };
  },
  'GET /api/teacher/dashboard': ({ req }) => { return dashboardSummary(teacherStudents(requireTeacher(req).id)); },
  'GET /api/teacher/students': ({ req }) => {
    const all = teacherStudents(requireTeacher(req).id), query = new URL(req.url, 'http://x').searchParams;
    const search = (query.get('search') ?? '').toLocaleLowerCase();
    const students = all.filter(s => s.displayName.toLocaleLowerCase().includes(search));
    const sort = query.get('sort') ?? 'name';
    students.sort((a, b) => sort === 'stars' ? b.metrics.stars - a.metrics.stars : sort === 'progress' ? b.metrics.overallProgress - a.metrics.overallProgress : a.displayName.localeCompare(b.displayName));
    return { students, summary: dashboardSummary(all) };
  },
  'POST /api/teacher/student-access': ({req, body}) => {
    const row = teacherStudent(requireTeacher(req).id, Number(body.studentId));
    return { accessCode: `SF-${row.id}:${credential(row)}` };
  },
  'GET /api/teacher/student': ({ req }) => {
    const id = Number(new URL(req.url, 'http://x').searchParams.get('id'));
    const row = teacherStudent(requireTeacher(req).id, id);
    return { student: { ...studentToJson(row), metrics: metrics(row) } };
  },

  'POST /api/student/name-status': ({ body }) => {
    const name = cleanName(body.username, 14);
    if (!name) throw new HttpError(400, 'Enter a student name to continue.');
    const active = studentNamed(name, true);
    return { status: active ? 'registered' : studentNamed(name) ? 'archived' : 'available' };
  },
  'POST /api/student/sign-in': ({ body }) => {
    const name = cleanName(body.username, 14);
    const incorrect = 'Incorrect Student ID. Please try again.';
    if (!name) throw new HttpError(400, 'Enter a student name to continue.');
    if (!Number.isSafeInteger(body.studentId) || body.studentId <= 0) {
      throw new HttpError(400, body.studentId == null ? 'Enter your Student ID.' : incorrect);
    }
    return transaction(() => {
      if (!studentNamed(name, true)) throw new HttpError(404, 'Student account not found.');
      const row = db.prepare('SELECT * FROM students WHERE id = ? AND deleted_at IS NULL').get(body.studentId);
      if (!row || row.name_key !== studentNameKey(name)) throw new HttpError(401, incorrect);
      if (hasStudentCredential(row, body.studentToken)) return signInStudent(row);
      const studentToken = crypto.randomBytes(32).toString('hex');
      db.prepare('INSERT INTO student_device_credentials (token_hash, student_id) VALUES (?, ?)')
        .run(sha256(studentToken), row.id);
      return { ...signInStudent(row), studentToken };
    });
  },
  // Restore an already authenticated browser session, including older builds.
  'POST /api/student/enter': ({ body }) => {
    const username = cleanName(body.username, 14);
    if (!username) throw new HttpError(400, 'Enter a student name to continue.');
    if (body.studentId && !body.restoreProfile) return signInNamedStudent(body, username);
    if (body.studentId) return signInStudent(requireStudent(body));
    const pending = registeredWithKey(body.registrationKey);
    if (pending && pending.name_key === studentNameKey(username)) {
      return {
        ...signInNamedStudent({ studentId: pending.id, studentToken: body.registrationKey }, username),
        studentToken: body.registrationKey,
      };
    }
    const existing = studentNamed(username);
    if (existing) {
      const active = !existing.deleted_at || studentNamed(username, true);
      throw new HttpError(409, active ? existingStudentMessage : 'This student name belongs to an archived profile. Ask your teacher for help.');
    }
    return { exists: false, username };
  },
  'POST /api/student/create': ({ body }) => {
    const username = cleanName(body.username, 14);
    if (!username) throw new HttpError(400, 'Enter a student name to continue.');
    if (!['male', 'female'].includes(body.gender)) throw new HttpError(400, 'Choose Male or Female.');
    if (!AVATARS.includes(body.avatarId)) throw new HttpError(400, 'Choose an avatar.');
    if (body.studentId || body.studentToken) {
      return signInNamedStudent(body, username);
    }
    if (body.registrationKey !== undefined && (typeof body.registrationKey !== 'string' || !/^[a-f0-9]{64}$/.test(body.registrationKey))) {
      throw new HttpError(400, 'Invalid student registration key.');
    }
    const studentToken = body.registrationKey ?? crypto.randomBytes(32).toString('hex');
    const accessHash = sha256(studentToken);
    const registrationHash = body.registrationKey ? sha256('registration:' + studentToken) : null;
    const result = transaction(() => {
      const existing = registeredWithKey(body.registrationKey);
      if (existing) {
        if (existing.deleted_at || existing.access_hash !== accessHash) {
          throw new HttpError(401, 'Restore your registered profile with a profile access code.');
        }
        return { ...signInNamedStudent({ studentId: existing.id, studentToken }, username), studentToken };
      }
      if (studentNamed(username)) throw new HttpError(409, existingStudentMessage);
      const internalName = findStudent(username) ? `${username}#${crypto.randomUUID()}` : username;
      const initial = sanitizeGameData(body.data);
      const inserted = db.prepare('INSERT INTO students (username, display_name, gender, avatar_id, data, access_hash, registration_hash, name_key) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
        .run(internalName, username, body.gender, body.avatarId, JSON.stringify(initial), accessHash, registrationHash, studentNameKey(username));
      const row = db.prepare('SELECT * FROM students WHERE id = ?').get(inserted.lastInsertRowid);
      return { ...signInStudent(row), exists: false, studentToken };
    });
    if (!result.exists) {
      for (const [stream, request] of rosterStreams) {
        try {
          requireTeacher(request);
          stream.write('data: registered\n\n');
        } catch {
          stream.end();
        }
      }
    }
    return result;
  },
  'POST /api/student/presence': ({ body }) => {
    const row = requireStudent(body);
    if (body.stationId !== undefined && !stationIds.includes(body.stationId)) throw new HttpError(400, 'Invalid station.');
    if (row.signed_out) return { ok: true };
    const now = Date.now();
    if (body.stationId) {
      transaction(() => {
        db.prepare('UPDATE students SET current_station = ?, last_seen = ? WHERE id = ?').run(body.stationId, now, row.id);
        recordStationVisit(row.id, body.stationId, now);
      });
    } else {
      db.prepare('UPDATE students SET last_seen = ? WHERE id = ?').run(now, row.id);
    }
    return { ok: true };
  },
  'POST /api/student/logout': ({ body }) => {
    const row = requireStudent(body);
    const now = Date.now();
    db.prepare('UPDATE students SET last_seen = ?, signed_out = ? WHERE id = ?').run(now, now, row.id);
    return { ok: true };
  },
  'PUT /api/student/save': ({ body }) => {
    const row = requireStudent(body);
    if (body.currentStation !== undefined && !stationIds.includes(body.currentStation)) throw new HttpError(400, 'Invalid station.');
    const gender = ['male', 'female'].includes(body.gender) ? body.gender : row.gender;
    const avatar = AVATARS.includes(body.avatarId) ? body.avatarId : row.avatar_id;
    // Progress only ever grows on the server so a stale device can't erase stars/scores.
    const prev = JSON.parse(row.data);
    const next = sanitizeGameData(body.data);
    const history = db.prepare('SELECT attempt_id, data FROM attempt_history WHERE student_id = ?').all(row.id);
    for (const attempt of Object.values(next.attempts)) {
      const alreadyAnswered = new Set(history.filter(h => h.attempt_id !== attempt.id).flatMap(h => (JSON.parse(h.data).answers ?? []).map(a => a.questionId)));
      if (attempt.questions.some(q => alreadyAnswered.has(q.id))) throw new HttpError(409, 'These questions were already answered. Reload your saved profile to continue with unanswered questions.');
    }
    // Keep the newest attempt and never let a delayed autosave remove answers.
    for (const [key, old] of Object.entries(sanitizeAttempts(prev.attempts))) {
      const incoming = next.attempts[key];
      if (!incoming || old.startedAt > incoming.startedAt || (old.id === incoming.id && old.answers.length > incoming.answers.length)) next.attempts[key] = old;
    }
    for (const [key, attempt] of Object.entries(next.attempts)) {
      if (attempt.finished) {
        const score = masteredScore(attempt);
        next.progress[key] = score;
        next.scores[key] = score;
      }
    }
    for (const k of ['progress', 'scores']) {
      for (const [key, val] of Object.entries(prev[k] ?? {})) next[k][key] = Math.max(val, next[k][key] ?? 0);
    }
    return transaction(() => {
      recordAttempts(row.id, next.attempts);
      if (body.currentStation && body.currentStation !== row.current_station) {
        recordStationVisit(row.id, body.currentStation, Date.now());
      }
      next.guideCompleted ||= prev.guideCompleted === true;
      next.storySeen = [...new Set([...(prev.storySeen ?? []), ...next.storySeen])];
      next.answeredQuestionIds = [...new Set([...studentToJson(row).answeredQuestionIds, ...next.answeredQuestionIds, ...Object.values(next.attempts).flatMap(a => a.answers.map(r => r.questionId))])];
      db.prepare(`UPDATE students SET gender = ?, avatar_id = ?, data = ?, current_station = COALESCE(?, current_station), last_seen = CASE WHEN signed_out IS NULL THEN ? ELSE last_seen END, updated_at = datetime('now') WHERE id = ?`)
        .run(gender, avatar, JSON.stringify(next), body.currentStation ?? null, Date.now(), row.id);
      return { student: studentToJson(db.prepare('SELECT * FROM students WHERE id = ?').get(row.id)) };
    });
  },
  'POST /api/student/reset': ({ body }) => {
    const row = requireStudent(body);
    return transaction(() => {
      db.prepare('DELETE FROM attempt_history WHERE student_id = ?').run(row.id);
      db.prepare('DELETE FROM student_station_visits WHERE student_id = ?').run(row.id);
      db.prepare('UPDATE students SET last_activity = NULL, current_station = NULL WHERE id = ?').run(row.id);
      const fresh = sanitizeGameData({
        coins: 300, energy: 50, energyUpdatedAt: Date.now(), hints: 2, heartBoosts: 0,
        owned: ['hat-none', 'face-smile', 'shirt-noob', 'pants-noob'],
        equipped: { hat: 'hat-none', face: 'face-smile', shirt: 'shirt-noob', pants: 'pants-noob' },
        progress: {}, scores: {}
      });
      db.prepare(`UPDATE students SET data = ?, updated_at = datetime('now') WHERE id = ?`)
        .run(JSON.stringify(fresh), row.id);
      return { student: studentToJson(db.prepare('SELECT * FROM students WHERE id = ?').get(row.id)) };
    });
  }
};

// ---------- server ----------
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon', '.json': 'application/json', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.wasm': 'application/wasm', '.mjs': 'text/javascript' };

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', (c) => { size += c.length; if (size > 1e6) { reject(new HttpError(413, 'Request too large.')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => {
      if (!chunks.length) return resolve({});
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))); } catch { reject(new HttpError(400, 'Invalid JSON.')); }
    });
    req.on('error', reject);
  });
}

function serveStatic(req, res) {
  let urlPath;
  try { urlPath = decodeURIComponent(new URL(req.url, 'http://x').pathname); }
  catch { res.writeHead(400).end(); return; }
  let file = path.normalize(path.join(DIST, urlPath));
  if (file !== DIST && !file.startsWith(DIST + path.sep)) { res.writeHead(403).end(); return; }
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(DIST, 'index.html');
  if (!fs.existsSync(file)) { res.writeHead(404).end('Build the student app first: flutter build web'); return; }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-cache' });
  fs.createReadStream(file).pipe(res);
}

const synthesizeNarration = createNarrationService();
export function createApiServer({
  enforceFirebaseAuth = process.env.NODE_ENV !== 'test',
  verifyFirebaseToken = verifyFirebaseIdToken,
} = {}) {
  return http.createServer(async (req, res) => {
  const pathname = new URL(req.url, 'http://x').pathname;
  if (!pathname.startsWith('/api/')) return serveStatic(req, res);
  const requestOrigin = req.headers.origin;
  const dashboardOrigins = new Set([
    'https://stepforger-b4ae8.web.app',
    'https://stepforger-b4ae8.firebaseapp.com',
    'https://stepforger-teacher-dashboard.web.app',
    'http://localhost:5174',
    'http://127.0.0.1:5174',
    'http://localhost:4174',
    'http://127.0.0.1:4174',
    ...(process.env.TEACHER_DASHBOARD_ORIGIN ?? '').split(',').map(origin => origin.trim()).filter(Boolean),
  ]);
  const teacherDashboardAllowed = pathname.startsWith('/api/teacher/') && requestOrigin && dashboardOrigins.has(requestOrigin);
  const apiHeaders = {
    'Content-Type': 'application/json',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    ...(pathname.startsWith('/api/student/') ? { 'Access-Control-Allow-Origin': '*' } : {}),
    ...(teacherDashboardAllowed ? { 'Access-Control-Allow-Origin': requestOrigin, 'Vary': 'Origin' } : {}),
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS'
  };
  if (req.method === 'OPTIONS') { res.writeHead(204, apiHeaders); res.end(); return; }
  const send = (status, obj) => { res.writeHead(status, apiHeaders); res.end(JSON.stringify(obj)); };
  try {
    req.enforceFirebaseAuth = enforceFirebaseAuth;
    if (pathname.startsWith('/api/teacher/') && !['/api/teacher/login', '/api/teacher/register'].includes(pathname) && enforceFirebaseAuth) {
      req.stepforgerTeacher = await authorizeFirebaseTeacher(req, verifyFirebaseToken);
    }
    if (req.method === 'GET' && pathname === '/api/teacher/roster/events') {
      requireTeacher(req);
      res.writeHead(200, { ...apiHeaders, 'Content-Type': 'text/event-stream', 'X-Accel-Buffering': 'no' });
      res.write('data: connected\n\n');
      rosterStreams.set(res, req);
      const keepAlive = setInterval(() => res.write(': keep-alive\n\n'), 25_000);
      res.on('close', () => { clearInterval(keepAlive); rosterStreams.delete(res); });
      return;
    }
    if (req.method === 'POST' && pathname === '/api/student/narration') {
      const body = await readBody(req);
      if (!body || typeof body !== 'object' || Array.isArray(body)) throw new HttpError(400, 'Expected a JSON object.');
      requireStudent(body);
      let audio;
      try {
        audio = await synthesizeNarration(body.language, body.text);
      } catch (error) {
        return send(error.status ?? 502, { error: error.message });
      }
      const type = audio.toString('ascii', 0, 4) === 'RIFF' ? 'audio/wav' : 'audio/mpeg';
      res.writeHead(200, { ...apiHeaders, 'Content-Type': type, 'Content-Length': audio.length });
      res.end(audio);
      return;
    }
    const handler = routes[`${req.method} ${pathname}`];
    if (!handler) throw new HttpError(404, 'Not found.');
    const body = req.method === 'GET' ? {} : await readBody(req);
    if (!body || typeof body !== 'object' || Array.isArray(body)) throw new HttpError(400, 'Expected a JSON object.');
    send(200, handler({ req, body }));
  } catch (e) {
    if (e instanceof HttpError) return send(e.status, { error: e.message });
    console.error(e);
    const studentLogin = ['/api/student/sign-in', '/api/student/name-status'].includes(pathname);
    send(500, { error: studentLogin ? 'Unable to connect. Please try again.' : 'Server error. Please try again.' });
  }
  });
}

export const server = createApiServer();

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  server.listen(PORT, process.env.HOST ?? '0.0.0.0', () => console.log(`StepForger server on http://localhost:${PORT}  (db: ${DB_PATH})`));
}
