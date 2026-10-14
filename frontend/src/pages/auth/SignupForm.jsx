import { useContext, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FiBookOpen, FiArrowLeft, FiArrowRight, FiEye, FiEyeOff, FiCheckCircle, FiCalendar, FiPieChart, FiShield } from 'react-icons/fi';
import { AuthContext } from '../../context/AuthContext';
import './Login.css';

export default function SignupForm() {
  const [form, setForm] = useState({ name: '', email: '', rollNumber: '', branch: '', course: '', semester: '', password: '' });
  const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { register } = useContext(AuthContext);
  const navigate = useNavigate();
  const change = event => setForm(current => ({ ...current, [event.target.name]: event.target.value }));
  const submit = async event => {
    event.preventDefault();
    if (loading) return;
    if (form.password !== confirm) { setError('Passwords do not match. Please check and try again.'); return; }
    if (!form.name.trim() || !form.rollNumber.trim()) { setError('Enter your name and roll number.'); return; }
    setLoading(true); setError('');
    try {
      await register({ ...form, name: form.name.trim(), email: form.email.trim(), rollNumber: form.rollNumber.trim() });
      navigate('/student', { replace: true });
    } catch (err) { setError(err.response?.data?.message || 'Unable to create your account. Please try again.'); }
    finally { setLoading(false); }
  };
  const input = (name, label, placeholder, type = 'text', autocomplete = 'off') => <div className="login-field"><label htmlFor={`signup-${name}`}>{label}</label><input id={`signup-${name}`} name={name} type={type} autoComplete={autocomplete} placeholder={placeholder} value={form[name]} onChange={change} required /></div>;
  const select = (name, label, options) => <div className="login-field"><label htmlFor={`signup-${name}`}>{label}</label><select id={`signup-${name}`} name={name} value={form[name]} onChange={change} required><option value="">Select {label.toLowerCase()}</option>{options.map(value => <option key={value} value={value}>{value}</option>)}</select></div>;
  return <main className="login-layout signup-layout"><aside className="login-story"><Link to="/" className="login-brand"><FiBookOpen /> Attendly</Link><div className="login-story-content"><span className="login-kicker">YOUR NEXT CHAPTER STARTS HERE</span><h1>Show up.<br />Stay on track.<br /><em>Make it count.</em></h1><p>Your attendance, progress and student profile, together in one simple workspace.</p><div className="signup-benefits">{[{ icon: FiCalendar, title: 'Your attendance, day by day', text: 'See your present, absent and leave records.' }, { icon: FiPieChart, title: 'Know where you stand', text: 'Keep track of your attendance percentage.' }, { icon: FiCheckCircle, title: 'A profile that’s yours', text: 'Register your face from your dashboard.' }].map(({ icon: Icon, title, text }) => <div key={title}><span><Icon /></span><div><strong>{title}</strong><small>{text}</small></div></div>)}</div></div><div className="login-story-footer"><FiShield /> Built for your everyday campus life</div></aside>
    <section className="login-form-side"><Link to="/" className="login-back"><FiArrowLeft /> Back to home</Link><div className="login-form-wrap"><nav className="auth-switch" aria-label="Account access"><Link to="/login">Sign in</Link><Link to="/register" aria-current="page">Create account</Link></nav><span className="login-kicker">STUDENT REGISTRATION</span><h2>Create your account.</h2><p className="login-description">A few details and you’re ready to get started.</p>{error && <div className="alert alert-danger" role="alert">{error}</div>}
    <form onSubmit={submit}><fieldset disabled={loading}><div className="signup-section-label">01 / Personal details</div><div className="signup-fields">{input('name','Full name','Your full name','text','name')}{input('email','Email address','you@example.com','email','email')}</div><div className="signup-section-label">02 / Academic details</div><div className="signup-fields">{input('rollNumber','Roll number','e.g. CS2026001')}{select('branch','Branch',['Computer Science','Information Technology','Electronics','Mechanical','Civil','Electrical'])}{select('course','Course',['B.Tech','M.Tech','BCA','MCA','B.Sc'])}{select('semester','Semester',[1,2,3,4,5,6,7,8])}</div><div className="signup-section-label">03 / Account security</div><div className="signup-fields"><div className="login-field"><label htmlFor="signup-password">Password</label><div className="login-password"><input id="signup-password" name="password" type={show ? 'text' : 'password'} autoComplete="new-password" placeholder="Create a password" value={form.password} onChange={change} required /><button type="button" onClick={() => setShow(value => !value)} aria-label={show ? 'Hide passwords' : 'Show passwords'} aria-pressed={show}>{show ? <FiEyeOff /> : <FiEye />}</button></div></div><div className="login-field"><label htmlFor="signup-confirm">Confirm password</label><input id="signup-confirm" type={show ? 'text' : 'password'} autoComplete="new-password" placeholder="Repeat your password" value={confirm} onChange={event => setConfirm(event.target.value)} required /></div></div><button type="submit" className="login-submit">{loading ? 'Creating your account…' : 'Create account'}<FiArrowRight /></button></fieldset></form><p className="login-register">Already registered? <Link to="/login">Sign in <FiArrowRight /></Link></p><div className="login-form-footer"><FiShield /> All fields are required. Your account is created as a student.</div></div></section></main>;
}
