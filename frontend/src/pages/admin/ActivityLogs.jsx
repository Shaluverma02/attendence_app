import { useEffect, useState } from 'react';
import { FiRefreshCw, FiDownload, FiSearch } from 'react-icons/fi';
import api from '../../services/api';
import downloadCSV from './exportCSV';

export default function ActivityLogs() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [method, setMethod] = useState('');
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    api.get('/face/logs', { signal: controller.signal })
      .then(res => setLogs(res.data))
      .catch(err => {
        if (!controller.signal.aborted) setError(err.response?.data?.message || 'Could not load verification activity.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [refresh]);

  const filtered = logs.filter(log => {
    const matchStatus = !status || log.status === status;
    const matchMethod = !method || (log.method || 'FACE') === method;
    const matchSearch = `${log.studentId?.userId?.name || ''} ${log.studentId?.rollNumber || ''} ${log.notes || ''}`.toLowerCase().includes(search.toLowerCase());
    return matchStatus && matchMethod && matchSearch;
  });

  const format = value => new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));

  return (
    <>
      <div className="management-summary">
        <div><span>Total attempts</span><strong>{loading ? '—' : logs.length}</strong></div>
        <div><span>Successful</span><strong>{loading ? '—' : logs.filter(log => log.status === 'Success').length}</strong></div>
        <div><span>Failed</span><strong>{loading ? '—' : logs.filter(log => log.status !== 'Success').length}</strong></div>
        <div><span>Biometric Machine</span><strong>{loading ? '—' : logs.filter(log => log.method === 'BIOMETRIC_DEVICE').length}</strong></div>
      </div>

      <section className="card-custom">
        <div className="card-header-custom management-toolbar">
          <div>
            <h4>Biometric & Face verification activity</h4>
            <p>Live audit trail of biometric device punches and AI face matching · Times in IST</p>
          </div>
          <div className="d-flex gap-2">
            <button
              className="btn btn-outline-primary"
              disabled={loading || !!error || !filtered.length}
              onClick={() => downloadCSV('verification_activity.csv', filtered.map(log => ({
                Time: format(log.timestamp),
                Name: log.studentId?.userId?.name || 'Unknown',
                'Roll number': log.studentId?.rollNumber || '—',
                Method: log.method === 'BIOMETRIC_DEVICE' ? 'Biometric Machine' : 'Face AI',
                Device: log.deviceId || '—',
                Status: log.status,
                Distance: log.similarityScore || '—',
                Details: log.notes || ''
              })))}
            >
              <FiDownload /> Export
            </button>
            <button className="btn btn-outline-secondary" disabled={loading} aria-label="Refresh activity" onClick={() => setRefresh(v => v + 1)}>
              <FiRefreshCw />
            </button>
          </div>
        </div>

        <div className="management-filter d-flex flex-wrap gap-2">
          <FiSearch />
          <input
            className="form-control"
            style={{ maxWidth: 300 }}
            aria-label="Search verification activity"
            placeholder="Student name, roll number, or device…"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          <select className="form-select" style={{ maxWidth: 170 }} aria-label="Filter status" value={status} onChange={e => setStatus(e.target.value)}>
            <option value="">All statuses</option>
            <option value="Success">Success</option>
            <option value="Failed">Failed</option>
          </select>
          <select className="form-select" style={{ maxWidth: 200 }} aria-label="Filter method" value={method} onChange={e => setMethod(e.target.value)}>
            <option value="">All methods</option>
            <option value="BIOMETRIC_DEVICE">Biometric Machine</option>
            <option value="FACE">Face AI Verification</option>
          </select>
        </div>

        {error && <div className="alert alert-danger m-3" role="alert">{error}</div>}
        {loading ? (
          <div className="overview-loading" role="status">Loading verification activity…</div>
        ) : !error && (
          filtered.length ? (
            <div className="table-responsive">
              <table className="table-custom">
                <thead>
                  <tr>
                    <th>Time (IST)</th>
                    <th>Student</th>
                    <th>Method</th>
                    <th>Result</th>
                    <th>Details</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map(log => (
                    <tr key={log._id}>
                      <td data-label="Time">{format(log.timestamp)}</td>
                      <td data-label="Student">
                        <strong>{log.studentId?.userId?.name || 'Unknown'}</strong>
                        <small className="d-block text-muted">{log.studentId?.rollNumber || '—'}</small>
                      </td>
                      <td data-label="Method">
                        <span className={`badge ${log.method === 'BIOMETRIC_DEVICE' ? 'bg-primary' : 'bg-info text-dark'}`}>
                          {log.method === 'BIOMETRIC_DEVICE' ? '📟 Machine' : '👤 Face AI'}
                        </span>
                        {log.deviceId && <small className="d-block text-muted">{log.deviceId}</small>}
                      </td>
                      <td data-label="Result">
                        <span className={`badge-custom ${log.status === 'Success' ? 'badge-success' : 'badge-danger'}`}>
                          {log.status}
                        </span>
                      </td>
                      <td data-label="Details">{log.notes || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="overview-empty">No verification attempts match your filters.</div>
          )
        )}
      </section>
    </>
  );
}
