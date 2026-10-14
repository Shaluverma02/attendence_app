import { useState, useEffect } from 'react';
import api from '../../services/api';
import downloadCSV from './exportCSV';
const DefaultersList = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/attendance/analytics')
      .then(res => setData(res.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const defaulters = data?.defaulters || [];

  const handleExportCSV = () => {
    const formatted = defaulters.map(d => ({
      'Roll Number': d.rollNumber,
      'Name': d.name,
      'Email': d.email,
      'Branch': d.branch,
      'Total Classes': d.totalClasses,
      'Attended Classes': d.presentClasses,
      'Attendance Percentage': `${d.percentage}%`,
      'Status': 'Defaulter (<75%)',
    }));
    downloadCSV(`attendance_defaulters_${new Date().toISOString().slice(0, 10)}.csv`, formatted);
  };

  return (
    <div className="card-custom">
      <div className="card-header-custom d-flex justify-content-between align-items-center">
        <div>
          <h4 style={{ fontWeight: 700, margin: 0 }}>⚠️ Defaulters List ({defaulters.length})</h4>
          <p style={{ color: '#64748b', fontSize: 13, margin: 0 }}>
            Students with attendance below {data?.summary?.minThreshold || 75}% threshold
          </p>
        </div>
        <button className="btn btn-outline-danger btn-sm" onClick={handleExportCSV}>
          📥 Export Defaulters CSV
        </button>
      </div>

      <div className="card-body-custom p-0">
        {loading ? (
          <div className="text-center p-4">Calculating attendance ratios...</div>
        ) : defaulters.length === 0 ? (
          <div className="text-center p-5">
            <div style={{ fontSize: 40, marginBottom: 10 }}>🎉</div>
            <h5 className="text-success font-weight-bold">Zero Attendance Defaulters!</h5>
            <p className="text-muted">All enrolled students currently meet the required attendance quota.</p>
          </div>
        ) : (
          <div className="table-responsive">
            <table className="table-custom">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Roll No</th>
                  <th>Branch</th>
                  <th>Total Classes</th>
                  <th>Attended</th>
                  <th>Attendance %</th>
                  <th>Alert Action</th>
                </tr>
              </thead>
              <tbody>
                {defaulters.map(d => (
                  <tr key={d._id}>
                    <td data-label="Student">
                      <strong>{d.name}</strong>
                      <div style={{ fontSize: 12, color: '#64748b' }}>{d.email}</div>
                    </td>
                    <td data-label="Roll No"><span className="badge-custom badge-primary">{d.rollNumber}</span></td>
                    <td data-label="Branch">{d.branch}</td>
                    <td data-label="Total">{d.totalClasses}</td>
                    <td data-label="Attended">{d.presentClasses}</td>
                    <td data-label="Percentage">
                      <span className="badge-custom badge-danger" style={{ fontSize: 13 }}>
                        {d.percentage}%
                      </span>
                    </td>
                    <td data-label="Alert">
                      <button
                        className="btn btn-sm btn-outline-danger"
                        onClick={() => alert(`Warning notification sent to ${d.email}`)}
                      >
                        📩 Send Warning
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


export default DefaultersList;
