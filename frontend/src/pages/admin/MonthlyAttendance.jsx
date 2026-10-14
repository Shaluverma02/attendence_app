import { useEffect, useState } from 'react';
import api from '../../services/api';
import './MonthlyAttendance.css';
import HolidayManager from './HolidayManager';

const todayDate = () => new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit',
}).format(new Date());
const currentMonth = () => todayDate().slice(0, 7);
const monthRange = month => {
  const [year, number] = month.split('-').map(Number);
  const last = `${month}-${new Date(Date.UTC(year, number, 0)).getUTCDate()}`;
  return { startDate: `${month}-01`, endDate: last < todayDate() ? last : todayDate() };
};

export default function MonthlyAttendance() {
  const [month, setMonth] = useState(currentMonth);
  const [fromDate, setFromDate] = useState(() => `${currentMonth()}-01`);
  const [toDate, setToDate] = useState(todayDate);
  const [range, setRange] = useState(() => monthRange(currentMonth()));
  const [dayCount, setDayCount] = useState(7);
  const [rangeError, setRangeError] = useState('');
  const [sheet, setSheet] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [branch, setBranch] = useState('');
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    setSheet(null);
    api.get('/attendance/monthly', { params: range || { month }, signal: controller.signal })
      .then(response => setSheet(response.data))
      .catch(err => { if (!controller.signal.aborted) setError(err.response?.data?.message || 'Attendance could not be loaded. Please retry.'); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [month, range, refresh]);

  const rows = (sheet?.rows || []).filter(row =>
    (!branch || row.branch === branch) && `${row.name} ${row.rollNumber}`.toLowerCase().includes(search.toLowerCase())
  );
  const days = sheet?.dates || [];
  const period = sheet ? `${sheet.startDate} to ${sheet.endDate}` : '';
  const selectMonth = value => {
    if (!value) return;
    const next = monthRange(value);
    setMonth(value);
    setFromDate(next.startDate);
    setToDate(next.endDate);
    setRange(next);
    setRangeError('');
  };
  const applyDayCount = () => {
    const count = Number(dayCount);
    if (!Number.isInteger(count) || count < 1 || count > 366) {
      setRangeError('Enter a day count between 1 and 366.');
      return;
    }
    const endDate = todayDate();
    const startDate = new Date(new Date(`${endDate}T00:00:00Z`).getTime() - (count - 1) * 86400000).toISOString().slice(0, 10);
    setFromDate(startDate);
    setToDate(endDate);
    setRange({ startDate, endDate });
    setRangeError('');
  };
  const applyRange = () => {
    if (!fromDate || !toDate || fromDate > toDate || toDate > todayDate() || new Date(toDate) - new Date(fromDate) > 365 * 86400000) {
      setRangeError('Select From and To dates up to today, in order, spanning at most 366 days.');
      return;
    }
    setRangeError('');
    setRange({ startDate: fromDate, endDate: toDate });
  };
  const totalPresent = rows.reduce((sum, row) => sum + row.totalPresent, 0);
  const totalAbsent = rows.reduce((sum, row) => sum + row.totalAbsent, 0);
  const totalLeave = rows.reduce((sum, row) => sum + row.totalLeave, 0);
  const totalMarked = totalPresent + totalAbsent + totalLeave;
  const overallPercentage = totalMarked ? `${(totalPresent / totalMarked * 100).toFixed(1)}%` : '—';
  const formatPercentage = value => value == null ? '—' : `${value.toFixed(1)}%`;
  const download = () => {
    // Quote values and neutralize spreadsheet formulas in student-provided text.
    const escape = value => `"${String(value ?? '').replace(/^[=+@\-\t\r]/, "'$&").replace(/"/g, '""')}"`;
    const data = [
      ['Attendance', period],
      ['P = Present (includes Late)', 'A = Absent', 'L = Leave', 'H = Holiday', '- = Unmarked'],
      ...Object.entries(sheet.holidayReasons || {}).map(([date, reason]) => ['Holiday', date, reason]),
      ['S.No.', 'Student Name', 'Roll Number', 'Branch', ...days, 'Total Present', 'Total Absent', 'Total Leave', 'Attendance Percentage'],
      ...rows.map((row, i) => [i + 1, row.name, row.rollNumber, row.branch, ...row.attendance, row.totalPresent, row.totalAbsent, row.totalLeave, formatPercentage(row.percentage)]),
      ['', 'Total Present', '', '', ...days.map((_, i) => rows.filter(row => row.attendance[i] === 'P').length), totalPresent, totalAbsent, totalLeave, overallPercentage],
    ];
    const url = URL.createObjectURL(new Blob(['\uFEFF', data.map(row => row.map(escape).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8;' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `attendance_${sheet.startDate}_to_${sheet.endDate}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return <div className="monthly-attendance">
    <div className="top-bar flex-wrap gap-3">
      <div><div className="top-bar-title">Attendance Sheet</div><div className="top-bar-subtitle">All registered students · Daily attendance register</div></div>
      <button className="btn-primary-custom" disabled={loading || !!error || !rows.length} onClick={download}>Download CSV (Excel)</button>
    </div>
    <HolidayManager onChange={() => setRefresh(value => value + 1)} />
    <div className="card-custom">
      <div className="card-header-custom flex-wrap gap-3">
        <div><label className="form-label" htmlFor="attendance-month">Select month</label><input id="attendance-month" className="form-control" type="month" min="1900-01" max={currentMonth()} value={month} onChange={event => selectMonth(event.target.value)} /></div>
        <div><label className="form-label" htmlFor="attendance-search">Search student</label><input id="attendance-search" className="form-control" placeholder="Name or roll number" value={search} onChange={event => setSearch(event.target.value)} /></div>
        <div><label className="form-label" htmlFor="attendance-branch">Branch</label><select id="attendance-branch" className="form-select" value={branch} onChange={event => setBranch(event.target.value)}><option value="">All branches</option>{[...new Set((sheet?.rows || []).map(row => row.branch))].sort().map(value => <option key={value}>{value}</option>)}</select></div>
        <button className="btn btn-outline-primary" onClick={() => setRefresh(value => value + 1)} disabled={loading}>Refresh</button>
      </div>
      <div className="p-3 border-bottom d-flex flex-wrap gap-3 align-items-end">
        <div><label className="form-label" htmlFor="attendance-from">From Date</label><input id="attendance-from" type="date" min="1900-01-01" max={todayDate()} className="form-control" value={fromDate} onChange={event => setFromDate(event.target.value)} /></div>
        <div><label className="form-label" htmlFor="attendance-to">To Date</label><input id="attendance-to" type="date" min={fromDate || '1900-01-01'} max={todayDate()} className="form-control" value={toDate} onChange={event => setToDate(event.target.value)} /></div>
        <button className="btn btn-primary" onClick={applyRange}>Apply Date Filter</button>
        <button className="btn btn-outline-secondary" onClick={() => selectMonth(month)}>Reset to Month</button>
        <div><label className="form-label" htmlFor="attendance-days">Last N days (through today)</label><input id="attendance-days" type="number" min="1" max="366" className="form-control" value={dayCount} onChange={event => setDayCount(event.target.value)} /></div>
        <button className="btn btn-outline-primary" onClick={applyDayCount}>Count to Today</button>
        <span className="small text-muted">Counting: {period || 'Loading...'} · {sheet?.days || 0} days (both dates included)</span>
      </div>
      {rangeError && <div className="alert alert-danger m-3" role="alert">{rangeError}</div>}
      <div className="sheet-legend"><span className="sheet-mark mark-P">P</span> Present <span className="sheet-mark mark-A">A</span> Absent <span className="sheet-mark mark-L">L</span> Leave <span className="sheet-mark mark-H">H</span> Holiday <span>— Unmarked</span><span className="ms-auto">{rows.length} students · {totalPresent} total present</span></div>
      <p className="px-4 small text-muted">Percentage = Present / (Present + Absent + Leave) × 100. Holidays and unmarked dates are excluded; no marked days shows —. Late counts as present. Unmarked dates remain blank; multiple records on a day use the latest updated status. Download includes the filtered students.</p>
      {loading ? <div className="p-5 text-center" role="status">Loading monthly attendance...</div> : error ? <div className="m-3 alert alert-danger" role="alert">{error} <button className="btn btn-sm btn-outline-danger" onClick={() => setRefresh(value => value + 1)}>Retry</button></div> : !rows.length ? <div className="p-5 text-center text-muted">No students found for the selected filters.</div> :
        <div className="sheet-scroll" tabIndex={0} role="region" aria-label="Monthly attendance table, scroll horizontally to see all dates">
          <table className="attendance-grid"><caption className="visually-hidden">Attendance for {period}</caption>
            <thead><tr><th scope="col">#</th><th scope="col" className="sheet-student">Student / Roll No.</th>{days.map(day => <th scope="col" key={day}>{range ? day.slice(5) : Number(day.slice(-2))}</th>)}<th scope="col" className="sheet-total">Total Present</th><th scope="col">Absent</th><th scope="col">Leave</th><th scope="col">Attendance %</th></tr></thead>
            <tbody>{rows.map((row, index) => <tr key={row.id}><td>{index + 1}</td><th scope="row" className="sheet-student"><strong>{row.name}</strong><small>{row.rollNumber} · {row.branch}</small></th>{row.attendance.map((status, i) => <td key={i}><span className={`sheet-mark mark-${status}`} title={`${days[i]}: ${{ P: 'Present', A: 'Absent', L: 'Leave', H: sheet.holidayReasons?.[days[i]] || 'Holiday', '-': 'Unmarked' }[status]}`}>{status === '-' ? '—' : status}</span></td>)}<td className="sheet-total">{row.totalPresent}</td><td>{row.totalAbsent}</td><td>{row.totalLeave}</td><td className="sheet-total">{formatPercentage(row.percentage)}</td></tr>)}</tbody>
            <tfoot><tr><th colSpan={2} className="sheet-student">Total Present</th>{days.map((day, i) => <td key={day}>{rows.filter(row => row.attendance[i] === 'P').length}</td>)}<td className="sheet-total">{totalPresent}</td><td>{rows.reduce((sum, row) => sum + row.totalAbsent, 0)}</td><td>{totalLeave}</td><td className="sheet-total">{overallPercentage}</td></tr></tfoot>
          </table>
        </div>}
    </div>
  </div>;
}
