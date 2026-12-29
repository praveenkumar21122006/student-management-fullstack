import { pool, verifyDatabaseConnection } from '../config/db.js';
import { AppError } from '../middleware/errorHandler.js';

const SELECT_COLUMNS = 'id, name, email, age, course, created_at, updated_at';
const SORTABLE = new Set(['id', 'name', 'email', 'age', 'course', 'created_at', 'updated_at']);

function parseId(raw) {
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError(400, 'Invalid student id');
  }
  return id;
}

function escapeLike(value) {
  return value.replace(/[\\%_]/g, '\\$&');
}

export async function healthCheck(_req, res) {
  const info = await verifyDatabaseConnection();
  const [[{ count }]] = await pool.query('SELECT COUNT(*) AS count FROM students');
  res.json({
    success: true,
    status: 'ok',
    database: info.database,
    databaseVersion: info.version,
    students: count,
    timestamp: new Date().toISOString(),
  });
}

export async function getMeta(_req, res) {
  const [[stats]] = await pool.query(`
    SELECT
      COUNT(*) AS total,
      ROUND(AVG(age), 1) AS averageAge,
      COUNT(DISTINCT course) AS courses
    FROM students
  `);
  const [courseRows] = await pool.query(
    'SELECT DISTINCT course FROM students WHERE course IS NOT NULL AND course <> "" ORDER BY course ASC'
  );
  res.json({
    success: true,
    data: {
      total: stats.total,
      averageAge: stats.averageAge,
      courses: stats.courses,
      courseOptions: courseRows.map((row) => row.course),
    },
  });
}

export async function getStudents(req, res) {
  const {
    search = '',
    course = '',
    minAge,
    maxAge,
    sortBy = 'id',
    sortOrder = 'ASC',
    page = '1',
    limit = '10',
  } = req.query;

  const conditions = [];
  const params = [];

  if (typeof search === 'string' && search.trim()) {
    const term = `%${escapeLike(search.trim())}%`;
    conditions.push('(name LIKE ? ESCAPE "\\\\" OR email LIKE ? ESCAPE "\\\\" OR course LIKE ? ESCAPE "\\\\")');
    params.push(term, term, term);
  }

  if (typeof course === 'string' && course.trim()) {
    conditions.push('course = ?');
    params.push(course.trim());
  }

  const min = minAge === undefined || minAge === '' ? null : Number(minAge);
  const max = maxAge === undefined || maxAge === '' ? null : Number(maxAge);
  if (min !== null) {
    if (!Number.isInteger(min) || min < 1 || min > 120) throw new AppError(400, 'Invalid minAge');
    conditions.push('age >= ?');
    params.push(min);
  }
  if (max !== null) {
    if (!Number.isInteger(max) || max < 1 || max > 120) throw new AppError(400, 'Invalid maxAge');
    conditions.push('age <= ?');
    params.push(max);
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));
  const offset = (pageNum - 1) * limitNum;

  const column = SORTABLE.has(String(sortBy)) ? sortBy : 'id';
  const direction = String(sortOrder).toUpperCase() === 'DESC' ? 'DESC' : 'ASC';

  const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM students ${where}`, params);
  const [rows] = await pool.query(
    `SELECT ${SELECT_COLUMNS} FROM students ${where} ORDER BY ${column} ${direction} LIMIT ? OFFSET ?`,
    [...params, limitNum, offset]
  );

  res.json({
    success: true,
    data: rows,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.max(1, Math.ceil(total / limitNum)),
    },
  });
}

export async function getStudentById(req, res) {
  const id = parseId(req.params.id);
  const [rows] = await pool.query(`SELECT ${SELECT_COLUMNS} FROM students WHERE id = ?`, [id]);
  if (!rows.length) throw new AppError(404, 'Student not found');
  res.json({ success: true, data: rows[0] });
}

export async function createStudent(req, res) {
  const { name, email, age = null, course = null } = req.body;
  const [result] = await pool.query(
    'INSERT INTO students (name, email, age, course) VALUES (?, ?, ?, ?)',
    [name, email, age, course]
  );
  const [rows] = await pool.query(`SELECT ${SELECT_COLUMNS} FROM students WHERE id = ?`, [result.insertId]);
  res.status(201).json({ success: true, data: rows[0] });
}

export async function updateStudent(req, res) {
  const id = parseId(req.params.id);
  const [existing] = await pool.query('SELECT id FROM students WHERE id = ?', [id]);
  if (!existing.length) throw new AppError(404, 'Student not found');

  const fields = ['name', 'email', 'age', 'course'];
  const assignments = [];
  const values = [];
  for (const field of fields) {
    if (Object.prototype.hasOwnProperty.call(req.body, field)) {
      assignments.push(`${field} = ?`);
      values.push(req.body[field]);
    }
  }
  if (!assignments.length) throw new AppError(400, 'No valid fields provided to update');

  await pool.query(`UPDATE students SET ${assignments.join(', ')} WHERE id = ?`, [...values, id]);
  const [rows] = await pool.query(`SELECT ${SELECT_COLUMNS} FROM students WHERE id = ?`, [id]);
  res.json({ success: true, data: rows[0] });
}

export async function deleteStudent(req, res) {
  const id = parseId(req.params.id);
  const [result] = await pool.query('DELETE FROM students WHERE id = ?', [id]);
  if (!result.affectedRows) throw new AppError(404, 'Student not found');
  res.json({ success: true, message: 'Student deleted successfully', id });
}
