// StepForger backend: persistent shared storage (SQLite) + JSON API + static hosting of the built game.
// Zero extra dependencies: uses Node's built-in http, crypto and node:sqlite (Node 22.5+).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { createFirebaseIdTokenVerifier, FirebaseTokenVerifierUnavailableError, InvalidFirebaseIdTokenError } from './firebase-auth.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT ?? 3001);
const DB_PATH = process.env.DB_PATH ?? path.join(__dirname, 'data', 'stepforger.db');
const DIST = path.join(__dirname, '..', 'flutter-deploy');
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
for (const [name, type] of [['display_name', 'TEXT'], ['access_hash', 'TEXT'], ['last_activity', 'TEXT'], ['deleted_at', 'TEXT']]) {
  if (!columns.has(name)) db.exec(`ALTER TABLE students ADD COLUMN ${name} ${type}`);
}
const teacherColumns = new Set(db.prepare('PRAGMA table_info(teachers)').all().map(c => c.name));
for (const [name, type] of [['full_name', 'TEXT'], ['email', 'TEXT']]) {
  if (!teacherColumns.has(name)) db.exec(`ALTER TABLE teachers ADD COLUMN ${name} ${type}`);
}
db.exec(`UPDATE students SET display_name = username WHERE display_name IS NULL;
  CREATE TABLE IF NOT EXISTS attempt_history (
    student_id INTEGER NOT NULL REFERENCES students(id), attempt_id TEXT NOT NULL,
    station_id TEXT NOT NULL, mode TEXT NOT NULL, data TEXT NOT NULL,
    PRIMARY KEY(student_id, attempt_id)
  ); PRAGMA user_version = 2;`);

const AVATARS = ['blue', 'red', 'green', 'purple'];
const SESSION_DAYS = 30;
const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');
const rosterStreams = new Set();
function publishRosterEvent(event) {
  for (const stream of rosterStreams) {
    if (!stream.destroyed && !stream.writableEnded) stream.write(`data: ${event}\n\n`);
  }
}

// ---------- helpers ----------
class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
const cleanName = (v, max) => (typeof v === 'string' ? v.trim().replace(/\s+/g, ' ').slice(0, max) : '');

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
function requireTeacher(req) {
  if (req.stepforgerTeacher) return req.stepforgerTeacher;
  const token = (req.headers.authorization ?? '').replace(/^Bearer\s+/i, '');
  if (!token) throw new HttpError(401, 'Please log in as a teacher.');
  const row = db.prepare(
    `SELECT t.id, t.username, s.created_at FROM teacher_sessions s JOIN teachers t ON t.id = s.teacher_id WHERE s.token_hash = ?`
  ).get(sha256(token));
  if (!row) throw new HttpError(401, 'Your session expired. Please log in again.');
  const ageDays = (Date.now() - Date.parse(row.created_at.replace(' ', 'T') + 'Z')) / 86400000;
  if (ageDays > SESSION_DAYS) {
    db.prepare('DELETE FROM teacher_sessions WHERE token_hash = ?').run(sha256(token));
    throw new HttpError(401, 'Your session expired. Please log in again.');
  }
  return { id: row.id, username: row.username, tokenHash: sha256(token) };
}

