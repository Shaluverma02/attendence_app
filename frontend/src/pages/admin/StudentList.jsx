import { useState, useEffect } from 'react';
import api from '../../services/api';
import { Link } from 'react-router-dom';
import downloadCSV from './exportCSV';
const StudentList = () => {
  const [students, setStudents] = useState([]);
  const [search, setSearch] = useState('');
  const [branchFilter, setBranchFilter] = useState('');
  const [loadError, setLoadError] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchStudents = () => {
    setLoading(true);
    api.get('/students')
      .then(r => setStudents(r.data))
      .catch(() => setLoadError('Could not load page data. Please refresh and try again.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchStudents(); }, []);

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this student and their profile?')) return;
    try {
      await api.delete(`/students/${id}`);
      setStudents(students.filter(s => s._id !== id));
    } catch (e) {
      alert(e.response?.data?.message || 'Delete failed');
    }
  };

  const filtered = students.filter(s => {
    const matchSearch =
      s.userId?.name?.toLowerCase().includes(search.toLowerCase()) ||
      s.rollNumber?.toLowerCase().includes(search.toLowerCase()) ||
      s.userId?.email?.toLowerCase().includes(search.toLowerCase());
    const matchBranch = branchFilter ? s.branch === branchFilter : true;
    return matchSearch && matchBranch;
  });

  const handleExportCSV = () => {
    const data = filtered.map(s => ({
      'Roll Number': s.rollNumber,
      'Name': s.userId?.name || '',
      'Email': s.userId?.email || '',
      'Branch': s.branch,
      'Course': s.course,
      'Semester': s.semester,
      'Face Registered': s.faceDescriptor?.length > 0 ? 'Yes' : 'No',
    }));
    downloadCSV(`students_list_${new Date().toISOString().slice(0, 10)}.csv`, data);
  };

  return (
    <div className="card-custom">
      {loadError && <div className="alert alert-danger m-3" role="alert">{loadError}</div>}
      <div className="card-header-custom d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div>
          <h4 style={{ fontWeight: 700, margin: 0 }}>All Students ({filtered.length})</h4>
          <p style={{ color: '#64748b', fontSize: 13, margin: 0 }}>Enrollment database & biometric status</p>
        </div>
        <div className="d-flex gap-2">
          <button className="btn btn-outline-primary btn-sm px-3" onClick={handleExportCSV} style={{ fontWeight: 600 }}>
            📥 Export CSV
          </button>
          <Link to="/admin/bulk-import" className="btn btn-outline-success btn-sm px-3" style={{ fontWeight: 600 }}>
            📥 Bulk Import
          </Link>
          <Link to="/admin/add-student" className="btn btn-primary-custom btn-sm px-3" style={{ fontWeight: 600 }}>
            + Add Student
          </Link>
        </div>
      </div>

      <div className="p-3 bg-light border-bottom d-flex flex-wrap gap-2">
        <input
          type="text"
          placeholder="🔍 Search by Name, Roll No, or Email..."
          className="form-control"
          style={{ maxWidth: 300 }}
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        <select
          className="form-select"
          style={{ maxWidth: 220 }}
          value={branchFilter}
          onChange={e => setBranchFilter(e.target.value)}
        >
          <option value="">All Branches</option>
          {['Computer Science', 'Information Technology', 'Electronics', 'Mechanical', 'Civil', 'Electrical'].map(b => (
            <option key={b} value={b}>{b}</option>
          ))}
        </select>
      </div>

      <div className="card-body-custom p-0">
        {loading ? (
          <div className="text-center p-4">Loading student records...</div>
        ) : filtered.length === 0 ? (
          <div className="text-center p-4 text-muted">No matching student records found.</div>
        ) : (
          <div className="table-responsive">
            <table className="table-custom">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Roll Number</th>
                  <th>Branch</th>
                  <th>Course</th>
                  <th>Sem</th>
                  <th>Biometric Face</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(s => (
                  <tr key={s._id}>
                    <td data-label="Student">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div style={{ width: 34, height: 34, borderRadius: 8, background: '#ede9fe', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, color: '#4f46e5', flexShrink: 0 }}>
                          {s.userId?.name?.[0]?.toUpperCase() || '?'}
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
                        {s.faceDescriptor?.length > 0 ? '✅ Enrolled' : '⚠️ Pending'}
                      </span>
                    </td>
                    <td data-label="Action">
                      <button
                        onClick={() => handleDelete(s._id)}
                        style={{ background: '#fee2e2', color: '#dc2626', border: 'none', padding: '4px 12px', borderRadius: 6, cursor: 'pointer', fontSize: 12, fontWeight: 600 }}
                      >
                        Delete
                      </button>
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


export default StudentList;
