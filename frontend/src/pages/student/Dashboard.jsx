import React, { useContext, useState, useEffect } from 'react';
import { AuthContext } from '../../context/AuthContext';
import { Routes, Route, useNavigate } from 'react-router-dom';
import Sidebar from '../../components/Sidebar';
import FaceScanner from '../../components/FaceScanner';
import api from '../../services/api';

const navItems = [
  { path: '/student', icon: '🏠', label: 'Dashboard' },
  { path: '/student/register-face', icon: '📸', label: 'Register Face' },
  { path: '/student/mark-attendance', icon: '🤖', label: 'Mark Attendance' },
  { path: '/student/my-attendance', icon: '📊', label: 'My Attendance' },
];

// ---- Register Face ----
const RegisterFace = ({ studentProfile }) => {
  const [message, setMessage] = useState('');
  const handleFaceScanned = async (descriptor) => {
    try {
      const res = await api.post('/face/register', { rollNumber: studentProfile?.rollNumber, faceDescriptor: descriptor });
      setMessage({ type: 'success', text: '✅ ' + res.data.message });
    } catch (err) {
      setMessage({ type: 'danger', text: '❌ ' + (err.response?.data?.message || 'Registration Failed') });
    }
  };
  return (
    <div className="card-custom">
      <div className="card-header-custom"><h4 style={{ fontWeight: 700, margin: 0 }}>📸 Register Face Data</h4></div>
      <div className="card-body-custom">
        {message && <div className={`alert alert-${message.type}`}>{message.text}</div>}
        <div className="alert alert-info">
          <strong>Roll Number:</strong> {studentProfile?.rollNumber} &nbsp;|&nbsp; <strong>Branch:</strong> {studentProfile?.branch}
        </div>
        <p style={{ color: '#64748b', marginBottom: 20 }}>Position your face in the camera frame and click Register. Make sure you're in good lighting.</p>
        <FaceScanner onFaceScanned={handleFaceScanned} buttonText="📷 Register My Face" scanningText="Scanning face features..." />
      </div>
    </div>
  );
};

// ---- Mark Attendance ----
const MarkAttendance = ({ studentProfile }) => {
  const [message, setMessage] = useState('');
  const handleFaceScanned = async (descriptor) => {
    try {
      const res = await api.post('/face/verify', { rollNumber: studentProfile?.rollNumber, liveDescriptor: descriptor });
      setMessage({ type: 'success', text: '✅ ' + res.data.message });
    } catch (err) {
      setMessage({ type: 'danger', text: '❌ ' + (err.response?.data?.message || 'Verification Failed') });
    }
  };
  return (
    <div className="card-custom">
      <div className="card-header-custom"><h4 style={{ fontWeight: 700, margin: 0 }}>🤖 AI Face Attendance</h4></div>
      <div className="card-body-custom">
        {message && <div className={`alert alert-${message.type}`}>{message.text}</div>}
        <div className="alert alert-info">
          <strong>Roll Number:</strong> {studentProfile?.rollNumber} &nbsp;|&nbsp; <strong>Branch:</strong> {studentProfile?.branch}
        </div>
        <p style={{ color: '#64748b', marginBottom: 20 }}>Look into the camera to automatically mark your attendance for today.</p>
        <FaceScanner onFaceScanned={handleFaceScanned} buttonText="📷 Mark Attendance" scanningText="Verifying Identity..." />
      </div>
    </div>
  );
};

