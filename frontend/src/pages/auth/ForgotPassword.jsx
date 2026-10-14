import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FiBookOpen, FiArrowLeft, FiArrowRight, FiMail, FiLock, FiCheck, FiEye, FiEyeOff } from 'react-icons/fi';
import api from '../../services/api';
import './Login.css';
import './ForgotPassword.css';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [step, setStep] = useState(0);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [resetUrl, setResetUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const development = import.meta.env.DEV;
  const changeEmail = () => { setStep(0); setPassword(''); setConfirm(''); setShow(false); setError(''); };
  const submit = async event => {
    event.preventDefault();
    if (loading) return;
    setError(''); setMessage('');
    if (step === 1 && password !== confirm) { setError('Passwords do not match. Please check both fields.'); return; }
    setLoading(true);
    try {
      const normalizedEmail = email.trim().toLowerCase();
      if (development && step === 0) {
        await api.post('/auth/dev-check-email', { email: normalizedEmail });
        setEmail(normalizedEmail); setStep(1);
      } else if (development) {
        await api.post('/auth/dev-reset-password', { email: normalizedEmail, newPassword: password });
        setPassword(''); setConfirm(''); setShow(false); setStep(2);
      } else {
        const response = await api.post('/auth/forgot-password', { email: normalizedEmail });
        setMessage(response.data.message); setResetUrl(response.data.resetUrl || '');
      }
    } catch (err) { setError(err.response?.data?.message || 'Unable to reset your password. Please try again.'); }
    finally { setLoading(false); }
  };
  return <main className="login-layout recovery-layout">
    <aside className="login-story">
      <Link to="/" className="login-brand"><FiBookOpen /> Attendly</Link>
      <div className="login-story-content"><span className="login-kicker">GET BACK TO YOUR WORKSPACE</span><h1>A fresh start.<br /><em>One new password.</em></h1><p>Continue tracking your attendance and staying connected to your classroom.</p><div className="recovery-story-card"><FiLock /><strong>Your account, ready for you.</strong><p>Use the email address registered with your Attendly account.</p></div></div>
      <div className="login-story-footer"><FiBookOpen /> Every student. Every day.</div>
    </aside>
    <section className="login-form-side"><Link to="/login" className="login-back"><FiArrowLeft /> Back to sign in</Link>
      <div className="login-form-wrap"><span className="login-form-icon">{step === 2 ? <FiCheck /> : step === 1 ? <FiLock /> : <FiMail />}</span><span className="login-kicker">ACCOUNT RECOVERY</span>
        <h2>{step === 2 ? 'You’re all set.' : step === 1 ? 'Choose a new password.' : 'Forgot password?'}</h2>
        <p className="login-description">{step === 2 ? 'Your password has been updated. Sign in with your new password to continue.' : step === 1 ? 'Your registered email matched. Enter and confirm your new password below.' : 'Enter your registered email address to get started.'}</p>
        {development && <ol className="recovery-steps" aria-label="Password reset progress">{['Check email', 'New password', 'Done'].map((label, index) => <li key={label} className={index <= step ? 'is-active' : ''} aria-current={index === step ? 'step' : undefined}><span>{index < step ? <FiCheck /> : index + 1}</span>{label}</li>)}</ol>}
        {error && <div className="alert alert-danger" role="alert">{error}</div>}
        {message && <div className="alert alert-success" role="status">{message}</div>}
        {step === 2 ? <Link to="/login" className="login-submit recovery-login">Continue to sign in <FiArrowRight /></Link> : <form onSubmit={submit}><fieldset disabled={loading}>
          <div className="login-field"><div className="login-label-row"><label htmlFor="recovery-email">Email address</label>{step === 1 && <button type="button" className="recovery-change" onClick={changeEmail}>Change email</button>}</div><input id="recovery-email" name="email" type="email" autoComplete="email" placeholder="you@example.com" required readOnly={step === 1} value={email} onChange={event => { setEmail(event.target.value); setError(''); setMessage(''); setResetUrl(''); }} /></div>
          {step === 1 && <><div className="login-field"><label htmlFor="recovery-password">New password</label><div className="login-password"><input id="recovery-password" name="newPassword" autoComplete="new-password" type={show ? 'text' : 'password'} placeholder="Create a new password" minLength={6} maxLength={128} required value={password} onChange={event => setPassword(event.target.value)} /><button type="button" aria-label={show ? 'Hide passwords' : 'Show passwords'} aria-pressed={show} onClick={() => setShow(value => !value)}>{show ? <FiEyeOff /> : <FiEye />}</button></div><small className="recovery-hint">Use at least 6 characters.</small></div><div className="login-field"><label htmlFor="recovery-confirm">Confirm new password</label><input id="recovery-confirm" name="confirmPassword" autoComplete="new-password" type={show ? 'text' : 'password'} placeholder="Enter your new password again" minLength={6} maxLength={128} required value={confirm} onChange={event => setConfirm(event.target.value)} /></div></>}
          <button type="submit" className="login-submit">{loading ? 'Please wait...' : step === 1 ? 'Reset password' : development ? 'Check email' : 'Get reset link'}<FiArrowRight /></button>
        </fieldset></form>}
        {resetUrl && <Link to={resetUrl} className="login-submit recovery-login">Continue to reset password <FiArrowRight /></Link>}
        {step !== 2 && <p className="login-register">Remember your password? <Link to="/login">Sign in</Link></p>}
        {development && step !== 2 && <p className="recovery-note">Temporary development reset: a matching registered email allows you to change your password here.</p>}
      </div>
    </section>
  </main>;
}
