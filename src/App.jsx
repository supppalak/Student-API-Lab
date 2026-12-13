import { useEffect, useRef, useState } from 'react';
import { api, getSession, saveSession } from './api.js';

const emptyForm = {
  name: '',
  rollNumber: '',
  email: '',
  subject: '',
  score: '',
  enrolledAt: new Date().toISOString().slice(0, 10),
  isActive: true,
};

const emptyAuth = { name: '', email: '', password: '' };

function Arrow({ direction = 'right' }) {
  return <span aria-hidden="true">{direction === 'left' ? '←' : '→'}</span>;
}

function App() {
  const [session, setSession] = useState(getSession());
  const [health, setHealth] = useState('checking');
  const [students, setStudents] = useState([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, totalPages: 0 });
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('newest');
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [authMode, setAuthMode] = useState('login');
  const [auth, setAuth] = useState(emptyAuth);
  const [authOpen, setAuthOpen] = useState(false);
  const [authClosing, setAuthClosing] = useState(false);
  const authTimer = useRef(null);

  const notify = (type, message) => setNotice({ type, message });

  const loadStudents = async () => {
    setLoading(true);
    try {
      const result = await api.students({ page, limit: 8, search, sort });
      setStudents(result.data);
      setMeta(result);
    } catch (error) {
      notify('error', error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    api.health().then((result) => setHealth(result.status)).catch(() => setHealth('offline'));
  }, []);

  useEffect(() => {
    const timer = setTimeout(loadStudents, search ? 250 : 0);
    return () => clearTimeout(timer);
  }, [page, search, sort]);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(
      () => setNotice((current) => (current ? { ...current, leaving: true } : current)),
      3200,
    );
    return () => clearTimeout(timer);
  }, [notice?.message]);

  useEffect(() => {
    if (!notice?.leaving) return undefined;
    const timer = setTimeout(() => setNotice(null), 240);
    return () => clearTimeout(timer);
  }, [notice?.leaving]);

  useEffect(() => {
    if (!authOpen) return undefined;
    const previousOverflow = document.body.style.overflow;
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') {
        setAuthClosing(true);
        authTimer.current = setTimeout(() => setAuthOpen(false), 240);
      }
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', closeOnEscape);
    };
  }, [authOpen]);

  const changeFilter = (setter) => (event) => {
    setPage(1);
    setter(event.target.value);
  };

  const openAuth = (mode) => {
    clearTimeout(authTimer.current);
    setAuthClosing(false);
    setAuthMode(mode);
    setAuth(emptyAuth);
    setAuthOpen(true);
  };

  const closeAuth = () => {
    clearTimeout(authTimer.current);
    setAuthClosing(true);
    authTimer.current = setTimeout(() => setAuthOpen(false), 240);
  };

  const submitAuth = async (event) => {
    event.preventDefault();
    try {
      const credentials =
        authMode === 'register'
          ? { name: auth.name, email: auth.email, password: auth.password }
          : { email: auth.email, password: auth.password };
      const result = await api.authenticate(authMode, credentials);
      saveSession(result);
      setSession(result);
      closeAuth();
      notify('success', authMode === 'register' ? 'Account created.' : 'Signed in.');
    } catch (error) {
      notify('error', error.message);
    }
  };

  const logout = () => {
    saveSession(null);
    setSession(null);
    notify('success', 'Signed out.');
  };

  const requireSession = () => {
    if (session) return true;
    notify('error', 'Sign in before changing student records.');
    openAuth('login');
    return false;
  };

  const submitStudent = async (event) => {
    event.preventDefault();
    if (!requireSession()) return;

    const payload = {
      name: form.name,
      rollNumber: form.rollNumber,
      email: form.email,
      marks: [{ subject: form.subject, score: Number(form.score) }],
      enrolledAt: form.enrolledAt,
      isActive: form.isActive,
    };

    try {
      if (editingId) await api.updateStudent(editingId, payload);
      else await api.createStudent(payload);
      notify('success', editingId ? 'Student record updated.' : 'Student record created.');
      setForm(emptyForm);
      setEditingId(null);
      await loadStudents();
    } catch (error) {
      notify('error', error.message);
    }
  };

  const editStudent = (student) => {
    setEditingId(student._id);
    setForm({
      name: student.name,
      rollNumber: student.rollNumber,
      email: student.email,
      subject: student.marks?.[0]?.subject || '',
      score: student.marks?.[0]?.score ?? '',
      enrolledAt: student.enrolledAt?.slice(0, 10) || '',
      isActive: student.isActive,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const deleteStudent = async (student) => {
    if (!requireSession()) return;
    if (!window.confirm(`Delete ${student.name}'s record?`)) return;
    try {
      await api.deleteStudent(student._id);
      notify('success', 'Student record deleted.');
      if (students.length === 1 && page > 1) setPage((current) => current - 1);
      else await loadStudents();
    } catch (error) {
      notify('error', error.message);
    }
  };

  const featuredStudent = students[0];
  const featuredScore = featuredStudent?.marks?.[0]?.score;

  return (
    <main className="shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="Student API Lab home">
          <span className="brand-mark">SA</span>
          <span>Student API Lab</span>
        </a>
        <div className="account">
          <span className={`health ${health}`}>
            <i /> API {health === 'checking' ? 'checking' : health}
          </span>
          {session ? (
            <>
              <span className="account-name">{session.user.name}</span>
              <button className="text-button" onClick={logout}>Sign out</button>
            </>
          ) : (
            <>
              <button className="text-button" onClick={() => openAuth('login')}>Sign in</button>
              <button className="button button-small" onClick={() => openAuth('register')}>Create account</button>
            </>
          )}
        </div>
      </header>

      <section className="intro">
        <div className="intro-title">
          <p className="eyebrow">BASDLI507 · AI Assisted Software Development Lab</p>
          <h1>One clear record.<br /><em>Every student.</em></h1>
        </div>
        <div className="intro-side">
          <p className="intro-copy">
            A secure record service for the department. Search, sort, enroll and update without another
            spreadsheet floating through email.
          </p>
          <a className="browse-link" href="#records">Browse the directory <span aria-hidden="true">↓</span></a>
          <aside className="hero-preview" aria-label="Latest student record preview">
            <div className="preview-bar">
              <span className="preview-title">Latest record</span>
              <span className="preview-status">JSON view</span>
            </div>
            <div className="preview-record">
              <span className="preview-avatar">{featuredStudent?.name?.slice(0, 2).toUpperCase() || '—'}</span>
              <div className="preview-person">
                <strong>{featuredStudent?.name || 'Directory ready'}</strong>
                <small>
                  {featuredStudent
                    ? `${featuredStudent.rollNumber} · ${featuredStudent.marks?.[0]?.subject || 'No course'}`
                    : 'Create a record to see it here'}
                </small>
              </div>
              <strong className="preview-score">{featuredScore ?? '—'}</strong>
            </div>
            <div className="preview-meter" aria-hidden="true">
              <span style={{ transform: `scaleX(${(featuredScore || 0) / 100})` }} />
            </div>
            <div className="preview-foot">
              <code>GET /api/students</code>
              <span>Public read</span>
            </div>
          </aside>
        </div>
      </section>

      <section className="metrics" aria-label="Student API summary">
        <div><span>Total records</span><strong>{meta.total.toString().padStart(2, '0')}</strong></div>
        <div><span>Current page</span><strong>{meta.page.toString().padStart(2, '0')}</strong></div>
        <div><span>Access</span><strong>{session ? 'Editor' : 'Read only'}</strong></div>
        <div className="metrics-note">
          <span>REST · JWT · MongoDB</span>
          <p>Every change passes through validation and authentication.</p>
        </div>
      </section>

      <div className="workspace">
        <section className="records" id="records" aria-labelledby="records-title">
          <div className="section-heading">
            <div>
              <p className="section-number">01 / Directory</p>
              <h2 id="records-title">Student records</h2>
            </div>
            <span>{meta.total} {meta.total === 1 ? 'entry' : 'entries'}</span>
          </div>

          <div className="controls">
            <label className="search">
              <span className="sr-only">Search by name</span>
              <span aria-hidden="true">⌕</span>
              <input
                type="search"
                placeholder="Search by name"
                value={search}
                onChange={changeFilter(setSearch)}
              />
            </label>
            <label className="select-wrap">
              <span className="sr-only">Sort records</span>
              <select value={sort} onChange={changeFilter(setSort)}>
                <option value="newest">Newest first</option>
                <option value="marks">Highest marks</option>
              </select>
            </label>
          </div>

          <div className="table-frame">
            {loading ? (
              <div className="loading" role="status"><span />Loading records…</div>
            ) : students.length ? (
              <table>
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Roll no.</th>
                    <th>Course</th>
                    <th>Score</th>
                    <th>Status</th>
                    <th><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody>
                  {students.map((student) => (
                    <tr key={student._id}>
                      <td data-label="Student">
                        <div className="student-cell">
                          <span className="avatar">{student.name.slice(0, 2).toUpperCase()}</span>
                          <div><strong>{student.name}</strong><small>{student.email}</small></div>
                        </div>
                      </td>
                      <td data-label="Roll no."><code>{student.rollNumber}</code></td>
                      <td data-label="Course">{student.marks?.[0]?.subject || '—'}</td>
                      <td data-label="Score"><strong>{student.marks?.[0]?.score ?? '—'}</strong></td>
                      <td data-label="Status">
                        <span className={`status ${student.isActive ? 'active' : 'inactive'}`}>
                          {student.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="row-actions">
                        <button onClick={() => editStudent(student)} aria-label={`Edit ${student.name}`}>Edit</button>
                        <button className="danger" onClick={() => deleteStudent(student)} aria-label={`Delete ${student.name}`}>Delete</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="empty">
                <span>00</span>
                <h3>No records found</h3>
                <p>{search ? 'Try a different name.' : 'Add the first student using the form.'}</p>
              </div>
            )}
          </div>

          <div className="pagination">
            <p>Page {meta.totalPages ? meta.page : 0} of {meta.totalPages}</p>
            <div>
              <button disabled={page <= 1 || loading} onClick={() => setPage(page - 1)} aria-label="Previous page">
                <Arrow direction="left" /> Previous
              </button>
              <button disabled={page >= meta.totalPages || loading} onClick={() => setPage(page + 1)} aria-label="Next page">
                Next <Arrow />
              </button>
            </div>
          </div>
        </section>

        <aside className="editor" aria-labelledby="editor-title">
          <div className="section-heading compact">
            <div>
              <p className="section-number">02 / Intake</p>
              <h2 id="editor-title">{editingId ? 'Edit record' : 'Enroll a student'}</h2>
            </div>
            {editingId && <button className="text-button" onClick={() => { setEditingId(null); setForm(emptyForm); }}>Cancel</button>}
          </div>
          <p className="form-intro">
            {session
              ? 'Changes are saved directly to MongoDB and appear in the directory.'
              : 'Sign in to add or change a record. Public visitors can browse the directory.'}
          </p>
          <form onSubmit={submitStudent} className="student-form">
            <label>Full name<input required minLength="2" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="e.g. Meera Nair" /></label>
            <label>Roll number<input required value={form.rollNumber} onChange={(event) => setForm({ ...form, rollNumber: event.target.value })} placeholder="e.g. 24IS032" /></label>
            <label>Email address<input required type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="meera@example.com" /></label>
            <div className="form-pair">
              <label>Course<input required value={form.subject} onChange={(event) => setForm({ ...form, subject: event.target.value })} placeholder="Web technologies" /></label>
              <label>Score<input required type="number" min="0" max="100" value={form.score} onChange={(event) => setForm({ ...form, score: event.target.value })} placeholder="88" /></label>
            </div>
            <label>Enrolled on<input required type="date" value={form.enrolledAt} onChange={(event) => setForm({ ...form, enrolledAt: event.target.value })} /></label>
            <label className="check">
              <input type="checkbox" checked={form.isActive} onChange={(event) => setForm({ ...form, isActive: event.target.checked })} />
              <span>Student is currently active</span>
            </label>
            <button className="button submit" type="submit">
              {editingId ? 'Save changes' : 'Create record'} <Arrow />
            </button>
          </form>
        </aside>
      </div>

      <footer>
        <p>Student API Lab <span>·</span> Atria Institute of Technology</p>
        <code>GET /api/students</code>
      </footer>

      {authOpen && (
        <div className={`modal-backdrop ${authClosing ? 'closing' : ''}`} onMouseDown={(event) => event.target === event.currentTarget && closeAuth()}>
          <section className={`auth-modal ${authClosing ? 'closing' : ''}`} role="dialog" aria-modal="true" aria-labelledby="auth-title">
            <button className="modal-close" onClick={closeAuth} aria-label="Close sign in dialog">×</button>
            <p className="section-number">Secure access</p>
            <h2 id="auth-title">{authMode === 'register' ? 'Create an account' : 'Welcome back'}</h2>
            <p>{authMode === 'register' ? 'One account is all you need to manage records.' : 'Sign in to create, edit or delete student records.'}</p>
            <form onSubmit={submitAuth}>
              {authMode === 'register' && <label>Full name<input required minLength="2" autoFocus value={auth.name} onChange={(event) => setAuth({ ...auth, name: event.target.value })} /></label>}
              <label>Email address<input required type="email" autoFocus={authMode === 'login'} value={auth.email} onChange={(event) => setAuth({ ...auth, email: event.target.value })} /></label>
              <label>Password<input required minLength="8" type="password" value={auth.password} onChange={(event) => setAuth({ ...auth, password: event.target.value })} /></label>
              <button className="button submit" type="submit">{authMode === 'register' ? 'Create account' : 'Sign in'} <Arrow /></button>
            </form>
            <button className="auth-switch" onClick={() => setAuthMode(authMode === 'login' ? 'register' : 'login')}>
              {authMode === 'login' ? 'New here? Create an account' : 'Already have an account? Sign in'}
            </button>
          </section>
        </div>
      )}

      {notice && <div className={`toast ${notice.type} ${notice.leaving ? 'leaving' : ''}`} role="status">{notice.message}</div>}
    </main>
  );
}

export default App;
