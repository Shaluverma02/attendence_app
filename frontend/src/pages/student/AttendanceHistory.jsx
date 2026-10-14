import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiArrowLeft, FiCalendar, FiCheckCircle, FiMinusCircle, FiPieChart, FiDownload, FiRefreshCw } from 'react-icons/fi';
import api from '../../services/api';

const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const labels = { P: 'Present', A: 'Absent', L: 'Leave', H: 'Holiday', '-': 'Unmarked' };
export default function AttendanceHistory() {
  const [from, setFrom] = useState(() => `${today().slice(0,7)}-01`);
  const [to, setTo] = useState(today);
  const [range, setRange] = useState(() => ({ startDate: `${today().slice(0,7)}-01`, endDate: today() }));
  const [status, setStatus] = useState('');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [filterError, setFilterError] = useState('');
  const [loading, setLoading] = useState(true);
  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    const controller = new AbortController(); setLoading(true); setError('');
    api.get('/attendance/me/summary', { params: range, signal: controller.signal }).then(res => setData(res.data)).catch(err => { if (!controller.signal.aborted) setError(err.response?.data?.message || 'Could not load attendance. Please retry.'); }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [range, refresh]);
  const apply = event => {
    event.preventDefault();
    if (!from || !to || from > to || to > today() || new Date(to) - new Date(from) > 365 * 86400000) { setFilterError('Choose dates up to today, in order, spanning at most 366 days.'); return; }
    setFilterError(''); setRange({ startDate: from, endDate: to });
  };
  const student = data?.rows[0];
  const days = (data?.dates || []).map((date, index) => {
    const value = student.attendance[index];
    const matches = data.records.filter(record => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year:'numeric',month:'2-digit',day:'2-digit' }).format(new Date(record.date)) === date).sort((a,b) => new Date(b.updatedAt || b.date) - new Date(a.updatedAt || a.date));
    const record = matches[0];
    return { date, status: value, method: value === 'H' ? 'Holiday' : !record ? '—' : record.markedBy === 'SYSTEM_AUTO' ? 'Automatic' : record.verifiedByAI ? 'Face verified' : record.markedBy === 'ADMIN_MANUAL' ? 'Admin entry' : 'Faculty entry', reason: value === 'H' ? data.holidayReasons[date] : record?.overrideReason || '—' };
  }).reverse().filter(day => !status || day.status === status);
  const download = () => {
    const escape = value => `"${String(value).replace(/^[=+@\-\t\r]/,"'$&").replace(/"/g,'""')}"`;
    const rows = [['Attendance',data.startDate,data.endDate],['Present',student.totalPresent,'Absent',student.totalAbsent,'Leave',student.totalLeave,'Percentage',student.percentage == null ? '—' : `${student.percentage}%`],['Date','Status','Method','Reason'],...days.map(day => [day.date,labels[day.status],day.method,day.reason])];
    const url = URL.createObjectURL(new Blob(['\uFEFF',rows.map(row => row.map(escape).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8;'}));
    const link = document.createElement('a'); link.href=url; link.download=`my_attendance_${data.startDate}_to_${data.endDate}.csv`; link.click(); setTimeout(()=>URL.revokeObjectURL(url),1000);
  };
  return <div className="student-page"><Link className="create-back" to="/student"><FiArrowLeft /> Back to overview</Link><header className="overview-heading"><div><span className="overview-eyebrow">YOUR ATTENDANCE RECORD</span><h1>Attendance history<span className="greeting-dot">.</span></h1><p>Your check-ins, leave and holidays, all in one place.</p></div><button className="overview-refresh" disabled={loading} onClick={() => setRefresh(value=>value+1)}><FiRefreshCw /> Refresh</button></header>
  <section className="overview-panel mb-4"><form className="history-filters" onSubmit={apply}><div><label htmlFor="history-from">From date</label><input id="history-from" type="date" className="form-control" value={from} max={today()} onChange={event=>setFrom(event.target.value)} required /></div><div><label htmlFor="history-to">To date</label><input id="history-to" type="date" className="form-control" value={to} min={from} max={today()} onChange={event=>setTo(event.target.value)} required /></div><button className="btn-primary-custom" type="submit">Apply dates</button><div><label htmlFor="history-status">Status</label><select id="history-status" className="form-select" value={status} onChange={event=>setStatus(event.target.value)}><option value="">All statuses</option>{Object.entries(labels).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></div><button type="button" className="overview-refresh" onClick={download} disabled={loading || !!error || !days.length}><FiDownload /> Download CSV</button></form>{filterError && <div role="alert" className="alert alert-danger m-3">{filterError}</div>}</section>
  {error && <div className="alert alert-danger" role="alert">{error}</div>}{loading ? <div className="overview-loading" role="status">Loading attendance records…</div> : !error && <><section className="overview-stats">{[{title:'Present',value:student?.totalPresent || 0,icon:FiCheckCircle,tone:'green'},{title:'Absent',value:student?.totalAbsent || 0,icon:FiMinusCircle,tone:'rose'},{title:'Leave',value:student?.totalLeave || 0,icon:FiCalendar,tone:'amber'},{title:'Percentage',value:student?.percentage == null ? '—' : `${student.percentage}%`,icon:FiPieChart,tone:'indigo'}].map(({title,value,icon:Icon,tone})=><article className="overview-stat" key={title}><div className="stat-top"><span>{title}</span><span className={`overview-icon ${tone}`}><Icon /></span></div><strong>{value}</strong><small>Selected date range · All statuses</small></article>)}</section><section className="overview-panel"><div className="panel-heading"><div><h3>Daily records</h3><p>{data?.startDate} to {data?.endDate} · {days.length} matching days</p></div></div>{days.length ? <div className="history-table-scroll"><table className="student-history-table"><thead><tr><th scope="col">Date</th><th scope="col">Status</th><th scope="col">Method</th><th scope="col">Reason / note</th></tr></thead><tbody>{days.map(day=><tr key={day.date}><td>{day.date}</td><td><span className={`history-status day-${day.status}`}>{labels[day.status]}</span></td><td>{day.method}</td><td>{day.reason}</td></tr>)}</tbody></table></div> : <div className="overview-empty">No days match your filters.</div>}</section><footer className="overview-footer"><span>Late counts as present. Holidays and unmarked days are excluded from percentage.</span><span>Percentage = Present ÷ (Present + Absent + Leave)</span></footer></>}
  </div>;
}
