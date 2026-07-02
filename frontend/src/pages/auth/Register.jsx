import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../../services/api';

const Register = () => {
  const [formData, setFormData] = useState({
    name: '', email: '', password: '', rollNumber: '', branch: '', course: '', semester: '',
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true); setError(''); setSuccess('');
    try {
      await api.post('/auth/register', formData);
      setSuccess('✅ Registration successful! Redirecting to login...');
      setTimeout(() => navigate('/login'), 2000);
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card auth-card-wide">
        <div className="auth-logo">📚</div>
        <h1 className="auth-title">Student Registration</h1>
        <p className="auth-subtitle">Create your account to get started</p>

        {error && <div className="alert alert-danger">{error}</div>}
        {success && <div className="alert alert-success">{success}</div>}

        <form onSubmit={handleSubmit}>
          <div className="row g-3">
            <div className="col-md-6">
              <label className="form-label">Full Name</label>
              <input type="text" name="name" className="form-control" placeholder="John Doe" value={formData.name} onChange={handleChange} required />
            </div>
            <div className="col-md-6">
              <label className="form-label">Email</label>
              <input type="email" name="email" className="form-control" placeholder="you@example.com" value={formData.email} onChange={handleChange} required />
            </div>
            <div className="col-md-6">
              <label className="form-label">Roll Number</label>
              <input type="text" name="rollNumber" className="form-control" placeholder="e.g. CS2021001" value={formData.rollNumber} onChange={handleChange} required />
            </div>
            <div className="col-md-6">
              <label className="form-label">Branch</label>
              <select name="branch" className="form-select" value={formData.branch} onChange={handleChange} required>
                <option value="">Select Branch</option>
                <option value="Computer Science">Computer Science</option>
                <option value="Information Technology">Information Technology</option>
                <option value="Electronics">Electronics</option>
                <option value="Mechanical">Mechanical</option>
                <option value="Civil">Civil</option>
                <option value="Electrical">Electrical</option>
              </select>
            </div>
            <div className="col-md-6">
              <label className="form-label">Course</label>
              <select name="course" className="form-select" value={formData.course} onChange={handleChange} required>
                <option value="">Select Course</option>
                <option value="B.Tech">B.Tech</option>
                <option value="M.Tech">M.Tech</option>
                <option value="BCA">BCA</option>
                <option value="MCA">MCA</option>
                <option value="B.Sc">B.Sc</option>
              </select>
            </div>
            <div className="col-md-6">
              <label className="form-label">Semester</label>
              <select name="semester" className="form-select" value={formData.semester} onChange={handleChange} required>
                <option value="">Select Semester</option>
                {[1,2,3,4,5,6,7,8].map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="col-12">
              <label className="form-label">Password</label>
              <input type="password" name="password" className="form-control" placeholder="Create a strong password" value={formData.password} onChange={handleChange} required />
            </div>
          </div>

          <button type="submit" className="btn btn-primary-custom w-100 mt-4" disabled={loading}>
            {loading ? '⏳ Registering...' : '🚀 Create Account'}
          </button>
        </form>

        <p className="text-center mt-3" style={{ fontSize: 14, color: '#64748b' }}>
          Already have an account? <Link to="/login" className="auth-link">Sign in</Link>
        </p>
      </div>
    </div>
  );
};

export default Register;
