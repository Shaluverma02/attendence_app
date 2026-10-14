import { useState, useEffect } from 'react';
import api from '../../services/api';
const VerificationLogs = () => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/face/logs')
      .then(r => setLogs(r.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="card-custom">
      <div className="card-header-custom">
        <h4 style={{ fontWeight: 700, margin: 0 }}>🔍 AI Biometric Verification Logs</h4>
        <span className="badge-custom badge-primary">{logs.length} biometric passes</span>
      </div>
      <div className="card-body-custom p-0">
        {loading ? (
          <div className="text-center p-4">Loading verification audit logs...</div>
        ) : logs.length === 0 ? (
          <div className="text-center p-4 text-muted">No verification logs available yet.</div>
        ) : (
          <div className="table-responsive">
            <table className="table-custom">
              <thead>
                <tr>
                  <th>Timestamp</th>
                  <th>Student</th>
                  <th>Roll No</th>
                  <th>Branch</th>
                  <th>Status</th>
                  <th>Euclidean Distance</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {logs.map(log => (
                  <tr key={log._id}>
                    <td data-label="Date">{new Date(log.timestamp).toLocaleString()}</td>
                    <td data-label="Student"><strong>{log.studentId?.userId?.name || 'Unknown'}</strong></td>
                    <td data-label="Roll"><span className="badge-custom badge-primary">{log.studentId?.rollNumber || 'N/A'}</span></td>
                    <td data-label="Branch">{log.studentId?.branch || 'N/A'}</td>
                    <td data-label="Status">
                      <span className={`badge-custom ${log.status === 'Success' ? 'badge-success' : 'badge-danger'}`}>
                        {log.status === 'Success' ? '✅ Success' : '❌ Failed'}
                      </span>
                    </td>
                    <td data-label="Score"><code>{log.similarityScore?.toFixed(4) || 'N/A'}</code></td>
                    <td data-label="Details" style={{ fontSize: 12, color: '#64748b' }}>{log.notes}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};


export default VerificationLogs;
