import type { Attempts } from '../utils/challenges';
import type { AvatarId, Equipped, Gender, LevelScores, Progress } from '../types/game';
import errorTranslations from '../../assets/error_translations.json';

// All shared data (teacher accounts, student profiles, progress) lives in the server database.
// The browser only remembers *who is logged in* (a session token / the student's username) so a refresh keeps you signed in.
const TEACHER_TOKEN_KEY = 'stepforger-teacher-token';
const STUDENT_NAME_KEY = 'stepforger-student-name';

export interface StudentSnapshot {
  storySeen?: string[];
  guideCompleted?: boolean;
  answeredQuestionIds?: string[];
  attempts?: Attempts;
  displayName: string;
  gender: Gender;
  avatarId: AvatarId;
  equipped: Equipped;
  coins: number;
  energy: number;
  energyUpdatedAt: number;
  hints: number;
  heartBoosts: number;
  owned: string[];
  progress: Progress;
  scores: LevelScores;
}

export interface StudentRecord extends StudentSnapshot {
  id: number;
  profileCode: string;
  lastActivity?: string | null;
  metrics: StudentMetrics;
  updated_at: string;
  createdAt: string;
}

export interface DifficultyMetric {
  stationId: string; mode: string; bestScore: number | null; stars: number;
  questionsAnswered: number; correct: number; incorrect: number; completedAttempts: number; status: string;
}
export interface StudentMetrics {
  completed: number; totalDifficulties: number; overallProgress: number; stars: number;
  questionsAnswered: number; correct: number; incorrect: number; active: boolean;
  difficulties: DifficultyMetric[]; historyNote: string;
}
interface StudentIdentity { id: number; name: string; token: string; }
let separateStudent = false;
let profileAccessCode = '';
export const setProfileAccessCode = (code: string) => { profileAccessCode = code; };
export const setSeparateStudent = (value: boolean) => { separateStudent = value; };
export function savedStudentProfiles(): StudentIdentity[] {
  try { return JSON.parse(storage()?.getItem('stepforger-student-profiles') ?? '[]'); } catch { return []; }
}
export function selectStudentProfile(id: number) { storage()?.setItem('stepforger-selected-profile', String(id)); separateStudent = false; }
function identity(name: string): {studentId?: number; studentToken?: string} {
  if (profileAccessCode.trim()) {
    const match = /^SF-(\d+):([a-f0-9]{64})$/.exec(profileAccessCode.trim());
    if (!match) throw new Error('Check the saved profile access code.');
    return {studentId: Number(match[1]), studentToken: match[2]};
  }
  const matching = savedStudentProfiles().filter(p => p.name.toLowerCase() === name.trim().toLowerCase());
  const p = matching.find(p => String(p.id) === storage()?.getItem('stepforger-selected-profile')) ?? matching.at(-1);
  return p ? {studentId: p.id, studentToken: p.token} : {};
}
function rememberIdentity(res: {student: StudentRecord; studentToken?: string}, knownToken?: string) {
  const token = res.studentToken ?? knownToken;
  if (!token) return;
  const profiles = savedStudentProfiles().filter(p => p.id !== res.student.id);
  profiles.push({id: res.student.id, name: res.student.displayName, token});
  storage()?.setItem('stepforger-student-profiles', JSON.stringify(profiles));
  selectStudentProfile(res.student.id);
  profileAccessCode = '';
}

function storage(): Storage | null {
  try { return window.localStorage; } catch { return null; }
}
export function localizeError(message: string): string {
  try {
    const language = JSON.parse(storage()?.getItem('stepforge-save-v1') ?? '{}').settings?.language;
    if(language === 'fil') return (errorTranslations as Record<string,string>)[message] ?? message;
  } catch { /* retain the original error if preferences are unavailable */ }
  return message;
}

async function request<T>(method: string, url: string, body?: unknown, token?: string | null): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body)
    });
  } catch {
    throw new Error(localizeError('Cannot reach the StepForger server. Check your connection and try again.'));
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(localizeError((data as { error?: string }).error ?? 'Something went wrong.')) as Error & { status?: number };
    err.status = res.status;
    throw err;
  }
  return data as T;
}