// ---- My Attendance ----
const MyAttendance = ({ studentProfile }) => {
  const [records, setRecords] = useState([]);
  useEffect(() => {
    if (!studentProfile?.rollNumber) return;
    api.get(`/attendance/student/${studentProfile.rollNumber}`).then(r => setRecords(r.data)).catch(console.error);
  }, [studentProfile]);
  const present = records.filter(r => r.status === 'Present').length;
  const pct = records.length > 0 ? ((present / records.length) * 100).toFixed(1) : 0;
  return (
    <div>
      <div className="row g-3 mb-4">
        {[
          { label: 'Total Classes', val: records.length, color: '#ede9fe', border: '#4f46e5', text: '#4f46e5', icon: '📅' },
          { label: 'Present', val: present, color: '#d1fae5', border: '#10b981', text: '#065f46', icon: '✅' },
          { label: 'Absent', val: records.length - present, color: '#fee2e2', border: '#ef4444', text: '#991b1b', icon: '❌' },
          { label: 'Percentage', val: pct + '%', color: '#dbeafe', border: '#3b82f6', text: '#1e40af', icon: '📊' },
        ].map(card => (
          <div key={card.label} className="col-md-3 col-6">
            <div className="stat-card" style={{ borderLeftColor: card.border, background: card.color }}>
              <div style={{ fontSize: 28 }}>{card.icon}</div>
              <div style={{ fontSize: 24, fontWeight: 800, color: card.text }}>{card.val}</div>
              <div style={{ fontSize: 13, color: '#64748b', fontWeight: 500 }}>{card.label}</div>
            </div>
          </div>
        ))}
      </div>
      <div className="card-custom">
        <div className="card-header-custom"><h4 style={{ fontWeight: 700, margin: 0 }}>Attendance History</h4></div>
        <table className="table-custom">
          <thead><tr><th>Date</th><th>Status</th><th>AI Verified</th></tr></thead>
          <tbody>
            {records.map(r => (
              <tr key={r._id}>
                <td data-label="Date">{new Date(r.date).toLocaleDateString()}</td>
                <td data-label="Status"><span className={`badge-custom ${r.status === 'Present' ? 'badge-success' : 'badge-danger'}`}>{r.status}</span></td>
                <td data-label="AI">{r.verifiedByAI ? '✅ Yes' : '❌ No'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// ---- Main Student Dashboard ----
const StudentDashboard = () => {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const [studentProfile, setStudentProfile] = useState(null);

  useEffect(() => {
    if (!user) return;
    api.get('/students').then(res => {
      const me = res.data.find(s => s.userId?._id === user._id || s.userId === user._id);
      setStudentProfile(me);
    }).catch(console.error);
  }, [user]);

  const handleLogout = async () => { await logout(); navigate('/login'); };

  return (
    <div className="dashboard-wrapper">
      <Sidebar
        title="Student Portal"
        subtitle={studentProfile ? studentProfile.rollNumber : user?.email}
        user={user}
        navItems={navItems}
        onLogout={handleLogout}
      />
      <div className="main-content">
        <Routes>
          <Route path="/" element={
            <div>
              <div className="top-bar">
                <div>
                  <div className="top-bar-title">My Dashboard</div>
                  <div className="top-bar-subtitle">Welcome, {user?.name}!</div>
                </div>
                <span className="badge-custom badge-primary">🎓 Student</span>
              </div>
              {studentProfile ? (
                <div className="row g-3">
                  <div className="col-md-6">
                    <div className="card-custom">
                      <div className="card-header-custom"><h5 style={{ fontWeight: 700, margin: 0 }}>My Profile</h5></div>
                      <div className="card-body-custom">
                        {[
                          { label: 'Roll Number', value: studentProfile.rollNumber },
                          { label: 'Branch', value: studentProfile.branch },
                          { label: 'Course', value: studentProfile.course },
                          { label: 'Semester', value: studentProfile.semester },
                          { label: 'Face Status', value: studentProfile.faceDescriptor?.length > 0 ? '✅ Registered' : '⚠️ Not Registered' },
                        ].map(item => (
                          <div key={item.label} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid #f1f5f9' }}>
                            <span style={{ color: '#64748b', fontSize: 14 }}>{item.label}</span>
                            <span style={{ fontWeight: 600, fontSize: 14 }}>{item.value}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div className="col-md-6">
                    <div className="card-custom">
                      <div className="card-header-custom"><h5 style={{ fontWeight: 700, margin: 0 }}>Quick Actions</h5></div>
                      <div className="card-body-custom d-flex flex-column gap-3">
                        <a href="/student/register-face" style={{ background: '#ede9fe', color: '#4f46e5', padding: '14px 18px', borderRadius: 10, textDecoration: 'none', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 10 }}>📸 Register / Update Face</a>
                        <a href="/student/mark-attendance" style={{ background: '#d1fae5', color: '#065f46', padding: '14px 18px', borderRadius: 10, textDecoration: 'none', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 10 }}>🤖 Mark Today's Attendance</a>
                        <a href="/student/my-attendance" style={{ background: '#dbeafe', color: '#1e40af', padding: '14px 18px', borderRadius: 10, textDecoration: 'none', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 10 }}>📊 View My Attendance</a>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="alert alert-warning">
                  ⚠️ Student profile not found. Please contact your administrator to ensure your roll number is registered.
                </div>
              )}
            </div>
          } />
          <Route path="/register-face" element={<RegisterFace studentProfile={studentProfile} />} />
          <Route path="/mark-attendance" element={<MarkAttendance studentProfile={studentProfile} />} />
          <Route path="/my-attendance" element={<MyAttendance studentProfile={studentProfile} />} />
        </Routes>
      </div>
    </div>
  );
};

export default StudentDashboard;
