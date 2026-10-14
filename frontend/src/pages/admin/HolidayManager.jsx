import { useEffect, useState } from 'react';
import api from '../../services/api';

export default function HolidayManager({ onChange }) {
  const [holidays, setHolidays] = useState([]);
  const [date, setDate] = useState('');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    api.get('/holidays', { signal: controller.signal }).then(res => setHolidays(res.data)).catch(err => {
      if (!controller.signal.aborted) setError(err.response?.data?.message || 'Could not load holidays.');
    });
    return () => controller.abort();
  }, []);
  const save = async event => {
    event.preventDefault();
    setBusy(true); setError(''); setMessage('');
    try {
      const { data } = await api.post('/holidays', { date, reason });
      setHolidays(current => [...current.filter(item => item.date !== data.date), data].sort((a, b) => b.date.localeCompare(a.date)));
      setReason(''); setMessage(`Holiday saved for ${date}.`); onChange();
    } catch (err) { setError(err.response?.data?.message || 'Could not save holiday.'); }
    finally { setBusy(false); }
  };
  const remove = async holiday => {
    setBusy(true); setError(''); setMessage('');
    try {
      await api.delete(`/holidays/${holiday._id}`);
      setHolidays(current => current.filter(item => item._id !== holiday._id));
      setMessage(`Holiday removed for ${holiday.date}.`); onChange();
    } catch (err) { setError(err.response?.data?.message || 'Could not remove holiday.'); }
    finally { setBusy(false); }
  };
  return <details className="card-custom mb-3">
    <summary className="p-3 fw-semibold" style={{ cursor: 'pointer' }}>Manage Holidays — Date &amp; Reason</summary>
    <div className="p-3 border-top">
      <p className="small text-muted">Sunday is always a holiday. Add other holidays here. Saving the same date updates its reason. Existing attendance is preserved; holiday dates show H and are excluded from counts.</p>
      {error && <div role="alert" className="alert alert-danger">{error}</div>}
      {message && <div role="status" className="alert alert-success">{message}</div>}
      <form onSubmit={save} className="d-flex flex-wrap gap-3 align-items-end mb-3">
        <div><label htmlFor="holiday-date" className="form-label">Holiday Date</label><input id="holiday-date" className="form-control" type="date" min="1900-01-01" required value={date} onChange={event => setDate(event.target.value)} /></div>
        <div className="flex-grow-1"><label htmlFor="holiday-reason" className="form-label">Reason</label><input id="holiday-reason" className="form-control" placeholder="e.g. Diwali, school closed due to rain" required maxLength={500} value={reason} onChange={event => setReason(event.target.value)} /></div>
        <button className="btn btn-primary" disabled={busy || !reason.trim()}>Save Holiday</button>
      </form>
      {holidays.length ? <ul className="list-group">{holidays.map(holiday => <li className="list-group-item d-flex flex-wrap align-items-center gap-3" key={holiday._id}><strong>{holiday.date}</strong><span className="flex-grow-1" style={{ overflowWrap: 'anywhere' }}>{holiday.reason}</span><button className="btn btn-sm btn-outline-secondary" disabled={busy} onClick={() => { setDate(holiday.date); setReason(holiday.reason); }}>Edit</button><button className="btn btn-sm btn-outline-danger" disabled={busy} onClick={() => remove(holiday)}>Remove</button></li>)}</ul> : <p className="small text-muted mb-0">No manual holidays added yet.</p>}
    </div>
  </details>;
}