// ---------- student ----------
export const getRememberedStudent = () => storage()?.getItem(STUDENT_NAME_KEY) ?? null;
export const rememberStudent = (name: string) => { try { storage()?.setItem(STUDENT_NAME_KEY, name); } catch { /* ignore */ } };
export const forgetStudent = () => { try { storage()?.removeItem(STUDENT_NAME_KEY); } catch { /* ignore */ } };

/** Look a username up. If it exists, its saved profile is returned (auto-login). */
export async function enterStudent(username: string): Promise<{ exists: true; student: StudentRecord } | { exists: false; username: string }> {
  if (separateStudent) return {exists: false, username};
  const credentials = identity(username);
  const result = await request<{exists: true; student: StudentRecord; studentToken?: string} | {exists: false; username: string}>('POST', '/api/student/enter', { username, ...credentials });
  if (result.exists) rememberIdentity(result, credentials.studentToken);
  return result;
}

export async function createStudent(username: string, gender: Gender, avatarId: AvatarId, data: Omit<StudentSnapshot, 'displayName' | 'gender' | 'avatarId'>): Promise<StudentRecord> {
  const credentials = separateStudent ? {} : identity(username);
  const res = await request<{ student: StudentRecord; studentToken?: string }>('POST', '/api/student/create', { username, gender, avatarId, data, ...credentials, newProfile: separateStudent });
  rememberIdentity(res, credentials.studentToken);
  separateStudent = false;
  return res.student;
}

export async function saveStudent(snapshot: StudentSnapshot): Promise<StudentRecord> {
  const { displayName, gender, avatarId, ...data } = snapshot;
  const res = await request<{ student: StudentRecord }>('PUT', '/api/student/save', { username: displayName, ...identity(displayName), gender, avatarId, data });
  return res.student;
}

// ---------- teacher ----------
const teacherToken = () => storage()?.getItem(TEACHER_TOKEN_KEY) ?? null;

export async function createTeacherAccount(username: string, password: string, confirmPassword: string): Promise<void> {
  const { token } = await request<{ token: string }>('POST', '/api/teacher/register', { username, password, confirmPassword });
  storage()?.setItem(TEACHER_TOKEN_KEY, token);
}

export async function teacherName(): Promise<string> {
  return (await request<{username: string}>('GET', '/api/teacher/me', undefined, teacherToken())).username;
}
export async function loadStudent(id: number): Promise<StudentRecord> {
  return (await request<{student: StudentRecord}>('GET', `/api/teacher/student?id=${id}`, undefined, teacherToken())).student;
}
export async function createStudentAccessCode(id: number): Promise<string> {
  return (await request<{accessCode: string}>('POST', '/api/teacher/student-access', {studentId:id}, teacherToken())).accessCode;
}

export async function loginTeacher(username: string, password: string): Promise<void> {
  const { token } = await request<{ token: string }>('POST', '/api/teacher/login', { username, password });
  storage()?.setItem(TEACHER_TOKEN_KEY, token);
}

export async function restoreTeacherSession(): Promise<boolean> {
  const token = teacherToken();
  if (!token) return false;
  try {
    await request('GET', '/api/teacher/me', undefined, token);
    return true;
  } catch (e) {
    if ((e as { status?: number }).status === 401) { storage()?.removeItem(TEACHER_TOKEN_KEY); return false; }
    throw e;
  }
}

export async function loadStudents(): Promise<StudentRecord[]> {
  const { students } = await request<{ students: StudentRecord[] }>('GET', '/api/teacher/students', undefined, teacherToken());
  return students;
}

export async function logoutTeacher(): Promise<void> {
  const token = teacherToken();
  storage()?.removeItem(TEACHER_TOKEN_KEY);
  if (token) await request('POST', '/api/teacher/logout', {}, token).catch(() => undefined);
}
