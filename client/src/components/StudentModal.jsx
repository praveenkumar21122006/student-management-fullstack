import { useEffect, useState } from 'react';

const EMPTY = { name: '', email: '', age: '', course: '' };

export default function StudentModal({ student, courseOptions, onClose, onSave }) {
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [serverError, setServerError] = useState('');

  const isEdit = Boolean(student);

  useEffect(() => {
    setForm(
      student
        ? {
            name: student.name || '',
            email: student.email || '',
            age: student.age ?? '',
            course: student.course || '',
          }
        : EMPTY
    );
    setErrors({});
    setServerError('');
  }, [student]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !saving) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, saving]);

  function validate() {
    const next = {};
    if (form.name.trim().length < 2) next.name = 'Name must be at least 2 characters';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim())) next.email = 'Enter a valid email address';
    if (form.age !== '' && (!Number.isInteger(Number(form.age)) || Number(form.age) < 1 || Number(form.age) > 120)) {
      next.age = 'Age must be between 1 and 120';
    }
    if (form.course.trim().length > 100) next.course = 'Course is too long';
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setServerError('');
    if (!validate()) return;

    setSaving(true);
    try {
      await onSave({
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        age: form.age === '' ? null : Number(form.age),
        course: form.course.trim() || null,
      });
    } catch (err) {
      if (err.details) setErrors(err.details);
      else setServerError(err.message);
    } finally {
      setSaving(false);
    }
  }

  const change = (key) => (e) => {
    setForm((prev) => ({ ...prev, [key]: e.target.value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && !saving && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <div className="modal-header">
          <div>
            <h2 id="modal-title">{isEdit ? 'Edit Student' : 'Add New Student'}</h2>
            <p>{isEdit ? 'Update the student record below.' : 'Fill in the details to register a student.'}</p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close" disabled={saving}>
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          {serverError && <div className="form-alert">{serverError}</div>}

          <div className="form-grid">
            <label className="field field-full">
              <span>Full Name <em>*</em></span>
              <input
                autoFocus
                type="text"
                value={form.name}
                onChange={change('name')}
                placeholder="e.g. Aarav Sharma"
                className={errors.name ? 'invalid' : ''}
              />
              {errors.name && <small className="field-error">{errors.name}</small>}
            </label>

            <label className="field field-full">
              <span>Email Address <em>*</em></span>
              <input
                type="email"
                value={form.email}
                onChange={change('email')}
                placeholder="e.g. aarav@university.edu"
                className={errors.email ? 'invalid' : ''}
              />
              {errors.email && <small className="field-error">{errors.email}</small>}
            </label>

            <label className="field">
              <span>Age</span>
              <input
                type="number"
                min="1"
                max="120"
                value={form.age}
                onChange={change('age')}
                placeholder="e.g. 21"
                className={errors.age ? 'invalid' : ''}
              />
              {errors.age && <small className="field-error">{errors.age}</small>}
            </label>

            <label className="field">
              <span>Course</span>
              <input
                list="course-suggestions"
                type="text"
                value={form.course}
                onChange={change('course')}
                placeholder="e.g. Computer Science"
                className={errors.course ? 'invalid' : ''}
              />
              <datalist id="course-suggestions">
                {courseOptions.map((c) => <option key={c} value={c} />)}
              </datalist>
              {errors.course && <small className="field-error">{errors.course}</small>}
            </label>
          </div>

          <div className="modal-actions">
            <button type="button" className="btn btn-ghost" onClick={onClose} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving…' : isEdit ? 'Save Changes' : 'Add Student'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
