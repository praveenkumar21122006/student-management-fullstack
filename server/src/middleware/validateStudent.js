import { AppError } from './errorHandler.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function validate(payload, { partial = false } = {}) {
  const errors = {};
  const has = (key) => Object.prototype.hasOwnProperty.call(payload, key);

  if (!partial || has('name')) {
    const name = typeof payload.name === 'string' ? payload.name.trim() : '';
    if (!name) errors.name = 'Name is required';
    else if (name.length < 2 || name.length > 100) errors.name = 'Name must be 2–100 characters';
  }

  if (!partial || has('email')) {
    const email = typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : '';
    if (!email) errors.email = 'Email is required';
    else if (email.length > 150 || !EMAIL_RE.test(email)) errors.email = 'Enter a valid email address';
  }

  if (has('age') && payload.age !== null && payload.age !== '' && payload.age !== undefined) {
    const age = Number(payload.age);
    if (!Number.isInteger(age) || age < 1 || age > 120) {
      errors.age = 'Age must be a whole number between 1 and 120';
    }
  }

  if (has('course') && payload.course !== null && payload.course !== undefined) {
    const course = typeof payload.course === 'string' ? payload.course.trim() : null;
    if (course !== null && course.length > 100) errors.course = 'Course must be 100 characters or fewer';
  }

  if (Object.keys(errors).length) {
    throw new AppError(400, 'Validation failed', errors);
  }

  const clean = {};
  if (has('name')) clean.name = payload.name.trim();
  if (has('email')) clean.email = payload.email.trim().toLowerCase();
  if (has('age')) clean.age = payload.age === '' || payload.age === null ? null : Number(payload.age);
  if (has('course')) {
    const course = typeof payload.course === 'string' ? payload.course.trim() : null;
    clean.course = course || null;
  }
  return clean;
}

export const validateCreateStudent = (req, _res, next) => {
  try {
    req.body = validate(req.body || {}, { partial: false });
    next();
  } catch (err) {
    next(err);
  }
};

export const validateUpdateStudent = (req, _res, next) => {
  try {
    req.body = validate(req.body || {}, { partial: true });
    if (!Object.keys(req.body).length) {
      throw new AppError(400, 'No fields provided to update');
    }
    next();
  } catch (err) {
    next(err);
  }
};
