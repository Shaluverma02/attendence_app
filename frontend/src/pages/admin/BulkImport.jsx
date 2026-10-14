import { useState } from 'react';
import { parseStudentCSV } from './parseStudentCSV';
import api from '../../services/api';
const BulkImport = () => {
  const [csvData, setCsvData] = useState([]);
  const [fileName, setFileName] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const sampleTemplate =
`name,email,rollNumber,branch,course,semester,password
Rahul Verma,rahul@example.com,CS2026002,Computer Science,B.Tech,6,rahul@123
Priya Singh,priya@example.com,IT2026003,Information Technology,B.Tech,4,priya@123
Amit Kumar,amit@example.com,EC2026004,Electronics,B.Tech,6,amit@123`;

  const handleDownloadSample = () => {
    const csvContent = 'data:text/csv;charset=utf-8,' + encodeURIComponent(sampleTemplate);
    const link = document.createElement('a');
    link.setAttribute('href', csvContent);
    link.setAttribute('download', 'student_bulk_import_sample.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setCsvData([]);
    setFileName(file.name);
    setError('');
    setResult(null);

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        setCsvData(parseStudentCSV(event.target.result));
      } catch (err) {
        setCsvData([]); setError(err.message || 'Could not read this CSV file.');
      }
    };
    reader.readAsText(file);
  };

  const handleUploadSubmit = async () => {
    if (csvData.length === 0) return alert('Please select a valid CSV file first.');
    setLoading(true);
    setError('');
    try {
      const res = await api.post('/students/bulk-import', { students: csvData });
      setResult(res.data);
      setCsvData([]);
    } catch (err) {
      setError(err.response?.data?.message || 'Bulk upload failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card-custom">
      
      <div className="card-header-custom d-flex justify-content-between align-items-center">
        <div>
          <h4 style={{ fontWeight: 700, margin: 0 }}>Import your student list</h4>
          <p style={{ color: '#64748b', fontSize: 13, margin: 0 }}>Enroll batches of students in 1-click via CSV</p>
        </div>
        <button className="btn btn-outline-primary btn-sm" onClick={handleDownloadSample}>
          📥 Download Sample Template (.csv)
        </button>
      </div>

      <div className="card-body-custom">
        {result && (
          <div className="alert alert-success">
            <strong>✅ {result.message}</strong>
            {result.errors?.length > 0 && (
              <div className="mt-2" style={{ fontSize: 12 }}>
                <strong>Skipped Details:</strong>
                <ul>
                  {result.errors.slice(0, 5).map((e, idx) => <li key={idx}>{e}</li>)}
                </ul>
              </div>
            )}
          </div>
        )}

        {error && <div className="alert alert-danger">{error}</div>}

        <div className="p-4 rounded text-center mb-4" style={{ border: '2px dashed #cbd5e1', background: '#f8fafc' }}>
          <div style={{ fontSize: 40, marginBottom: 10 }}>📄</div>
          <h5>Select a CSV file</h5>
          <p className="text-muted" style={{ fontSize: 13 }}>
            File must include headers: <code>name, email, rollNumber, branch, course, semester</code>
          </p>
          <input
            type="file"
            accept=".csv"
            onChange={handleFileUpload}
            className="form-control mx-auto"
            style={{ maxWidth: 360 }}
          />
          {fileName && <div className="mt-2 text-primary font-weight-bold">Selected: {fileName} ({csvData.length} records ready)</div>}
        </div>

        {csvData.length > 0 && (
          <div>
            <h5 style={{ fontWeight: 700 }}>Preview: First {Math.min(5, csvData.length)} Records</h5>
            <div className="table-responsive mb-3">
              <table className="table table-bordered table-sm" style={{ fontSize: 13 }}>
                <thead>
                  <tr className="table-light">
                    <th>Name</th>
                    <th>Email</th>
                    <th>Roll Number</th>
                    <th>Branch</th>
                    <th>Course</th>
                    <th>Semester</th>
                  </tr>
                </thead>
                <tbody>
                  {csvData.slice(0, 5).map((r, i) => (
                    <tr key={i}>
                      <td>{r.name}</td>
                      <td>{r.email}</td>
                      <td>{r.rollNumber}</td>
                      <td>{r.branch}</td>
                      <td>{r.course}</td>
                      <td>{r.semester}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <button
              className="btn btn-primary-custom px-4 py-2"
              onClick={handleUploadSubmit}
              disabled={loading}
            >
              {loading ? '⏳ Importing...' : `🚀 Import ${csvData.length} Students Now`}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};


export default BulkImport;