async function authorizeFirebaseTeacher(req, verifier = verifyFirebaseIdToken) {
  const token = (req.headers.authorization ?? '').match(/^Bearer\s+(.+)$/i)?.[1];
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
  if (typeof claims.email !== 'string' || claims.email.trim().toLowerCase() !== FIREBASE_TEACHER_EMAIL) {
    throw new HttpError(403, 'This Firebase account is not authorized to use the Teacher Dashboard.');
  }

  // Link only after the signature, configured UID, and email have all been verified.
  // Reuse an existing SQLite identity; otherwise create one with an unrecoverable random
  // legacy password hash so Firebase remains the only production sign-in mechanism.
  db.exec('BEGIN IMMEDIATE');
  let teacher;
  try {
    teacher = db.prepare('SELECT id, username FROM teachers WHERE username = ? COLLATE NOCASE')
      .get(FIREBASE_TEACHER_EMAIL);
    if (!teacher) {
      const salt = crypto.randomBytes(16).toString('hex');
      const oneTimeSecret = crypto.randomBytes(32).toString('hex');
      db.prepare('INSERT INTO teachers (username, salt, password_hash) VALUES (?, ?, ?) ON CONFLICT(username) DO NOTHING')
        .run(FIREBASE_TEACHER_EMAIL, salt, hashPassword(oneTimeSecret, salt));
      teacher = db.prepare('SELECT id, username FROM teachers WHERE username = ? COLLATE NOCASE')
        .get(FIREBASE_TEACHER_EMAIL);
    }
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
  if (!teacher) throw new HttpError(500, 'The authorized Firebase teacher could not be linked to StepForger.');
  return { id: teacher.id, username: teacher.username, tokenHash: sha256(token), uid: claims.sub };
}

const num = (v, d, min = 0, max = 1e9) => (Number.isFinite(v) ? Math.min(max, Math.max(min, Math.floor(v))) : d);
const questionBanks = JSON.parse(fs.readFileSync(path.join(__dirname, '../assets/question_bank.json'), 'utf8'));
const activeQuestionIds = new Set(Object.values(questionBanks).flatMap(s => Object.values(s)).flat().map(q => q.id));
const masteredScore = a => Math.floor(5 * a.answers.filter(r => r.correct).length / a.questions.length);
function sanitizeAttempts(value) {
  const result = {};
  for (const [key, a] of Object.entries(value ?? {})) {
    if (!a || key !== `${a.stationId}:${a.mode}:100` || !questionBanks[a.stationId]?.[a.mode]) continue;
    const bank = questionBanks[a.stationId][a.mode];
    if (!Array.isArray(a.questions) || a.questions.length < 1 || a.questions.length > 5 || new Set(a.questions.map(q => q.id)).size !== a.questions.length) continue;
    const questions = a.questions.map(q => {
      const original = bank.find(item => item.id === q.id);
      if (!original || !Array.isArray(q.options) || q.options.length !== 4 || new Set(q.options).size !== 4 || !q.options.every(o => original.options.includes(o))) return null;
      return { ...original, options: q.options, answer: q.options.indexOf(original.options[original.answer]) };
    });
    if (questions.some(q => !q)) continue;
    const answers = [];
    for (const [i, answer] of (Array.isArray(a.answers) ? a.answers.slice(0, questions.length) : []).entries()) {
      if (answer.questionId !== questions[i].id || !Number.isInteger(answer.selected) || answer.selected < 0 || answer.selected > 3) break;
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
    answeredQuestionIds: [...new Set(Array.isArray(d.answeredQuestionIds) ? d.answeredQuestionIds.filter(id => activeQuestionIds.has(id)) : [])],
    owned: [...new Set([...strs(d.owned), 'hair-auto', 'shoes-white'])], progress: sanitizeMap(d.progress), scores: sanitizeMap(d.scores)
  };
}
function studentToJson(row) {
  const data = JSON.parse(row.data);
  const history = db.prepare('SELECT data FROM attempt_history WHERE student_id = ?').all(row.id).map(r => JSON.parse(r.data));
  const answeredQuestionIds = [...new Set([...(data.answeredQuestionIds ?? []), ...history.flatMap(a => (a.answers ?? []).map(r => r.questionId)), ...Object.values(data.attempts ?? {}).flatMap(a => (a.answers ?? []).map(r => r.questionId))])].filter(id => activeQuestionIds.has(id));
  return {
    id: row.id, profileCode: `SF-${row.id}`, displayName: row.display_name ?? row.username, lastActivity: row.last_activity, gender: row.gender, avatarId: row.avatar_id,
    ...data, attempts: sanitizeAttempts(data.attempts), answeredQuestionIds, createdAt: row.created_at, updated_at: row.updated_at
  };
}
const findStudent = (name) => db.prepare('SELECT * FROM students WHERE username = ?').get(name);

function credential(row) {
  const token = crypto.randomBytes(32).toString('hex');
  db.prepare('UPDATE students SET access_hash = ? WHERE id = ?').run(sha256(token), row.id);
  return token;
}
function requireStudent(body) {
  const row = body.studentId ? db.prepare('SELECT * FROM students WHERE id = ?').get(Number(body.studentId)) : findStudent(cleanName(body.username, 14));
  if (!row) throw new HttpError(404, 'Student profile not found.');
  if (row.deleted_at) throw new HttpError(404, 'Student profile not found.');
  if (!row.access_hash || typeof body.studentToken !== 'string' || sha256(body.studentToken) !== row.access_hash) {
    throw new HttpError(401, 'Use this student’s saved profile on their device or restore with a profile access code.');
  }
  return row;
}
function recordAttempts(studentId, attempts) {
  let activity = false;
  for (const a of Object.values(attempts ?? {})) {
    const old = db.prepare('SELECT data FROM attempt_history WHERE student_id = ? AND attempt_id = ?').get(studentId, a.id);
    const previous = old ? JSON.parse(old.data) : null;
    if (!previous || a.answers.length > previous.answers.length) {
      db.prepare('INSERT OR REPLACE INTO attempt_history(student_id, attempt_id, station_id, mode, data) VALUES (?, ?, ?, ?, ?)').run(studentId, a.id, a.stationId, a.mode, JSON.stringify(a));
      activity = true;
    }
  }
  if (activity) db.prepare("UPDATE students SET last_activity = datetime('now') WHERE id = ?").run(studentId);
}
// Backfill the attempts that were retained by previous versions; older overwritten attempts are unavailable.
for (const row of db.prepare('SELECT * FROM students').all()) {
  // Archive retained legacy attempts before retiring their questions from active play.
  const attempts = JSON.parse(row.data).attempts ?? {};
  const hadActivity = row.last_activity;
  recordAttempts(row.id, attempts);
  if (!hadActivity && Object.keys(attempts).length) db.prepare('UPDATE students SET last_activity = ? WHERE id = ?').run(row.updated_at, row.id);
}
const stationIds = Object.keys(questionBanks), modes = ['easy', 'normal', 'hard'];
function metrics(row) {
  const data = JSON.parse(row.data), progress = data.progress ?? {};
  const history = db.prepare('SELECT data FROM attempt_history WHERE student_id = ?').all(row.id).map(r => JSON.parse(r.data));
  const difficulties = stationIds.flatMap((stationId, index) => modes.map((mode, mi) => {
    const key = `${stationId}:${mode}:100`, best = progress[key] ?? null;
    const attempts = history.filter(a => a.stationId === stationId && a.mode === mode);
    const answers = attempts.flatMap(a => a.answers);
    const stationOpen = index === 0 || modes.every(m => (progress[`${stationIds[index - 1]}:${m}:100`] ?? 0) >= 3);
    const open = stationOpen && (mi === 0 || (progress[`${stationId}:${modes[mi - 1]}:100`] ?? 0) >= 3);
    return { stationId, mode, bestScore: best, stars: best ?? 0, questionsAnswered: answers.length, correct: answers.filter(a => a.correct).length,
      incorrect: answers.filter(a => !a.correct).length, completedAttempts: attempts.filter(a => a.finished).length,
      status: best >= 3 ? 'completed' : !open ? 'locked' : attempts.length ? 'in-progress' : 'available' };
  }));
  const completed = difficulties.filter(d => d.status === 'completed').length;
  const questionsAnswered = difficulties.reduce((n, d) => n + d.questionsAnswered, 0);
  const correct = difficulties.reduce((n, d) => n + d.correct, 0);
  return { completed, totalDifficulties: 15, overallProgress: Math.round(completed / 15 * 100), stars: difficulties.reduce((n, d) => n + d.stars, 0),
    questionsAnswered, correct, incorrect: questionsAnswered - correct, difficulties,
    historyNote: 'Answer counts include retained attempts and attempts saved since this upgrade. Older overwritten attempts are unavailable.',
    active: !!row.last_activity && Date.now() - Date.parse(row.last_activity.replace(' ', 'T') + 'Z') <= 7 * 86400000 };
}
function teacherStudents() {
  return db.prepare('SELECT * FROM students WHERE deleted_at IS NULL ORDER BY display_name COLLATE NOCASE, id').all()
    .map(row => ({ ...studentToJson(row), metrics: metrics(row) }));
}
function dashboardSummary(students) {
  return { totalStudents: students.length, activeStudents: students.filter(s => s.metrics.active).length,
    totalStars: students.reduce((n, s) => n + s.metrics.stars, 0),
    averageProgress: students.length ? Math.round(students.reduce((n, s) => n + s.metrics.overallProgress, 0) / students.length) : 0,
    activityDefinition: 'Active means a saved gameplay attempt within the last 7 days.' };
}
function teacherProfile(teacher) {
  const row = db.prepare('SELECT * FROM teachers WHERE id = ?').get(teacher.id);
  if (!row) throw new HttpError(404, 'Teacher profile not found.');
  return {
    username: row.username,
    fullName: typeof row.full_name === 'string' ? row.full_name : '',
    email: typeof row.email === 'string' && row.email ? row.email : FIREBASE_TEACHER_EMAIL,
    createdAt: row.created_at ?? null,
  };
}

// ---------- routes ----------
const routes = {
  'GET /api/health': () => ({service: 'StepForger', ok: true}),
  'POST /api/teacher/register': ({ req, body }) => {
    if (req.enforceFirebaseAuth) throw new HttpError(403, 'Teacher accounts must be authorized through Firebase.');
    const username = cleanName(body.username, 30);
    const password = typeof body.password === 'string' ? body.password : '';
    if (username.length < 3) throw new HttpError(400, 'Username must be at least 3 characters.');
    if (password.length > 128) throw new HttpError(400, 'Password must be at most 128 characters.');
    if (typeof body.confirmPassword !== 'string' || body.confirmPassword !== password) throw new HttpError(400, 'Passwords do not match.');
    if (password.length < 6) throw new HttpError(400, 'Password must be at least 6 characters.');
    if (db.prepare('SELECT 1 FROM teachers WHERE username = ?').get(username)) {
      throw new HttpError(409, 'That teacher username is already taken. Try logging in or pick another.');
    }
    const salt = crypto.randomBytes(16).toString('hex');
    const { lastInsertRowid } = db.prepare('INSERT INTO teachers (username, salt, password_hash) VALUES (?, ?, ?)')
      .run(username, salt, hashPassword(password, salt));
    return { token: newSession(Number(lastInsertRowid)), username };
  },
  'POST /api/teacher/login': ({ req, body }) => {
    if (req.enforceFirebaseAuth) throw new HttpError(410, 'Teacher sign-in now uses Firebase Authentication.');
    const username = cleanName(body.username, 30);
    const password = typeof body.password === 'string' ? body.password : '';
    if (!username || !password || password.length > 128) throw new HttpError(401, 'Incorrect username or password.');
    const row = db.prepare('SELECT * FROM teachers WHERE username = ?').get(username);
    if (!row || !verifyPassword(password, row.salt, row.password_hash)) {
      throw new HttpError(401, 'Incorrect username or password.');
    }
    return { token: newSession(row.id), username: row.username };
  },
  'GET /api/teacher/me': ({ req }) => teacherProfile(requireTeacher(req)),
  'PUT /api/teacher/me': ({ req, body }) => {
    const teacher = requireTeacher(req);
    const fullName = cleanName(body.fullName, 80);
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    if (email !== FIREBASE_TEACHER_EMAIL) throw new HttpError(400, 'The authorized teacher email cannot be changed here.');
    db.prepare('UPDATE teachers SET full_name = ?, email = ? WHERE id = ?').run(fullName, email, teacher.id);
    return teacherProfile(teacher);
  },
  'POST /api/teacher/logout': ({ req }) => {
    const t = requireTeacher(req);
    db.prepare('DELETE FROM teacher_sessions WHERE token_hash = ?').run(t.tokenHash);
    return { ok: true };
  },
  'GET /api/teacher/dashboard': ({ req }) => { requireTeacher(req); return dashboardSummary(teacherStudents()); },
  'GET /api/teacher/students': ({ req }) => {
    requireTeacher(req);
    const all = teacherStudents(), query = new URL(req.url, 'http://x').searchParams;
    const search = (query.get('search') ?? '').toLocaleLowerCase();
    const students = all.filter(s => s.displayName.toLocaleLowerCase().includes(search));
    const sort = query.get('sort') ?? 'name';
    students.sort((a, b) => sort === 'stars' ? b.metrics.stars - a.metrics.stars : sort === 'progress' ? b.metrics.overallProgress - a.metrics.overallProgress : a.displayName.localeCompare(b.displayName));
    return { students, summary: dashboardSummary(all) };
  },
  'POST /api/teacher/student-access': ({req, body}) => {
    requireTeacher(req);
    const row = db.prepare('SELECT * FROM students WHERE id = ? AND deleted_at IS NULL').get(Number(body.studentId));
    if (!row) throw new HttpError(404, 'Student profile not found.');
    return { accessCode: `SF-${row.id}:${credential(row)}` };
  },
  'DELETE /api/teacher/roster/student': ({ req, body }) => {
    requireTeacher(req);
    const id = Number(body.studentId);
    if (!Number.isSafeInteger(id) || id <= 0) throw new HttpError(400, 'A valid student ID is required.');
    const result = db.prepare("UPDATE students SET deleted_at = datetime('now') WHERE id = ? AND deleted_at IS NULL").run(id);
    if (!result.changes) throw new HttpError(404, 'Student profile not found.');
    return { ok: true, archived: true };
  },
  'GET /api/teacher/student': ({ req }) => {
    requireTeacher(req);
    const id = Number(new URL(req.url, 'http://x').searchParams.get('id'));
    const row = db.prepare('SELECT * FROM students WHERE id = ? AND deleted_at IS NULL').get(id);
    if (!row) throw new HttpError(404, 'Student profile not found.');
    return { student: { ...studentToJson(row), metrics: metrics(row) } };
  },

  // Students: username only. Existing name -> load that profile. New name -> client then calls /create.
  'POST /api/student/enter': ({ body }) => {
    const username = cleanName(body.username, 14);
    if (!username) throw new HttpError(400, 'Enter a student name to continue.');
    if (body.studentId) return { exists: true, student: studentToJson(requireStudent(body)) };
    const row = findStudent(username);
    if (!row) return { exists: false, username };
    return { exists: false, username, needsSavedProfile: true };
  },
  'POST /api/student/create': ({ body }) => {
    const username = cleanName(body.username, 14);
    if (!username) throw new HttpError(400, 'Enter a student name to continue.');
    if (!['male', 'female'].includes(body.gender)) throw new HttpError(400, 'Choose Male or Female.');
    if (!AVATARS.includes(body.avatarId)) throw new HttpError(400, 'Choose an avatar.');
    if (body.studentId && !body.newProfile) return { exists: true, student: studentToJson(requireStudent(body)) };
    const existing = findStudent(username);
    if (existing && !body.newProfile) {
      throw new HttpError(409, 'Use your saved profile or restore with a profile access code. Choose Create a separate student profile only for a different student.');
    }
    const internalName = existing ? `${username}#${crypto.randomUUID()}` : username;
    const result = db.prepare('INSERT INTO students (username, display_name, gender, avatar_id, data) VALUES (?, ?, ?, ?, ?)')
      .run(internalName, username, body.gender, body.avatarId, JSON.stringify(sanitizeGameData(body.data)));
    const row = db.prepare('SELECT * FROM students WHERE id = ?').get(result.lastInsertRowid);
    const studentToken = credential(row);
    publishRosterEvent('registered');
    return { exists: false, studentToken, student: studentToJson(row) };
  },
  'PUT /api/student/save': ({ body }) => {
    const row = requireStudent(body);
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
    recordAttempts(row.id, next.attempts);
    next.guideCompleted ||= prev.guideCompleted === true;
    next.storySeen = [...new Set([...(prev.storySeen ?? []), ...next.storySeen])];
    next.answeredQuestionIds = [...new Set([...studentToJson(row).answeredQuestionIds, ...next.answeredQuestionIds, ...Object.values(next.attempts).flatMap(a => a.answers.map(r => r.questionId))])];
    db.prepare(`UPDATE students SET gender = ?, avatar_id = ?, data = ?, updated_at = datetime('now') WHERE id = ?`)
      .run(gender, avatar, JSON.stringify(next), row.id);
    return { student: studentToJson(db.prepare('SELECT * FROM students WHERE id = ?').get(row.id)) };
  },
  'POST /api/student/reset': ({ body }) => {
    const row = requireStudent(body);
    db.prepare('DELETE FROM attempt_history WHERE student_id = ?').run(row.id);
    db.prepare('UPDATE students SET last_activity = NULL WHERE id = ?').run(row.id);
    const fresh = sanitizeGameData({
      coins: 300, energy: 50, energyUpdatedAt: Date.now(), hints: 2, heartBoosts: 0,
      owned: ['hat-none', 'face-smile', 'shirt-noob', 'pants-noob'],
      equipped: { hat: 'hat-none', face: 'face-smile', shirt: 'shirt-noob', pants: 'pants-noob' },
      progress: {}, scores: {}
    });
    db.prepare(`UPDATE students SET data = ?, updated_at = datetime('now') WHERE id = ?`)
      .run(JSON.stringify(fresh), row.id);
    return { student: studentToJson(db.prepare('SELECT * FROM students WHERE id = ?').get(row.id)) };
  }
};

// ---------- server ----------
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon', '.json': 'application/json', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg' };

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
  const urlPath = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  let file = path.normalize(path.join(DIST, urlPath));
  if (!file.startsWith(DIST)) { res.writeHead(403).end(); return; }
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(DIST, 'index.html');
  if (!fs.existsSync(file)) { res.writeHead(404).end('Build the app first: npm run build'); return; }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] ?? 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
}

