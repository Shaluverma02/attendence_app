import { useEffect, useState } from 'react';
import api from '../../services/api';

const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
export default function ManualAttendance() {
  const [classes, setClasses] = useState([]), [subjects, setSubjects] = useState([]), [students, setStudents] = useState([]);
  const [classId, setClassId] = useState(''), [subjectId, setSubjectId] = useState(''), [date, setDate] = useState(today);
  const [newSubject, setNewSubject] = useState({ code: '', name: '' });
  const [loading, setLoading] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState(''), [message, setMessage] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    api.get('/manage/classes', { signal: controller.signal }).then(res => setClasses(res.data)).catch(err => { if (!controller.signal.aborted) setError(err.response?.data?.message || 'Could not load classes.'); });
    return () => controller.abort();
  }, []);
  useEffect(() => {
    setSubjects([]); setStudents([]); setSubjectId(''); setMessage('');
    if (!classId) return;
    const controller = new AbortController();
    api.get('/subject-attendance/subjects', { params: { classId }, signal: controller.signal }).then(res => setSubjects(res.data)).catch(err => { if (!controller.signal.aborted) setError(err.response?.data?.message || 'Could not load subjects.'); });
    return () => controller.abort();
  }, [classId]);
  useEffect(() => {
    setStudents([]); setMessage(''); setError('');
    if (!classId || !subjectId || !date) { setLoading(false); return; }
    const controller = new AbortController(); setLoading(true);
    api.get('/subject-attendance/register', { params: { classId, subjectId, date }, signal: controller.signal }).then(res => setStudents(res.data.students)).catch(err => { if (!controller.signal.aborted) setError(err.response?.data?.message || 'Could not load attendance.'); }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [classId, subjectId, date]);
  const addSubject = async event => {
    event.preventDefault(); setBusy(true); setError(''); setMessage('');
    try { const res = await api.post('/subject-attendance/subjects', { classId, ...newSubject }); setSubjects(items => [...items, res.data]); setSubjectId(res.data._id); setNewSubject({ code: '', name: '' }); }
    catch (err) { setError(err.response?.data?.message || 'Could not add subject.'); }
    finally { setBusy(false); }
  };
  const save = async () => {
    setBusy(true); setError(''); setMessage('');
    try { const res = await api.post('/subject-attendance/register', { classId, subjectId, date, entries: students.map(student => ({ studentId: student._id, status: student.status })) }); setMessage(res.data.message); }
    catch (err) { setError(err.response?.data?.message || 'Could not save attendance.'); }
    finally { setBusy(false); }
  };
  return <section className="card-custom"><div className="card-header-custom"><div><h4>Subject attendance register</h4><p>Choose your class, subject and date. Mark every student Present or Absent.</p></div></div><div className="portal-content">
    {error && <div role="alert" className="alert alert-danger">{error}</div>}{message && <div role="status" className="alert alert-success">{message}</div>}
    <fieldset disabled={busy}><div className="manage-fields">
      <div><label className="form-label" htmlFor="manual-class">Assigned class</label><select id="manual-class" className="form-select" value={classId} onChange={e => setClassId(e.target.value)}><option value="">Select class</option>{classes.map(item => <option key={item._id} value={item._id}>{item.name} · {item.section}</option>)}</select>{!classes.length && <small>Ask the administrator to assign your classes and students.</small>}</div>
      <div><label className="form-label" htmlFor="manual-subject">Subject</label><select id="manual-subject" className="form-select" disabled={!classId} value={subjectId} onChange={e => setSubjectId(e.target.value)}><option value="">Select subject</option>{subjects.map(item => <option key={item._id} value={item._id}>{item.code} · {item.name}</option>)}</select></div>
      <div><label className="form-label" htmlFor="manual-date">Date</label><input id="manual-date" className="form-control" type="date" max={today()} value={date} onChange={e => setDate(e.target.value)} /></div>
    </div>
    {classId && <details className="my-3"><summary>Add a subject to this class</summary><form onSubmit={addSubject} className="manage-fields mt-3"><div><label htmlFor="new-subject-code">Subject code</label><input id="new-subject-code" className="form-control" required maxLength={30} value={newSubject.code} onChange={e => setNewSubject({ ...newSubject, code: e.target.value })} /></div><div><label htmlFor="new-subject-name">Subject name</label><input id="new-subject-name" className="form-control" required maxLength={120} value={newSubject.name} onChange={e => setNewSubject({ ...newSubject, name: e.target.value })} /></div><button className="btn-primary-custom" disabled={busy}>Add subject</button></form></details>}
    {loading ? <p role="status">Loading students…</p> : subjectId && <><div className="d-flex gap-2 my-3"><button className="btn btn-outline-success" onClick={() => setStudents(items => items.map(item => ({ ...item, status: 'Present' })))} disabled={!students.length}>All present</button><button className="btn btn-outline-danger" onClick={() => setStudents(items => items.map(item => ({ ...item, status: 'Absent' })))} disabled={!students.length}>All absent</button></div><div className="table-responsive"><table className="table-custom"><thead><tr><th>Roll number</th><th>Student</th><th>Attendance</th></tr></thead><tbody>{students.map(student => <tr key={student._id}><td>{student.rollNumber}</td><td>{student.name}</td><td><select className="form-select" aria-label={`Attendance for ${student.name} (${student.rollNumber})`} value={student.status} onChange={e => { const status = e.target.value; setStudents(items => items.map(item => item._id === student._id ? { ...item, status } : item)); }}><option value="">Select status</option><option>Present</option><option>Absent</option></select></td></tr>)}</tbody></table></div>{!students.length && <p>No students assigned to this class.</p>}<button className="btn-primary-custom mt-3" onClick={save} disabled={busy || !students.length || students.some(student => !student.status)}>{busy ? 'Saving…' : `Save attendance (${students.length})`}</button><p className="small text-muted mt-3">Saving again updates this subject and date. Unmarked students are not automatically marked absent.</p></>}
    </fieldset></div></section>;
}
