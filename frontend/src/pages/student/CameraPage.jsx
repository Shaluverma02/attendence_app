import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiArrowLeft, FiCamera, FiCheckCircle, FiMapPin, FiSun, FiUser, FiClock } from 'react-icons/fi';
import FaceScanner from '../../components/FaceScanner';
import api from '../../services/api';

export default function CameraPage({ studentProfile, onProfileUpdated, mode }) {
  const registration = mode === 'register';
  const [message, setMessage] = useState(null);
  const [location, setLocation] = useState(null);
  const [locationText, setLocationText] = useState('Location not checked yet.');
  const [settings, setSettings] = useState(null);
  const [settingsError, setSettingsError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    if (!registration) api.get('/settings', { signal: controller.signal }).then(res => setSettings(res.data)).catch(() => { if (!controller.signal.aborted) setSettingsError('Could not load attendance rules. Server rules still apply at check-in.'); });
    return () => controller.abort();
  }, [registration]);
  const getLocation = () => new Promise((resolve, reject) => {
    if (!navigator.geolocation) { setLocationText('This browser does not support location.'); reject(new Error('This browser does not support location.')); return; }
    setLocationText('Checking your location…');
    navigator.geolocation.getCurrentPosition(pos => {
      const coordinates = { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
      setLocation(coordinates);
      setLocationText(`Location ready · Accuracy ±${Math.round(pos.coords.accuracy)}m`);
      resolve(coordinates);
    }, () => { const text = 'Location unavailable. Allow browser location access if campus location is required.'; setLocation(null); setLocationText(text); reject(new Error(text)); }, { enableHighAccuracy: true, timeout: 10000 });
  });
  const scanned = async (descriptor, meta = {}) => {
    if (busy) return;
    setBusy(true); setMessage({ type: 'info', text: registration ? 'Saving your face profile…' : 'Verifying your face and attendance…' });
    try {
      const currentLocation = !registration && settings?.campusGeoFence?.enabled ? await getLocation() : location;
      const result = await api.post(registration ? '/face/register' : '/face/verify', registration
        ? { rollNumber: studentProfile.rollNumber, faceDescriptor: descriptor }
        : { rollNumber: studentProfile.rollNumber, liveDescriptor: descriptor, location: currentLocation, livenessVerified: Boolean(meta.livenessVerified) });
      setMessage({ type: 'success', text: result.data.message });
      if (registration) await onProfileUpdated?.();
    } catch (err) { setMessage({ type: 'danger', text: err.response?.data?.message || (err.code === 'ECONNABORTED' ? 'The server did not respond in time. Check that the backend and database are running, then retry.' : err.message) || 'Could not complete verification. Please try again.' }); }
    finally { setBusy(false); }
  };
  const registered = studentProfile?.faceDescriptor?.length > 0;
  return <div className="student-page"><Link className="create-back" to="/student"><FiArrowLeft /> Back to overview</Link><header className="overview-heading"><div><span className="overview-eyebrow">{registration ? 'YOUR FACE PROFILE' : 'YOUR DAILY CHECK-IN'}</span><h1>{registration ? 'Face registration' : 'Mark attendance'}<span className="greeting-dot">.</span></h1><p>{registration ? 'A quick setup for smoother check-ins.' : 'Look at the camera. Blink naturally. You’re ready.'}</p></div><span className="create-heading-icon"><FiCamera /></span></header>
  <div className="student-camera-layout"><section className="overview-panel"><div className="panel-heading"><div><h3>{registration ? 'Register or update your face' : 'Verify your face'}</h3><p>{studentProfile?.rollNumber || 'Profile loading'} · {studentProfile?.branch || 'Your branch'}</p></div><span className="overview-tag">{registered ? 'Face registered' : 'Setup needed'}</span></div><div className="student-camera-body">
  {message && <div role={message.type === 'danger' ? 'alert' : 'status'} className={`alert alert-${message.type}`}>{message.text}</div>}
  {!studentProfile ? <div className="overview-empty">Your profile is loading. If it does not appear, contact your administrator.</div> : !registration && !registered ? <div className="student-camera-empty"><FiCamera /><h3>Register your face first</h3><p>Set up your face profile before marking attendance.</p><Link to="/student/register-face" className="btn-primary-custom">Go to face registration</Link></div> : busy ? <div className="overview-loading" role="status">Processing your check-in…</div> : <FaceScanner onFaceScanned={scanned} buttonText={registration ? 'Start camera & register face' : 'Start camera & mark attendance'} scanningText={registration ? 'Looking for your face…' : 'Checking your blink and matching your face…'} checkLiveness={!registration && settings?.livenessDetection?.enabled !== false && settings?.livenessDetection?.requireBlink !== false} />}
  {message?.type === 'success' && <Link className="overview-text-link mt-3" to={registration ? '/student/mark-attendance' : '/student/my-attendance'}>{registration ? 'Continue to mark attendance' : 'View attendance history'} →</Link>}
  </div></section><aside className="student-camera-aside"><section className="overview-panel"><div className="panel-heading"><h3>For a smooth check-in</h3></div><ol className="camera-tips"><li><FiSun /><div><strong>Find good lighting</strong><span>Keep your face clearly visible. Avoid a bright light behind you.</span></div></li><li><FiUser /><div><strong>Look straight ahead</strong><span>Keep your face inside the camera frame.</span></div></li><li><FiCheckCircle /><div><strong>{registration ? 'Hold still briefly' : 'Blink naturally'}</strong><span>{registration ? 'Let the camera capture a clear face profile.' : 'Follow the prompt to complete the live face check.'}</span></div></li></ol></section>
  {!registration && <section className="overview-panel"><div className="panel-heading"><h3><FiMapPin /> Campus location</h3></div><div className="camera-rule"><p>{locationText}</p><button className="btn btn-sm btn-outline-primary" onClick={() => { getLocation().catch(() => {}); }}>Check / retry location</button><small>{settings?.campusGeoFence?.enabled ? 'Campus location is required for attendance.' : 'Location is checked if your campus requires it.'}</small><h4><FiClock /> Attendance window</h4><p>{settings?.timeWindow?.enabled ? `${settings.timeWindow.startTime} – ${settings.timeWindow.endTime} IST` : 'Follow your campus attendance rules.'}</p>{settingsError && <small role="alert">{settingsError}</small>}</div></section>}
  </aside></div></div>;
}