const defaultTeacherOrigins = [
  'https://stepforger-teacher-dashboard.web.app',
  'https://stepforger-b4ae8.web.app',
  'https://stepforger-b4ae8.firebaseapp.com',
  'http://localhost:5174',
  'http://127.0.0.1:5174',
  'http://localhost:4174',
  'http://127.0.0.1:4174',
];

export function createApiServer({
  enforceFirebaseAuth = process.env.NODE_ENV !== 'test',
  verifyFirebaseToken = verifyFirebaseIdToken,
} = {}) {
  const teacherOrigins = new Set([
    ...defaultTeacherOrigins,
    ...(process.env.TEACHER_DASHBOARD_ORIGIN ?? '').split(',').map(origin => origin.trim()).filter(Boolean),
  ]);
  return http.createServer(async (req, res) => {
  const pathname = new URL(req.url, 'http://x').pathname;
  if (!pathname.startsWith('/api/')) return serveStatic(req, res);
  const isTeacherRoute = pathname.startsWith('/api/teacher/');
  const requestOrigin = req.headers.origin;
  const teacherOriginAllowed = isTeacherRoute && requestOrigin && teacherOrigins.has(requestOrigin);
  const apiHeaders = {
    'Content-Type': 'application/json',
    'Cache-Control': 'no-store',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    ...(isTeacherRoute
      ? (teacherOriginAllowed ? { 'Access-Control-Allow-Origin': requestOrigin, Vary: 'Origin' } : {})
      : { 'Access-Control-Allow-Origin': '*' }),
  };
  if (req.method === 'OPTIONS') { res.writeHead(204, apiHeaders); res.end(); return; }
  const send = (status, obj) => { res.writeHead(status, apiHeaders); res.end(JSON.stringify(obj)); };
  try {
    if (enforceFirebaseAuth && isTeacherRoute && !['/api/teacher/login', '/api/teacher/register'].includes(pathname)) {
      req.stepforgerTeacher = await authorizeFirebaseTeacher(req, verifyFirebaseToken);
    }
    req.enforceFirebaseAuth = enforceFirebaseAuth;
    if (req.method === 'GET' && pathname === '/api/teacher/roster/events') {
      if (!enforceFirebaseAuth) requireTeacher(req);
      res.writeHead(200, {
        ...apiHeaders,
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Connection': 'keep-alive',
        'X-Accel-Buffering': 'no',
      });
      res.write('data: connected\n\n');
      rosterStreams.add(res);
      const heartbeat = setInterval(() => { if (!res.destroyed && !res.writableEnded) res.write(': keep-alive\n\n'); }, 25000);
      res.on('close', () => { clearInterval(heartbeat); rosterStreams.delete(res); });
      return;
    }
    const handler = routes[`${req.method} ${pathname}`];
    if (!handler) throw new HttpError(404, 'Not found.');
    const body = req.method === 'GET' ? {} : await readBody(req);
    send(200, handler({ req, body }));
  } catch (e) {
    if (e instanceof HttpError) return send(e.status, { error: e.message });
    console.error(e);
    send(500, { error: 'Server error. Please try again.' });
  }
  });
}

export const server = createApiServer();

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  server.listen(PORT, () => console.log(`StepForger server on http://localhost:${PORT}  (db: ${DB_PATH})`));
}
