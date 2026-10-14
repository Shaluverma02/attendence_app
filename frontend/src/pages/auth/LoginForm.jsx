import { useState, useContext } from 'react';
import { AuthContext } from '../../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import { FiBookOpen, FiArrowRight, FiArrowLeft, FiEye, FiEyeOff, FiCheck, FiCalendar, FiUsers, FiShield } from 'react-icons/fi';
import './Login.css';
export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useContext(AuthContext);
  const navigate = useNavigate();
  const submit = async event => {
    event.preventDefault(); if (loading) return;
    setLoading(true); setError('');
    try { await login(email.trim(), password); navigate('/', { replace: true }); }
    catch (err) { setError(err.response?.data?.message || 'Unable to sign in. Check your credentials and try again.'); }
    finally { setLoading(false); }
  };
  return <main className="login-layout"><aside className="login-story">
    <Link to="/" className="login-brand"><FiBookOpen /> Attendly</Link>
    <div className="login-story-content"><span className="login-kicker">EVERY STUDENT. EVERY DAY.</span><h1>A better day<br />starts with<br /><em>being present.</em></h1><p>One place for your students, attendance and everything in between.</p>
    <div className="login-preview"><div className="preview-heading"><FiCalendar /> Attendance, simplified</div><div className="preview-grid">{['M','T','W','T','F','S','S'].map((day, i) => <div key={i}><small>{day}</small><span className={i === 6 ? 'preview-holiday' : 'preview-present'}>{i === 6 ? 'H' : <FiCheck />}</span></div>)}</div><div className="preview-footer"><FiShield /> Clear records. Easier management.</div></div></div>
    <div className="login-story-footer"><FiUsers /> Built for students and administrators</div></aside>
    <section className="login-form-side"><Link to="/" className="login-back"><FiArrowLeft /> Back to home</Link><div className="login-form-wrap"><nav className="auth-switch" aria-label="Account access"><Link to="/login" aria-current="page">Sign in</Link><Link to="/register">Create account</Link></nav><span className="login-form-icon"><FiBookOpen /></span><span className="login-kicker">WELCOME TO YOUR WORKSPACE</span><h2>Welcome back.</h2><p className="login-description">Sign in to continue to your attendance dashboard.</p>
    {error && <div className="alert alert-danger" role="alert">{error}</div>}
    <form onSubmit={submit}><fieldset disabled={loading}><div className="login-field"><label htmlFor="login-identifier">Email address or roll number</label><input id="login-identifier" name="username" autoComplete="username" placeholder="you@example.com or CS2026010" value={email} onChange={event => setEmail(event.target.value)} required /></div>
    <div className="login-field"><div className="login-label-row"><label htmlFor="login-password">Password</label><Link to="/forgot-password">Forgot password?</Link></div><div className="login-password"><input id="login-password" name="password" autoComplete="current-password" type={show ? 'text' : 'password'} placeholder="Enter your password" value={password} onChange={event => setPassword(event.target.value)} required /><button type="button" aria-label={show ? 'Hide password' : 'Show password'} aria-pressed={show} onClick={() => setShow(value => !value)}>{show ? <FiEyeOff /> : <FiEye />}</button></div></div>
    <button className="login-submit" type="submit">{loading ? 'Signing in…' : 'Sign in'}<FiArrowRight /></button></fieldset></form>
    <p className="login-register">New here? <Link to="/register">Create your account <FiArrowRight /></Link></p>
    <details className="login-help"><summary>Need help with your login?</summary><p>Bulk enrolled students can sign in with their roll number. Default password: <code>RollNumber@123</code>, unless changed.</p><p>Demo admin: <code>admin@example.com</code> / <code>password123</code></p></details>
    <div className="login-form-footer"><FiShield /> Your attendance workspace, securely connected.</div></div></section></main>;
}
