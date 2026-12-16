import crypto from 'node:crypto';

export function classroomRoutes({db, HttpError, requireTeacher, requireStudent, metrics}) {
  db.exec(`
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS classrooms (
      id INTEGER PRIMARY KEY,
      teacher_id INTEGER NOT NULL REFERENCES teachers(id),
      name TEXT NOT NULL, grade TEXT NOT NULL, section TEXT NOT NULL,
      code TEXT NOT NULL UNIQUE, archived INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS enrollments (
      class_id INTEGER NOT NULL REFERENCES classrooms(id),
      student_id INTEGER NOT NULL REFERENCES students(id),
      PRIMARY KEY(class_id, student_id)
    );
    CREATE INDEX IF NOT EXISTS classrooms_owner ON classrooms(teacher_id);
    CREATE INDEX IF NOT EXISTS enrollments_student ON enrollments(student_id);
    PRAGMA user_version = 3;
  `);
  const listClasses = db.prepare(`
    SELECT c.id, c.name, c.grade, c.section, c.code, c.archived, COUNT(e.student_id) AS enrolled
    FROM classrooms c LEFT JOIN enrollments e ON e.class_id = c.id
      AND EXISTS (SELECT 1 FROM students s WHERE s.id = e.student_id AND s.deleted_at IS NULL)
    WHERE c.teacher_id = ? GROUP BY c.id ORDER BY c.archived, c.name, c.id
  `);
  const roster = db.prepare(`
    SELECT s.*, e.class_id FROM students s
    JOIN enrollments e ON e.student_id = s.id JOIN classrooms c ON c.id = e.class_id
    WHERE c.teacher_id = ? AND s.deleted_at IS NULL ORDER BY s.display_name COLLATE NOCASE, s.id, e.class_id
  `);
  const answers = db.prepare('SELECT data, recorded_at FROM attempt_history WHERE student_id = ?');
  function field(value, label) {
    if (typeof value !== 'string' || !value.trim() || value.trim().length > 80) {
      throw new HttpError(400, `${label} must contain 1 to 80 characters.`);
    }
    return value.trim();
  }
  const newCode = () => crypto.randomBytes(6).toString('hex').toUpperCase();
  return {
    'GET /api/teacher/classroom': ({req}) => {
      const teacher = requireTeacher(req);
      const classes = listClasses.all(teacher.id);
      const students = new Map();
      for (const row of roster.all(teacher.id)) {
        if (!students.has(row.id)) {
          const attempts = answers.all(row.id).map(record => ({
            ...JSON.parse(record.data), recordedAt: record.recorded_at,
          }));
          students.set(row.id, {
            id: row.id, displayName: row.display_name, lastActivity: row.last_activity,
            classIds: [], metrics: metrics(row, attempts), attempts
          });
        }
        students.get(row.id).classIds.push(row.class_id);
      }
      return {classes, students: [...students.values()]};
    },
    'POST /api/teacher/classrooms': ({req, body}) => {
      const teacher = requireTeacher(req);
      const fields = [field(body.name, 'Class name'), field(body.grade, 'Grade'), field(body.section, 'Section')];
      let code = newCode();
      while (db.prepare('SELECT 1 FROM classrooms WHERE code = ?').get(code)) code = newCode();
      const result = db.prepare('INSERT INTO classrooms (teacher_id, name, grade, section, code) VALUES (?, ?, ?, ?, ?)')
        .run(teacher.id, ...fields, code);
      return {id: Number(result.lastInsertRowid), code};
    },
    'PUT /api/teacher/classrooms': ({req, body}) => {
      const teacher = requireTeacher(req);
      if (!Number.isSafeInteger(body.id) || typeof body.archived !== 'boolean') throw new HttpError(400, 'Invalid class update.');
      const result = db.prepare('UPDATE classrooms SET name = ?, grade = ?, section = ?, archived = ? WHERE id = ? AND teacher_id = ?')
        .run(field(body.name, 'Class name'), field(body.grade, 'Grade'), field(body.section, 'Section'), Number(body.archived), body.id, teacher.id);
      if (!result.changes) throw new HttpError(404, 'Class not found.');
      return {ok: true};
    },
    'POST /api/student/enroll': ({body}) => {
      const student = requireStudent(body);
      const code = typeof body.code === 'string' ? body.code.trim().toUpperCase() : '';
      if (!/^[A-F0-9]{12}$/.test(code)) throw new HttpError(400, 'Enter the 12-character class code.');
      const room = db.prepare('SELECT id, name FROM classrooms WHERE code = ? AND archived = 0').get(code);
      if (!room) throw new HttpError(404, 'This class code is invalid or archived.');
      db.prepare('INSERT OR IGNORE INTO enrollments (class_id, student_id) VALUES (?, ?)').run(room.id, student.id);
      return {className: room.name};
    }
  };
}
