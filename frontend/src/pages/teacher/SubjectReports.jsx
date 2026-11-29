import { useEffect, useState } from 'react';
import api from '../../services/api';
const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
export default function SubjectReports() {
  const [classes, setClasses] = useState([]), [subjects, setSubjects] = useState([]);
  const [filters, setFilters] = useState(() => ({ classId: '', subjectId: '', startDate: `${today().slice(0, 7)}-01`, endDate: today() }));
  const [data, setData] = useState(null), [loading, setLoading] = useState(false), [error, setError] = useState(''), [refresh, setRefresh] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    api.get('/manage/classes', { signal: controller.signal }).then(res => { setClasses(res.data); if (res.data.length) setFilters(value => ({ ...value, classId: res.data[0]._id })); }).catch(err => { if (!controller.signal.aborted) setError(err.response?.data?.message || 'Could not load classes.'); });
    return () => controller.abort();
  }, []);
  useEffect(() => {
    setSubjects([]); if (!filters.classId) return;
    const controller = new AbortController();
    api.get('/subject-attendance/subjects', { params: { classId: filters.classId }, signal: controller.signal }).then(res => setSubjects(res.data)).catch(err => { if (!controller.signal.aborted) setError(err.response?.data?.message || 'Could not load subjects.'); });
    return () => controller.abort();
  }, [filters.classId]);
  useEffect(() => {
    setData(null); if (!filters.classId) return;
    const controller = new AbortController(); setLoading(true); setError('');
    api.get('/subject-attendance/reports', { params: filters, signal: controller.signal }).then(res => setData(res.data)).catch(err => { if (!controller.signal.aborted) setError(err.response?.data?.message || 'Could not load reports.'); }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [filters, refresh]);
  const change = (key, value) => setFilters(current => ({ ...current, [key]: value, ...(key === 'classId' ? { subjectId: '' } : {}) }));
  return <><section className="card-custom mb-4"><div className="portal-content"><div className="manage-fields"><div><label htmlFor="subject-report-class">Assigned class</label><select id="subject-report-class" className="form-select" value={filters.classId} onChange={e => change('classId', e.target.value)}><option value="">Select class</option>{classes.map(item => <option key={item._id} value={item._id}>{item.name} · {item.section}</option>)}</select></div><div><label htmlFor="subject-report-subject">Subject</label><select id="subject-report-subject" className="form-select" value={filters.subjectId} onChange={e => change('subjectId', e.target.value)}><option value="">All subjects</option>{subjects.map(subject => <option key={subject._id} value={subject._id}>{subject.code} · {subject.name}</option>)}</select></div>{[['startDate', 'From'], ['endDate', 'To']].map(([key, label]) => <div key={key}><label htmlFor={`subject-report-${key}`}>{label}</label><input id={`subject-report-${key}`} type="date" className="form-control" max={today()} value={filters[key]} onChange={e => change(key, e.target.value)} /></div>)}</div><button className="btn btn-outline-primary mt-3" disabled={loading || !filters.classId} onClick={() => setRefresh(value => value + 1)}>Refresh records</button></div></section>
    {error && <div role="alert" className="alert alert-danger">{error}</div>}{loading && <p role="status">Loading subject records…</p>}{data && <><section className="card-custom mb-4"><div className="card-header-custom"><h4>Student attendance by subject</h4></div><div className="table-responsive"><table className="table-custom"><thead><tr><th>Student</th><th>Roll number</th><th>Subject</th><th>Present</th><th>Absent</th><th>Attendance</th></tr></thead><tbody>{data.rows.map(row => <tr key={row.id}><td>{row.name}</td><td>{row.rollNumber}</td><td>{row.subject.code} · {row.subject.name}</td><td>{row.present}</td><td>{row.absent}</td><td>{row.percentage}%</td></tr>)}</tbody></table></div>{!data.rows.length && <p className="overview-empty">No subject attendance in this date range.</p>}</section><section className="card-custom"><div className="card-header-custom"><h4>Saved attendance records</h4></div><div className="table-responsive"><table className="table-custom"><thead><tr><th>Date</th><th>Student</th><th>Roll number</th><th>Subject</th><th>Status</th><th>Marked by</th></tr></thead><tbody>{data.records.map(record => <tr key={record._id}><td>{record.date}</td><td>{record.name}</td><td>{record.rollNumber}</td><td>{record.subject.name}</td><td>{record.status}</td><td>{record.markedBy}</td></tr>)}</tbody></table></div></section></>}
  </>;
}
