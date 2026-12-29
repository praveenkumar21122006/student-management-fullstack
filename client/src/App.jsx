import { useCallback, useEffect, useState } from 'react';
import { api } from './api.js';
import StudentModal from './components/StudentModal.jsx';
import ConfirmDialog from './components/ConfirmDialog.jsx';

const PAGE_LIMIT = 8;

export default function App() {
  const [students, setStudents] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 });
  const [meta, setMeta] = useState({ total: 0, averageAge: 0, courses: 0, courseOptions: [] });
  const [dbStatus, setDbStatus] = useState('Connecting…');

  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [course, setCourse] = useState('');
  const [minAge, setMinAge] = useState('');
  const [maxAge, setMaxAge] = useState('');
  const [sortBy, setSortBy] = useState('id');
  const [sortOrder, setSortOrder] = useState('ASC');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalStudent, setModalStudent] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [deletingStudent, setDeletingStudent] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [toast, setToast] = useState(null);

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const notify = useCallback((message, type = 'success') => {
    setToast({ message, type, id: Date.now() });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [listRes, metaRes] = await Promise.all([
        api.listStudents({ search, course, minAge, maxAge, sortBy, sortOrder, page, limit: PAGE_LIMIT }),
        api.meta(),
      ]);
      setStudents(listRes.data);
      setPagination(listRes.pagination);
      setMeta(metaRes.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [search, course, minAge, maxAge, sortBy, sortOrder, page]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    api
      .health()
      .then((res) => setDbStatus(`${res.database} · ${res.databaseVersion.split('-')[0]}`))
      .catch(() => setDbStatus('Disconnected'));
  }, []);

  const refresh = () => loadData();

  function handleSort(col) {
    if (sortBy === col) setSortOrder((o) => (o === 'ASC' ? 'DESC' : 'ASC'));
    else {
      setSortBy(col);
      setSortOrder('ASC');
    }
    setPage(1);
  }

  async function handleSave(payload) {
    if (modalStudent) {
      await api.updateStudent(modalStudent.id, payload);
      notify('Student updated successfully');
    } else {
      await api.createStudent(payload);
      notify('Student added successfully');
    }
    setShowModal(false);
    setModalStudent(null);
    refresh();
  }

  async function handleDelete() {
    if (!deletingStudent) return;
    setDeleteBusy(true);
    try {
      await api.deleteStudent(deletingStudent.id);
      notify('Student deleted successfully');
      setDeletingStudent(null);
      const nextPage = students.length === 1 && page > 1 ? page - 1 : page;
      setPage(nextPage);
      if (nextPage === page) refresh();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setDeleteBusy(false);
    }
  }

  function clearFilters() {
    setSearchInput('');
    setSearch('');
    setCourse('');
    setMinAge('');
    setMaxAge('');
    setSortBy('id');
    setSortOrder('ASC');
    setPage(1);
  }

  function exportCsv() {
    const header = ['ID', 'Name', 'Email', 'Age', 'Course', 'Created At'];
    const escape = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = students.map((s) =>
      [s.id, s.name, s.email, s.age, s.course, s.created_at].map(escape).join(',')
    );
    const csv = [header.join(','), ...rows].join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `students-page-${page}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const hasFilters = Boolean(search || course || minAge || maxAge);
  const sortArrow = (col) => (sortBy === col ? (sortOrder === 'ASC' ? ' ↑' : ' ↓') : '');

  return (
    <div className="app">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <div className="brand-mark">S</div>
            <div>
              <h1>Student Management</h1>
              <span>React · Express · MySQL</span>
            </div>
          </div>
          <div className="db-badge" title="Database connection status">
            <span className={`dot ${dbStatus === 'Disconnected' ? 'dot-bad' : ''}`} />
            <span>{dbStatus}</span>
          </div>
        </div>
      </header>

      <main className="container">
        <section className="hero">
          <div>
            <p className="eyebrow">ACADEMIC RECORDS</p>
            <h2>Student Directory</h2>
            <p className="subtitle">Search, manage, and keep student records organized in one place.</p>
          </div>
          <button className="btn btn-primary btn-lg" onClick={() => { setModalStudent(null); setShowModal(true); }}>
            + Add Student
          </button>
        </section>

        <section className="stats">
          <div className="stat-card">
            <div className="stat-label">Total Students</div>
            <div className="stat-value">{meta.total}</div>
            <div className="stat-foot">Across all courses</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Courses Offered</div>
            <div className="stat-value">{meta.courses}</div>
            <div className="stat-foot">Distinct programs</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Average Age</div>
            <div className="stat-value">{meta.averageAge ?? '—'}</div>
            <div className="stat-foot">Years</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Showing</div>
            <div className="stat-value">{students.length}</div>
            <div className="stat-foot">Of {pagination.total} matching</div>
          </div>
        </section>

        <section className="panel">
          <div className="toolbar">
            <div className="search-wrap">
              <span className="search-icon" aria-hidden="true">⌕</span>
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search by name, email, or course…"
                aria-label="Search students"
              />
            </div>

            <div className="filters">
              <select value={course} onChange={(e) => { setCourse(e.target.value); setPage(1); }} aria-label="Filter by course">
                <option value="">All courses</option>
                {meta.courseOptions.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <input
                type="number"
                min="1"
                max="120"
                value={minAge}
                onChange={(e) => { setMinAge(e.target.value); setPage(1); }}
                placeholder="Min age"
                aria-label="Minimum age"
                className="age-input"
              />
              <input
                type="number"
                min="1"
                max="120"
                value={maxAge}
                onChange={(e) => { setMaxAge(e.target.value); setPage(1); }}
                placeholder="Max age"
                aria-label="Maximum age"
                className="age-input"
              />
              {hasFilters && <button className="btn btn-ghost btn-sm" onClick={clearFilters}>Clear</button>}
              <button className="btn btn-outline btn-sm" onClick={exportCsv} disabled={!students.length}>
                Export CSV
              </button>
            </div>
          </div>

          {error && (
            <div className="banner banner-error">
              <span>Could not load students: {error}</span>
              <button className="btn btn-outline btn-sm" onClick={refresh}>Retry</button>
            </div>
          )}

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th onClick={() => handleSort('id')} className="sortable">ID{sortArrow('id')}</th>
                  <th onClick={() => handleSort('name')} className="sortable">Student{sortArrow('name')}</th>
                  <th onClick={() => handleSort('email')} className="sortable">Email{sortArrow('email')}</th>
                  <th onClick={() => handleSort('age')} className="sortable">Age{sortArrow('age')}</th>
                  <th onClick={() => handleSort('course')} className="sortable">Course{sortArrow('course')}</th>
                  <th>Joined</th>
                  <th className="col-actions">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan="7" className="state-cell">Loading students…</td></tr>
                ) : students.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="state-cell">
                      <div className="empty-state">
                        <div className="empty-icon">◌</div>
                        <strong>{hasFilters ? 'No matching students' : 'No students yet'}</strong>
                        <span>{hasFilters ? 'Try adjusting your search or filters.' : 'Add your first student to get started.'}</span>
                        {hasFilters ? (
                          <button className="btn btn-outline btn-sm" onClick={clearFilters}>Clear filters</button>
                        ) : (
                          <button className="btn btn-primary btn-sm" onClick={() => { setModalStudent(null); setShowModal(true); }}>
                            + Add Student
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ) : (
                  students.map((s) => (
                    <tr key={s.id}>
                      <td className="muted">#{s.id}</td>
                      <td>
                        <div className="student-cell">
                          <span className="avatar">{s.name.slice(0, 1).toUpperCase()}</span>
                          <strong>{s.name}</strong>
                        </div>
                      </td>
                      <td className="muted">{s.email}</td>
                      <td>{s.age ?? '—'}</td>
                      <td><span className="course-tag">{s.course || 'Unassigned'}</span></td>
                      <td className="muted">{s.created_at ? new Date(s.created_at).toLocaleDateString() : '—'}</td>
                      <td className="col-actions">
                        <button
                          className="btn btn-icon"
                          title="Edit student"
                          onClick={() => { setModalStudent(s); setShowModal(true); }}
                        >
                          Edit
                        </button>
                        <button
                          className="btn btn-icon btn-icon-danger"
                          title="Delete student"
                          onClick={() => setDeletingStudent(s)}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="pagination">
            <span>
              Page <strong>{pagination.page}</strong> of <strong>{pagination.totalPages}</strong> · {pagination.total} records
            </span>
            <div className="page-buttons">
              <button className="btn btn-outline btn-sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                ← Previous
              </button>
              <button className="btn btn-outline btn-sm" disabled={page >= pagination.totalPages} onClick={() => setPage((p) => p + 1)}>
                Next →
              </button>
            </div>
          </div>
        </section>
      </main>

      {showModal && (
        <StudentModal
          student={modalStudent}
          courseOptions={meta.courseOptions}
          onClose={() => { setShowModal(false); setModalStudent(null); }}
          onSave={handleSave}
        />
      )}

      {deletingStudent && (
        <ConfirmDialog
          student={deletingStudent}
          deleting={deleteBusy}
          onClose={() => setDeletingStudent(null)}
          onConfirm={handleDelete}
        />
      )}

      {toast && <div className={`toast toast-${toast.type}`} role="status">{toast.message}</div>}
    </div>
  );
}
