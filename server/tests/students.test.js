import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../src/app.js';
import { pool } from '../src/config/db.js';

const runId = Date.now();
const createdIds = [];
const testEmail = `test.student.${runId}@example.edu`;

before(async () => {
  await pool.query('SELECT 1');
});

after(async () => {
  for (const id of createdIds) {
    await pool.query('DELETE FROM students WHERE id = ?', [id]);
  }
  await pool.end();
});

describe('Health & metadata', () => {
  it('GET /api/health reports database connectivity', async () => {
    const res = await request(app).get('/api/health').expect(200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.status, 'ok');
    assert.ok(res.body.database && typeof res.body.database === 'string');
    assert.equal(typeof res.body.students, 'number');
  });

  it('GET /api/meta returns stats and course options', async () => {
    const res = await request(app).get('/api/meta').expect(200);
    assert.equal(res.body.success, true);
    assert.equal(typeof res.body.data.total, 'number');
    assert.ok(Array.isArray(res.body.data.courseOptions));
  });
});

describe('Student CRUD', () => {
  let studentId;

  it('POST /api/students creates a student', async () => {
    const res = await request(app)
      .post('/api/students')
      .send({ name: 'Test Student', email: testEmail, age: 21, course: 'Computer Science' })
      .expect(201);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.name, 'Test Student');
    assert.equal(res.body.data.email, testEmail);
    assert.equal(res.body.data.age, 21);
    assert.equal(res.body.data.course, 'Computer Science');
    studentId = res.body.data.id;
    createdIds.push(studentId);
  });

  it('POST /api/students rejects duplicate email with 409', async () => {
    const res = await request(app)
      .post('/api/students')
      .send({ name: 'Duplicate', email: testEmail.toUpperCase(), age: 22 })
      .expect(409);
    assert.equal(res.body.success, false);
  });

  it('POST /api/students validates input', async () => {
    const res = await request(app)
      .post('/api/students')
      .send({ name: 'A', email: 'not-an-email', age: 200 })
      .expect(400);
    assert.equal(res.body.success, false);
    assert.ok(res.body.details.name);
    assert.ok(res.body.details.email);
    assert.ok(res.body.details.age);
  });

  it('GET /api/students/:id retrieves the student', async () => {
    const res = await request(app).get(`/api/students/${studentId}`).expect(200);
    assert.equal(res.body.data.email, testEmail);
  });

  it('GET /api/students/:id returns 404 for missing student', async () => {
    await request(app).get('/api/students/99999999').expect(404);
  });

  it('GET /api/students/:id returns 400 for invalid id', async () => {
    await request(app).get('/api/students/abc').expect(400);
  });

  it('PUT /api/students/:id updates the student', async () => {
    const res = await request(app)
      .put(`/api/students/${studentId}`)
      .send({ name: 'Updated Student', age: 25, course: 'Data Science' })
      .expect(200);
    assert.equal(res.body.data.name, 'Updated Student');
    assert.equal(res.body.data.age, 25);
    assert.equal(res.body.data.course, 'Data Science');
    assert.equal(res.body.data.email, testEmail);
  });

  it('PATCH /api/students/:id supports partial update', async () => {
    const res = await request(app)
      .patch(`/api/students/${studentId}`)
      .send({ course: 'Information Technology' })
      .expect(200);
    assert.equal(res.body.data.course, 'Information Technology');
    assert.equal(res.body.data.name, 'Updated Student');
  });

  it('PUT /api/students/:id returns 404 for missing student', async () => {
    await request(app).put('/api/students/99999999').send({ name: 'Nobody' }).expect(404);
  });

  it('DELETE /api/students/:id removes the student', async () => {
    const res = await request(app).delete(`/api/students/${studentId}`).expect(200);
    assert.equal(res.body.success, true);
    await request(app).get(`/api/students/${studentId}`).expect(404);
    await request(app).delete(`/api/students/${studentId}`).expect(404);
  });
});

describe('Search, filtering, sorting and pagination', () => {
  const searchName = `Searchable ${runId}`;
  const searchEmail = `search.${runId}@example.edu`;
  let id1;
  let id2;

  it('sets up two test students', async () => {
    const r1 = await request(app)
      .post('/api/students')
      .send({ name: searchName, email: searchEmail, age: 20, course: 'Physics' })
      .expect(201);
    const r2 = await request(app)
      .post('/api/students')
      .send({ name: searchName, email: `search2.${runId}@example.edu`, age: 30, course: 'Physics' })
      .expect(201);
    id1 = r1.body.data.id;
    id2 = r2.body.data.id;
    createdIds.push(id1, id2);
  });

  it('GET /api/students?search matches name and email', async () => {
    const byName = await request(app).get(`/api/students?search=${encodeURIComponent(searchName)}`).expect(200);
    assert.equal(byName.body.pagination.total, 2);

    const byEmail = await request(app).get(`/api/students?search=${encodeURIComponent(`search.${runId}`)}`).expect(200);
    assert.equal(byEmail.body.pagination.total, 1);
    assert.equal(byEmail.body.data[0].id, id1);
  });

  it('GET /api/students escapes LIKE wildcards', async () => {
    const res = await request(app).get('/api/students?search=%25').expect(200);
    assert.equal(res.body.pagination.total, 0);
  });

  it('GET /api/students filters by course and age range', async () => {
    const res = await request(app)
      .get('/api/students?course=Physics&minAge=25&maxAge=35')
      .expect(200);
    assert.equal(res.body.pagination.total, 1);
    assert.equal(res.body.data[0].id, id2);
  });

  it('GET /api/students sorts and paginates', async () => {
    const res = await request(app)
      .get('/api/students?course=Physics&sortBy=age&sortOrder=DESC&page=1&limit=1')
      .expect(200);
    assert.equal(res.body.data.length, 1);
    assert.equal(res.body.data[0].id, id2);
    assert.equal(res.body.pagination.total, 2);
    assert.equal(res.body.pagination.totalPages, 2);

    const page2 = await request(app)
      .get('/api/students?course=Physics&sortBy=age&sortOrder=DESC&page=2&limit=1')
      .expect(200);
    assert.equal(page2.body.data[0].id, id1);
  });

  it('rejects invalid filter/sort inputs', async () => {
    await request(app).get('/api/students?minAge=300').expect(400);
    await request(app).get('/api/students?sortBy=nonexistent;DROP').expect(200); // falls back to id
  });
});
