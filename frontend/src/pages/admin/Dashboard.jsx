import React, { useContext, useEffect, useState } from 'react';
import { AuthContext } from '../../context/AuthContext';
import { Routes, Route, Link, useNavigate } from 'react-router-dom';
import Sidebar from '../../components/Sidebar';
import api from '../../services/api';

const navItems = [
  { path: '/admin', icon: '🏠', label: 'Dashboard' },
  { path: '/admin/students', icon: '👥', label: 'Students' },
  { path: '/admin/add-student', icon: '➕', label: 'Add Student' },
  { path: '/admin/attendance', icon: '📋', label: 'Attendance' },
  { path: '/admin/logs', icon: '🔍', label: 'Verification Logs' },
];

// ---- Student List ----
const StudentList = () => {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/students').then(r => setStudents(r.data)).catch(console.error).finally(() => setLoading(false));
  }, []);

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this student?')) return;
    await api.delete(`/students/${id}`);
    setStudents(students.filter(s => s._id !== id));
  };

  return (
    <div className="card-custom">
      <div className="card-header-custom">
        <div>
          <h4 style={{ fontWeight: 700, margin: 0 }}>All Students</h4>
          <p style={{ color: '#64748b', fontSize: 13, margin: 0 }}>{students.length} students registered</p>
        </div>
        <Link to="/admin/add-student" className="btn btn-primary-custom" style={{ padding: '8px 18px', fontSize: 13 }}>+ Add Student</Link>
      </div>
      <div className="card-body-custom" style={{ padding: 0 }}>
        {loading ? <div className="text-center p-4">Loading...</div> : (
          <div className="table-responsive">
            <table className="table-custom">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Roll Number</th>
                  <th>Branch</th>
                  <th>Course</th>
                  <th>Sem</th>
                  <th>Face</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {students.map(s => (
                  <tr key={s._id}>
                    <td data-label="Student">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div style={{ width: 34, height: 34, borderRadius: 8, background: '#ede9fe', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, color: '#4f46e5', flexShrink: 0 }}>
                          {s.userId?.name?.[0]?.toUpperCase()}
                        </div>
                        <div>
                          <div style={{ fontWeight: 600, fontSize: 13 }}>{s.userId?.name}</div>
                          <div style={{ color: '#64748b', fontSize: 12 }}>{s.userId?.email}</div>
                        </div>
                      </div>
                    </td>
                    <td data-label="Roll"><span className="badge-custom badge-primary">{s.rollNumber}</span></td>
                    <td data-label="Branch">{s.branch}</td>
                    <td data-label="Course">{s.course}</td>
                    <td data-label="Semester">{s.semester}</td>
                    <td data-label="Face">
                      <span className={`badge-custom ${s.faceDescriptor?.length > 0 ? 'badge-success' : 'badge-warning'}`}>
                        {s.faceDescriptor?.length > 0 ? '✅ Done' : '⚠️ Pending'}
                      </span>
                    </td>
                    <td data-label="Action">
                      <button onClick={() => handleDelete(s._id)} style={{ background: '#fee2e2', color: '#dc2626', border: 'none', padding: '4px 12px', borderRadius: 6, cursor: 'pointer', fontSize: 13, fontWeight: 600 }}>Delete</button>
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

// ---- Add Student ----
const AddStudent = () => {
  const [formData, setFormData] = useState({ name: '', email: '', password: '', rollNumber: '', branch: '', course: '', semester: '' });
  const [msg, setMsg] = useState(''); const [err, setErr] = useState(''); const [loading, setLoading] = useState(false);
  const handleChange = e => setFormData({ ...formData, [e.target.name]: e.target.value });
  const handleSubmit = async e => {
    e.preventDefault(); setLoading(true); setMsg(''); setErr('');
    try {
      await api.post('/students', formData);
      setMsg('✅ Student added successfully!');
      setFormData({ name: '', email: '', password: '', rollNumber: '', branch: '', course: '', semester: '' });
    } catch (e) { setErr(e.response?.data?.message || 'Failed'); }
    finally { setLoading(false); }
  };
  return (
    <div className="card-custom">
      <div className="card-header-custom"><h4 style={{ fontWeight: 700, margin: 0 }}>Add New Student</h4></div>
      <div className="card-body-custom">
        {msg && <div className="alert alert-success">{msg}</div>}
        {err && <div className="alert alert-danger">{err}</div>}
        <form onSubmit={handleSubmit}>
          <div className="row g-3">
            <div className="col-md-6"><label className="form-label">Full Name</label><input name="name" className="form-control" value={formData.name} onChange={handleChange} required /></div>
            <div className="col-md-6"><label className="form-label">Email</label><input type="email" name="email" className="form-control" value={formData.email} onChange={handleChange} required /></div>
            <div className="col-md-6"><label className="form-label">Roll Number</label><input name="rollNumber" className="form-control" placeholder="e.g. CS2021001" value={formData.rollNumber} onChange={handleChange} required /></div>
            <div className="col-md-6"><label className="form-label">Branch</label>
              <select name="branch" className="form-select" value={formData.branch} onChange={handleChange} required>
                <option value="">Select Branch</option>
                {['Computer Science','Information Technology','Electronics','Mechanical','Civil','Electrical'].map(b => <option key={b}>{b}</option>)}
              </select>
            </div>
            <div className="col-md-6"><label className="form-label">Course</label>
              <select name="course" className="form-select" value={formData.course} onChange={handleChange} required>
                <option value="">Select Course</option>
                {['B.Tech','M.Tech','BCA','MCA','B.Sc'].map(c => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div className="col-md-6"><label className="form-label">Semester</label>
              <select name="semester" className="form-select" value={formData.semester} onChange={handleChange} required>
                <option value="">Select Semester</option>
                {[1,2,3,4,5,6,7,8].map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="col-12"><label className="form-label">Password</label><input type="password" name="password" className="form-control" value={formData.password} onChange={handleChange} required /></div>
          </div>
          <div className="d-flex gap-2 mt-4">
            <button type="submit" className="btn btn-primary-custom" disabled={loading}>{loading ? '⏳ Adding...' : '➕ Add Student'}</button>
            <Link to="/admin/students" className="btn" style={{ border: '2px solid #e2e8f0', borderRadius: 10, padding: '10px 20px', fontWeight: 600 }}>Cancel</Link>
          </div>
        </form>
      </div>
    </div>
  );
};

// ---- Verification Logs ----
const VerificationLogs = () => {
  const [logs, setLogs] = useState([]);
  useEffect(() => { api.get('/face/logs').then(r => setLogs(r.data)).catch(console.error); }, []);
  return (
    <div className="card-custom">
      <div className="card-header-custom"><h4 style={{ fontWeight: 700, margin: 0 }}>Verification Logs</h4><span className="badge-custom badge-primary">{logs.length} entries</span></div>
      <div style={{ padding: 0 }}>
        <table className="table-custom">
          <thead><tr><th>Date & Time</th><th>Student</th><th>Roll No</th><th>Branch</th><th>Status</th><th>Score</th></tr></thead>
          <tbody>
            {logs.map(log => (
              <tr key={log._id}>
                <td data-label="Date">{new Date(log.timestamp).toLocaleString()}</td>
                <td data-label="Student">{log.studentId?.userId?.name || 'Unknown'}</td>
                <td data-label="Roll"><span className="badge-custom badge-primary">{log.studentId?.rollNumber || 'N/A'}</span></td>
                <td data-label="Branch">{log.studentId?.branch || 'N/A'}</td>
                <td data-label="Status"><span className={`badge-custom ${log.status === 'Success' ? 'badge-success' : 'badge-danger'}`}>{log.status === 'Success' ? '✅ Success' : '❌ Failed'}</span></td>
                <td data-label="Score">{log.similarityScore?.toFixed(4) || 'N/A'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// ---- Attendance Records ----
const AttendanceRecords = () => {
  const [records, setRecords] = useState([]);
  useEffect(() => { api.get('/attendance').then(r => setRecords(r.data)).catch(console.error); }, []);
  return (
    <div className="card-custom">
      <div className="card-header-custom"><h4 style={{ fontWeight: 700, margin: 0 }}>All Attendance Records</h4><span className="badge-custom badge-primary">{records.length} records</span></div>
      <table className="table-custom">
        <thead><tr><th>Date</th><th>Student</th><th>Roll No</th><th>Branch</th><th>Status</th><th>AI Verified</th></tr></thead>
        <tbody>
          {records.map(r => (
            <tr key={r._id}>
              <td data-label="Date">{new Date(r.date).toLocaleDateString()}</td>
              <td data-label="Student">{r.studentId?.userId?.name || 'N/A'}</td>
              <td data-label="Roll"><span className="badge-custom badge-primary">{r.studentId?.rollNumber || 'N/A'}</span></td>
              <td data-label="Branch">{r.studentId?.branch || 'N/A'}</td>
              <td data-label="Status"><span className={`badge-custom ${r.status === 'Present' ? 'badge-success' : 'badge-danger'}`}>{r.status}</span></td>
              <td data-label="AI">{r.verifiedByAI ? '✅ Yes' : '❌ No'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

// ---- Main Admin Dashboard ----
const AdminDashboard = () => {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const handleLogout = async () => { await logout(); navigate('/login'); };

  return (
    <div className="dashboard-wrapper">
      <Sidebar title="Admin Panel" subtitle="AI Attendance System" user={user} navItems={navItems} onLogout={handleLogout} />
      <div className="main-content">
        <Routes>
          <Route path="/" element={
            <div>
              <div className="top-bar">
                <div>
                  <div className="top-bar-title">Dashboard Overview</div>
                  <div className="top-bar-subtitle">Welcome back, {user?.name}!</div>
                </div>
                <span className="badge-custom badge-danger">🔴 Admin</span>
              </div>
              <div className="row g-3">
                {[
                  { label: 'Manage Students', icon: '👥', path: '/admin/students', color: '#ede9fe', border: '#4f46e5', text: '#4f46e5' },
                  { label: 'Add Student', icon: '➕', path: '/admin/add-student', color: '#d1fae5', border: '#10b981', text: '#065f46' },
                  { label: 'Attendance', icon: '📋', path: '/admin/attendance', color: '#dbeafe', border: '#3b82f6', text: '#1e40af' },
                  { label: 'Verify Logs', icon: '🔍', path: '/admin/logs', color: '#fef3c7', border: '#f59e0b', text: '#92400e' },
                ].map(card => (
                  <div key={card.path} className="col-md-3 col-6">
                    <Link to={card.path} style={{ textDecoration: 'none' }}>
                      <div className="stat-card" style={{ borderLeftColor: card.border, background: card.color, cursor: 'pointer' }}>
                        <div style={{ fontSize: 32, marginBottom: 8 }}>{card.icon}</div>
                        <div style={{ fontWeight: 700, color: card.text, fontSize: 14 }}>{card.label}</div>
                      </div>
                    </Link>
                  </div>
                ))}
              </div>
            </div>
          } />
          <Route path="/students" element={<StudentList />} />
          <Route path="/add-student" element={<AddStudent />} />
          <Route path="/attendance" element={<AttendanceRecords />} />
          <Route path="/logs" element={<VerificationLogs />} />
        </Routes>
      </div>
    </div>
  );
};

export default AdminDashboard;
