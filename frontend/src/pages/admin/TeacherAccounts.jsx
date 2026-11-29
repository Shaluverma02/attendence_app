import { useEffect, useState } from 'react';
import api from '../../services/api';
const empty = { name: '', email: '', password: '' };
export default function TeacherAccounts() {
  const [teachers, setTeachers] = useState([]), [form, setForm] = useState(empty), [editing, setEditing] = useState('');
  const [busy, setBusy] = useState(false), [loading, setLoading] = useState(true), [error, setError] = useState(''), [message, setMessage] = useState('');
  const load = async () => {
    setLoading(true);
    try { const res = await api.get('/manage/teachers'); setTeachers(res.data); }
    catch (err) { setError(err.response?.data?.message || 'Could not load teacher accounts.'); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);
  const submit = async event => {
    event.preventDefault(); setBusy(true); setError(''); setMessage('');
    try {
      if (editing) await api.patch(`/manage/teachers/${editing}`, form);
      else await api.post('/manage/teachers', form);
      setMessage(editing ? 'Teacher record updated.' : 'Teacher account created. Assign classes from Classes & Sections.');
      setEditing(''); setForm(empty); await load();
    } catch (err) { setError(err.response?.data?.message || 'Could not save teacher account.'); }
    finally { setBusy(false); }
  };
  return <>{error && <div role="alert" className="alert alert-danger">{error}</div>}{message && <div role="status" className="alert alert-success">{message}</div>}
    <section className="card-custom mb-4"><div className="card-header-custom"><h4>{editing ? 'Edit teacher account' : 'Create teacher account'}</h4></div><form className="portal-content" onSubmit={submit}><fieldset disabled={busy}><div className="manage-fields">
      <div><label htmlFor="account-name" className="form-label">Full name</label><input id="account-name" className="form-control" maxLength={100} required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></div>
      <div><label htmlFor="account-email" className="form-label">Email address</label><input id="account-email" type="email" className="form-control" maxLength={100} required value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} /></div>
      <div><label htmlFor="account-password" className="form-label">{editing ? 'New password (optional)' : 'Initial password'}</label><input id="account-password" type="password" autoComplete="new-password" className="form-control" minLength={8} maxLength={128} required={!editing} value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} />{editing && <small>Leave blank to keep the current password.</small>}</div>
    </div><div className="d-flex gap-2 mt-3"><button className="btn-primary-custom">{busy ? 'Saving…' : editing ? 'Save changes' : 'Create teacher'}</button>{editing && <button type="button" className="btn btn-outline-secondary" onClick={() => { setEditing(''); setForm(empty); setError(''); }}>Cancel</button>}</div></fieldset></form></section>
    <section className="card-custom"><div className="card-header-custom"><h4>Teacher accounts</h4><button className="btn btn-outline-secondary" disabled={busy || loading} onClick={() => { setError(''); load(); }}>Refresh</button></div>{loading ? <p role="status" className="m-3">Loading teachers…</p> : teachers.length ? teachers.map(teacher => <div className="portal-list-item" key={teacher._id}><button className="btn btn-outline-primary float-end" disabled={busy} onClick={() => { setEditing(teacher._id); setForm({ name: teacher.name, email: teacher.email, password: '' }); setError(''); setMessage(''); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>Edit</button><strong>{teacher.name}</strong><p>{teacher.email}</p><small>Only assigned classes are accessible.</small></div>) : <p className="overview-empty">No teacher accounts yet.</p>}</section>
  </>;
}
