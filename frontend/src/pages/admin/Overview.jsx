import { useContext, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiArrowUpRight, FiUsers, FiCheckCircle, FiUserMinus, FiCalendar, FiClock, FiRefreshCw, FiUpload, FiSettings, FiAlertCircle, FiPlus, FiActivity } from 'react-icons/fi';
import { AuthContext } from '../../context/AuthContext';
import api from '../../services/api';
import DashboardTrends from './DashboardTrends';

export default function Overview() {
  const { user } = useContext(AuthContext);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [refresh, setRefresh] = useState(0);
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true); setError('');
    Promise.all([
      api.get('/attendance/monthly', { params: { startDate: `${today.slice(0, 7)}-01`, endDate: today }, signal: controller.signal }),
      api.get('/settings', { signal: controller.signal }),
    ]).then(([sheet, settings]) => setData({ sheet: sheet.data, settings: settings.data }))
      .catch(err => { if (!controller.signal.aborted) setError(err.response?.data?.message || 'Could not load dashboard. Please try again.'); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [today, refresh]);
  const rows = data?.sheet.rows || [];
  const index = data?.sheet.dates.indexOf(today) ?? -1;
  const count = status => rows.filter(row => row.attendance[index] === status).length;
  const present = count('P');
  const absent = count('A');
  const leave = count('L');
  const pending = count('-');
  const holiday = data?.sheet.holidayReasons?.[today];
  const threshold = data?.settings.minAttendancePercentage ?? 75;
  const attention = rows.filter(row => row.percentage !== null && row.percentage < threshold).sort((a, b) => a.percentage - b.percentage);
  const branches = [...new Set(rows.map(row => row.branch))].map(branch => {
    const students = rows.filter(row => row.branch === branch);
    const total = students.reduce((sum, row) => sum + row.totalPresent + row.totalAbsent + row.totalLeave, 0);
    const present = students.reduce((sum, row) => sum + row.totalPresent, 0);
    return { name: branch, students: students.length, percentage: total ? present / total * 100 : null };
  });
  const dateLabel = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date());
  const window = data?.settings.timeWindow;
  const actions = [
    { path: '/admin/monthly-attendance', icon: FiCalendar, title: 'Attendance sheet', text: 'Date filters, percentages & downloads', color: 'indigo' },
    { path: '/admin/add-student', icon: FiPlus, title: 'Add a student', text: 'Create a new student profile', color: 'green' },
    { path: '/admin/attendance', icon: FiCheckCircle, title: 'Mark leave or correct a record', text: 'Manage daily attendance with a reason', color: 'amber' },
    { path: '/admin/bulk-import', icon: FiUpload, title: 'Import students', text: 'Upload your student list from CSV', color: 'blue' },
  ];
  return <div className="admin-overview">
    <header className="overview-heading"><div><span className="overview-eyebrow">YOUR CAMPUS, AT A GLANCE</span><h1>Welcome back, {user?.name?.split(' ')[0] || 'Admin'}<span className="greeting-dot">.</span></h1><p>{dateLabel} · IST</p></div><button className="overview-refresh" disabled={loading} onClick={() => setRefresh(value => value + 1)}><FiRefreshCw className={loading ? 'refresh-spinning' : ''} /> Refresh</button></header>
    {error && <div role="alert" className="alert alert-danger">{error}</div>}
    {loading ? <div className="overview-loading" role="status"><FiActivity /> Loading your attendance overview…</div> : !error && <>
      <section className="overview-hero"><div><span className="hero-label">ATTENDANCE MANAGEMENT</span><h2>A clear view of every day.</h2><p>Track attendance, manage holidays and keep your student records up to date.</p><Link to="/admin/monthly-attendance" className="hero-button">Open attendance sheet <FiArrowUpRight /></Link></div><div className="hero-status"><FiClock /><span>Attendance window</span><strong>{window?.enabled ? `${window.startTime} – ${window.endTime}` : 'No time restriction'}</strong><small>{holiday ? `Holiday today: ${holiday}` : window?.enabled ? 'IST · Auto-absent after closing time' : 'Enable time window in settings'}</small><Link to="/admin/settings">Manage rules <FiArrowUpRight /></Link></div></section>
      <section className="overview-stats" aria-label="Today’s attendance">
        {[
          { title: 'Registered students', value: rows.length, icon: FiUsers, tone: 'indigo', detail: 'Across all branches' },
          { title: 'Present today', value: present, icon: FiCheckCircle, tone: 'green', detail: 'Includes late check-ins' },
          { title: 'Absent today', value: absent, icon: FiUserMinus, tone: 'rose', detail: holiday ? 'Holiday — no absence counted' : 'Recorded absences only' },
          { title: 'On leave', value: leave, icon: FiCalendar, tone: 'amber', detail: `${pending} students yet to be marked` },
        ].map(({ title, value, icon: Icon, tone, detail }) => <article className="overview-stat" key={title}><div className="stat-top"><span>{title}</span><span className={`overview-icon ${tone}`}><Icon /></span></div><strong>{value}</strong><small>{detail}</small></article>)}
      </section>
      <DashboardTrends />
      <div className="overview-columns"><section className="overview-panel"><div className="panel-heading"><div><h3>Quick actions</h3><p>Everything you need, one click away.</p></div><FiArrowUpRight /></div><div className="action-grid">{actions.map(({ path, icon: Icon, title, text, color }) => <Link className="overview-action" to={path} key={path}><span className={`overview-icon ${color}`}><Icon /></span><strong>{title}</strong><span>{text}</span><FiArrowUpRight className="action-arrow" /></Link>)}</div></section>
        <section className="overview-panel"><div className="panel-heading"><div><h3>Branch attendance</h3><p>This month through today · Holidays excluded</p></div><span className="overview-tag">{branches.length} branches</span></div><div className="branch-list">{branches.length ? branches.map(branch => <div className="branch-item" key={branch.name}><div><strong>{branch.name}</strong><span>{branch.percentage === null ? 'No records' : `${branch.percentage.toFixed(1)}%`}</span></div><div className="branch-track"><span style={{ width: `${branch.percentage || 0}%`, background: branch.percentage !== null && branch.percentage < threshold ? '#f59e0b' : '#6366f1' }} /></div><small>{branch.students} registered students</small></div>) : <p className="overview-empty">Add students to see branch attendance here.</p>}</div></section>
      </div>
      <section className="overview-panel attention-panel"><div className="panel-heading"><div><h3><FiAlertCircle /> Students needing attention</h3><p>Below {threshold}% this month · Present ÷ marked days</p></div><Link to="/admin/monthly-attendance" className="overview-text-link">View full sheet <FiArrowUpRight /></Link></div>{attention.length ? <div className="attention-list">{attention.slice(0, 5).map(row => <div className="attention-row" key={row.id}><span className="student-initial">{row.name[0]?.toUpperCase()}</span><div><strong>{row.name}</strong><small>{row.rollNumber} · {row.branch}</small></div><span className="attention-percentage">{row.percentage.toFixed(1)}%</span></div>)}</div> : <div className="overview-empty"><FiCheckCircle /> {rows.length ? 'No students below the threshold in the available records.' : 'Student attendance will appear once you add students.'}</div>}</section>
      <footer className="overview-footer"><span>Sunday and manual holidays are excluded from counts. Leave counts as a marked day.</span><Link to="/admin/settings"><FiSettings /> Attendance settings</Link></footer>
    </>}
  </div>;
}
