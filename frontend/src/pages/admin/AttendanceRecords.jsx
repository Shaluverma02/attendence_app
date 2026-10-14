import { useState, useEffect } from 'react';
import api from '../../services/api';
import downloadCSV from './exportCSV';
const AttendanceRecords = () => {
  const [records, setRecords] = useState([]);
  const [students, setStudents] = useState([]);
  const [loadError, setLoadError] = useState('');
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [branchFilter, setBranchFilter] = useState('');
  const [searchRoll, setSearchRoll] = useState('');
  const [showOverrideModal, setShowOverrideModal] = useState(false);

  // Manual Override Form State
  const [overrideData, setOverrideData] = useState({
    studentId: '',
    date: new Date().toISOString().slice(0, 10),
    status: 'Present',
    overrideReason: 'Medical Exemption',
    subjectId: 'General',
  });
  const [overrideMsg, setOverrideMsg] = useState('');

  const fetchRecords = () => {
    setLoading(true);
    api.get('/attendance')
      .then(r => setRecords(r.data))
      .catch(() => setLoadError('Could not load page data. Please refresh and try again.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchRecords();
    api.get('/students').then(r => setStudents(r.data)).catch(() => setLoadError('Could not load page data. Please refresh and try again.'));
  }, []);

  const handleManualOverride = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/attendance/override', overrideData);
      setOverrideMsg('✅ ' + res.data.message);
      fetchRecords();
      setTimeout(() => { setShowOverrideModal(false); setOverrideMsg(''); }, 1500);
    } catch (err) {
      alert(err.response?.data?.message || 'Override failed');
    }
  };

  const filtered = records.filter(r => {
    const matchStatus = statusFilter ? r.status === statusFilter : true;
    const matchBranch = branchFilter ? r.studentId?.branch === branchFilter : true;
    const matchRoll = searchRoll ? r.studentId?.rollNumber?.toLowerCase().includes(searchRoll.toLowerCase()) : true;
    return matchStatus && matchBranch && matchRoll;
  });

  const handleExportCSV = () => {
    const data = filtered.map(r => ({
      'Date': new Date(r.date).toLocaleDateString(),
      'Student Name': r.studentId?.userId?.name || 'N/A',
      'Roll Number': r.studentId?.rollNumber || 'N/A',
      'Branch': r.studentId?.branch || 'N/A',
      'Status': r.status,
      'Method': r.markedBy === 'ADMIN_MANUAL' ? 'Admin Manual' : 'AI Face',
      'Liveness Verified': r.livenessVerified ? 'Yes' : 'No',
      'Reason / Note': r.overrideReason || (r.location?.distanceMeters !== undefined ? `Distance: ${r.location.distanceMeters}m` : ''),
    }));
    downloadCSV(`attendance_${new Date().toISOString().slice(0, 10)}.csv`, data);
  };

  return (
    <div className="card-custom">
      {loadError && <div className="alert alert-danger m-3" role="alert">{loadError}</div>}
      <div className="card-header-custom d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div>
          <h4 style={{ fontWeight: 700, margin: 0 }}>Daily attendance records</h4>
          <p style={{ color: '#64748b', fontSize: 13, margin: 0 }}>{filtered.length} total attendance records</p>
        </div>
        <div className="d-flex gap-2">
          <button className="btn btn-outline-primary btn-sm px-3" onClick={handleExportCSV} style={{ fontWeight: 600 }}>
            📥 Export CSV
          </button>
          <button className="btn btn-primary-custom btn-sm px-3" onClick={() => setShowOverrideModal(true)} style={{ fontWeight: 600 }}>
            ✏️ Manual Override
          </button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="p-3 bg-light border-bottom d-flex flex-wrap gap-2">
        <input
          type="text"
          placeholder="🔍 Search Roll No..."
          className="form-control"
          style={{ maxWidth: 180 }}
          value={searchRoll}
          onChange={e => setSearchRoll(e.target.value)}
        />
        <select className="form-select" style={{ maxWidth: 160 }} value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
          <option value="">All Statuses</option>
          <option value="Present">Present</option>
          <option value="Late">Late</option>
          <option value="Absent">Absent</option><option value="Leave">Leave</option>
        </select>
        <select className="form-select" style={{ maxWidth: 200 }} value={branchFilter} onChange={e => setBranchFilter(e.target.value)}>
          <option value="">All Branches</option>
          {['Computer Science', 'Information Technology', 'Electronics', 'Mechanical', 'Civil', 'Electrical'].map(b => (
            <option key={b} value={b}>{b}</option>
          ))}
        </select>
      </div>

      {/* Manual Override Modal */}
      {showOverrideModal && (
        <div className="p-4 bg-white border-bottom shadow-sm">
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h5 style={{ fontWeight: 700, margin: 0 }}>Record leave or correct attendance</h5>
            <button className="btn btn-sm btn-outline-secondary" onClick={() => setShowOverrideModal(false)}>✕ Close</button>
          </div>
          {overrideMsg && <div className="alert alert-success">{overrideMsg}</div>}
          <form onSubmit={handleManualOverride}>
            <div className="row g-3">
              <div className="col-md-4">
                <label className="form-label" style={{ fontSize: 13 }}>Select Student</label>
                <select
                  className="form-select"
                  value={overrideData.studentId}
                  onChange={e => setOverrideData({ ...overrideData, studentId: e.target.value })}
                  required
                >
                  <option value="">Select Student...</option>
                  {students.map(s => (
                    <option key={s._id} value={s._id}>{s.rollNumber} - {s.userId?.name} ({s.branch})</option>
                  ))}
                </select>
              </div>
              <div className="col-md-2">
                <label className="form-label" style={{ fontSize: 13 }}>Date</label>
                <input
                  type="date"
                  className="form-control"
                  value={overrideData.date}
                  onChange={e => setOverrideData({ ...overrideData, date: e.target.value })}
                  required
                />
              </div>
              <div className="col-md-2">
                <label className="form-label" style={{ fontSize: 13 }}>Status</label>
                <select
                  className="form-select"
                  value={overrideData.status}
                  onChange={e => setOverrideData({ ...overrideData, status: e.target.value })}
                >
                  <option value="Present">Present</option>
                  <option value="Late">Late</option>
                  <option value="Absent">Absent</option><option value="Leave">Leave</option>
                </select>
              </div>
              <div className="col-md-4">
                <label className="form-label" style={{ fontSize: 13 }}>Audit Exemption Reason</label>
                <select
                  className="form-select"
                  value={overrideData.overrideReason}
                  onChange={e => setOverrideData({ ...overrideData, overrideReason: e.target.value })}
                >
                  <option value="Medical Exemption">Medical Exemption</option>
                  <option value="College Sports Duty">College Sports Duty</option>
                  <option value="Official Academic Duty">Official Academic Duty</option>
                  <option value="Camera / Hardware Glitch">Camera / Hardware Glitch</option>
                  <option value="Approved Leave">Approved Leave</option>
                </select>
              </div>
            </div>
            <button type="submit" className="btn btn-primary-custom mt-3 px-4">
              Save Manual Attendance Override
            </button>
          </form>
        </div>
      )}

      {/* Attendance Table */}
      <div className="card-body-custom p-0">
        {loading ? (
          <div className="text-center p-4">Loading attendance records...</div>
        ) : filtered.length === 0 ? (
          <div className="text-center p-4 text-muted">No attendance logs found matching filters.</div>
        ) : (
          <div className="table-responsive">
            <table className="table-custom">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Student</th>
                  <th>Roll No</th>
                  <th>Branch</th>
                  <th>Status</th>
                  <th>Verification</th>
                  <th>Notes / Reason</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(r => (
                  <tr key={r._id}>
                    <td data-label="Date">{new Date(r.date).toLocaleDateString()}</td>
                    <td data-label="Student"><strong>{r.studentId?.userId?.name || 'N/A'}</strong></td>
                    <td data-label="Roll"><span className="badge-custom badge-primary">{r.studentId?.rollNumber || 'N/A'}</span></td>
                    <td data-label="Branch">{r.studentId?.branch || 'N/A'}</td>
                    <td data-label="Status">
                      <span className={`badge-custom ${r.status === 'Present' ? 'badge-success' : r.status === 'Late' ? 'badge-warning' : 'badge-danger'}`}>
                        {r.status}
                      </span>
                    </td>
                    <td data-label="Verification">
                      {r.markedBy === 'ADMIN_MANUAL' ? (
                        <span className="badge-custom" style={{ background: '#f1f5f9', color: '#475569' }}>👤 Admin Override</span>
                      ) : (
                        <span className="badge-custom badge-success">
                          🤖 AI Face {r.livenessVerified ? '👁️' : ''}
                        </span>
                      )}
                    </td>
                    <td data-label="Notes" style={{ fontSize: 12 }}>
                      {r.overrideReason || (r.location?.distanceMeters !== undefined ? `GPS: ±${r.location.distanceMeters}m` : 'Normal check-in')}
                    </td>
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


export default AttendanceRecords;
