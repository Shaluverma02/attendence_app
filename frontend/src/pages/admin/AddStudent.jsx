import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FiArrowLeft, FiArrowRight, FiUserPlus, FiUser, FiBookOpen, FiLock, FiEye, FiEyeOff, FiCheckCircle, FiUpload } from 'react-icons/fi';
import api from '../../services/api';
import './AddStudent.css';
const empty = { name: '', email: '', password: '', rollNumber: '', branch: '', course: '', semester: '' };
export default function AddStudent() {
  const [form, setForm] = useState(empty);
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const change = event => setForm(current => ({ ...current, [event.target.name]: event.target.value }));
  const submit = async event => {
    event.preventDefault(); if (loading) return;
    setLoading(true); setMessage(''); setError('');
    try { await api.post('/students', { ...form, name: form.name.trim(), email: form.email.trim(), rollNumber: form.rollNumber.trim() }); setMessage(`${form.name.trim()} has been added successfully.`); setForm(empty); setShow(false); }
    catch (err) { setError(err.response?.data?.message || 'Could not create student. Please try again.'); }
    finally { setLoading(false); }
  };
  const input = (name, label, placeholder, type = 'text') => <div><label htmlFor={`student-${name}`}>{label} <span>*</span></label><input id={`student-${name}`} name={name} type={type} autoComplete="off" className="form-control" placeholder={placeholder} value={form[name]} onChange={change} required pattern={type === 'text' ? '.*\\S.*' : undefined} /></div>;
  const select = (name, label, options) => <div><label htmlFor={`student-${name}`}>{label} <span>*</span></label><select id={`student-${name}`} name={name} className="form-select" value={form[name]} onChange={change} required><option value="">Select {label.toLowerCase()}</option>{options.map(value => <option key={value} value={value}>{value}</option>)}</select></div>;
  return <div className="student-create"><Link className="create-back" to="/admin/students"><FiArrowLeft /> Back to students</Link><header className="create-heading"><div><span>STUDENT ENROLLMENT</span><h1>Add a new student</h1><p>Set up their profile and give them access to their attendance.</p></div><span className="create-heading-icon"><FiUserPlus /></span></header>
    <div className="create-layout"><form className="create-form" onSubmit={submit}>
    {message && <div className="alert alert-success m-4" role="status"><FiCheckCircle /> {message} <Link to="/admin/students">View students</Link></div>}{error && <div className="alert alert-danger m-4" role="alert">{error}</div>}
    <fieldset disabled={loading}><section className="create-section"><div className="create-section-title"><span><FiUser /></span><div><h2>Personal details</h2><p>The basics for their student profile.</p></div><small>01</small></div><div className="create-fields">{input('name','Full name','Enter student’s full name')}{input('email','Email address','student@example.com','email')}</div></section>
    <section className="create-section"><div className="create-section-title"><span><FiBookOpen /></span><div><h2>Academic details</h2><p>Connect the student to the right course and branch.</p></div><small>02</small></div><div className="create-fields">{input('rollNumber','Roll number','e.g. CS2026001')}{select('branch','Branch',['Computer Science','Information Technology','Electronics','Mechanical','Civil','Electrical'])}{select('course','Course',['B.Tech','M.Tech','BCA','MCA','B.Sc'])}{select('semester','Semester',[1,2,3,4,5,6,7,8])}</div><p className="create-hint">Roll number must be unique. Students can use it to sign in.</p></section>
    <section className="create-section"><div className="create-section-title"><span><FiLock /></span><div><h2>Account access</h2><p>Create the password they will use to sign in.</p></div><small>03</small></div><div className="create-fields"><div className="create-wide"><label htmlFor="student-password">Password <span>*</span></label><div className="create-password"><input id="student-password" name="password" type={show ? 'text' : 'password'} autoComplete="new-password" className="form-control" placeholder="Create a student password" value={form.password} onChange={change} required /><button type="button" aria-label={show ? 'Hide password' : 'Show password'} aria-pressed={show} onClick={() => setShow(value => !value)}>{show ? <FiEyeOff /> : <FiEye />}</button></div><small>Share the login details with the student after enrollment.</small></div></div></section>
    <footer className="create-actions"><span>All fields marked * are required.</span><div><Link to="/admin/students" className="btn btn-outline-secondary">Cancel</Link><button type="submit" className="btn-primary-custom">{loading ? 'Creating student…' : 'Create student'}<FiArrowRight /></button></div></footer></fieldset></form>
    <aside className="create-aside"><div className="enrollment-note"><span className="overview-icon indigo"><FiCheckCircle /></span><h3>Ready for their first day.</h3><p>Once enrolled, the student appears in your student list and attendance sheet.</p><ul><li>Sign in with email or roll number</li><li>View attendance and percentages</li><li>View subject attendance marked by faculty</li></ul></div><div className="create-import"><FiUpload /><h3>Adding a whole class?</h3><p>Import multiple students at once with a CSV file.</p><Link to="/admin/bulk-import">Go to bulk import <FiArrowRight /></Link></div></aside></div></div>;
}
