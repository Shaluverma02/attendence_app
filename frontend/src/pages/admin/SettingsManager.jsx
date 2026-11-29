import { useState, useEffect } from 'react';
import api from '../../services/api';

const SettingsManager = () => {
  const [settings, setSettings] = useState({
    campusGeoFence: { enabled: false, latitude: 28.6139, longitude: 77.2090, radiusMeters: 500 },
    livenessDetection: { enabled: true, requireBlink: true },
    timeWindow: { enabled: false, startTime: '09:00', endTime: '18:00', lateMinutes: 15 },
    minAttendancePercentage: 75,
    biometricDevice: {
      enabled: false,
      deviceType: 'HTTP_PUSH_WEBHOOK',
      secretKey: 'biometric_secret_key_2026',
      allowedDeviceIds: ['DEVICE_001'],
      autoCreateAttendance: true,
    }
  });

  const [deviceIdsString, setDeviceIdsString] = useState('DEVICE_001');
  const [loadError, setLoadError] = useState('');
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');

  // Simulator State
  const [simulateRoll, setSimulateRoll] = useState('');
  const [simulateDeviceId, setSimulateDeviceId] = useState('DEVICE_001');
  const [simulating, setSimulating] = useState(false);
  const [simulateResult, setSimulateResult] = useState(null);

  useEffect(() => {
    api.get('/settings')
      .then(res => {
        if (res.data) {
          const loaded = res.data;
          if (!loaded.biometricDevice) {
            loaded.biometricDevice = {
              enabled: false,
              deviceType: 'HTTP_PUSH_WEBHOOK',
              secretKey: 'biometric_secret_key_2026',
              allowedDeviceIds: ['DEVICE_001'],
              autoCreateAttendance: true,
            };
          }
          setSettings(loaded);
          setDeviceIdsString((loaded.biometricDevice.allowedDeviceIds || ['DEVICE_001']).join(', '));
        }
      })
      .catch(() => setLoadError('Could not load page data. Please refresh and try again.'))
      .finally(() => setLoading(false));
  }, []);

  const handlePickCurrentLocation = () => {
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        pos => {
          setSettings(prev => ({
            ...prev,
            campusGeoFence: {
              ...prev.campusGeoFence,
              latitude: Number(pos.coords.latitude.toFixed(6)),
              longitude: Number(pos.coords.longitude.toFixed(6)),
            }
          }));
          alert(`📍 Campus coordinates set to current location: ${pos.coords.latitude.toFixed(5)}, ${pos.coords.longitude.toFixed(5)}`);
        },
        err => alert('Could not get GPS location: ' + err.message)
      );
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setMsg('');

    const parsedDeviceIds = deviceIdsString
      .split(',')
      .map(id => id.trim())
      .filter(Boolean);

    const payload = {
      ...settings,
      biometricDevice: {
        ...settings.biometricDevice,
        allowedDeviceIds: parsedDeviceIds
      }
    };

    try {
      await api.put('/settings', payload);
      setMsg('✅ Enterprise & Biometric Device settings updated successfully!');
      setTimeout(() => setMsg(''), 4000);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to save settings');
    }
  };

  const handleSimulatePunch = async (e) => {
    e.preventDefault();
    if (!simulateRoll.trim()) return;
    setSimulating(true);
    setSimulateResult(null);

    try {
      const res = await api.post('/biometric/simulate-punch', {
        rollNumber: simulateRoll.trim(),
        deviceId: simulateDeviceId || 'DEVICE_001',
        verifyMode: 'Fingerprint'
      });
      setSimulateResult({ success: true, message: res.data.message, data: res.data });
    } catch (err) {
      setSimulateResult({
        success: false,
        message: err.response?.data?.message || 'Biometric simulation failed. Check roll number.'
      });
    } finally {
      setSimulating(false);
    }
  };

  if (loading) return <div className="p-4 text-center">Loading settings...</div>;

  const currentOrigin = window.location.origin.replace(':5173', ':5000');
  const httpPushEndpoint = `${currentOrigin}/api/biometric/push`;
  const admsEndpoint = `${currentOrigin}/iclock/cdata`;

  return (
    <div className="card-custom">
      {loadError && <div className="alert alert-danger m-3" role="alert">{loadError}</div>}
      <div className="card-header-custom">
        <h4 style={{ fontWeight: 700, margin: 0 }}>Campus & Biometric Device Settings</h4>
      </div>
      <div className="card-body-custom">
        {msg && <div className="alert alert-success">{msg}</div>}

        <form onSubmit={handleSave}>
          {/* Module: Standalone Biometric Machine Integration */}
          <div className="p-3 rounded mb-4" style={{ background: '#f0fdf4', border: '1px solid #bbf7d0' }}>
            <div className="d-flex justify-content-between align-items-center mb-3">
              <div>
                <h5 style={{ fontWeight: 700, margin: 0, color: '#166534' }}>
                  📟 Standalone Biometric Machine (Fingerprint / eSSL / ZKTeco Push)
                </h5>
                <small className="text-muted">
                  Connect a physical wall-mounted biometric fingerprint machine via Wi-Fi or LAN. Machine pushes punch logs automatically.
                </small>
              </div>
              <div className="form-check form-switch">
                <input
                  type="checkbox"
                  className="form-check-input"
                  style={{ transform: 'scale(1.4)', cursor: 'pointer' }}
                  checked={settings.biometricDevice?.enabled}
                  onChange={e => setSettings({
                    ...settings,
                    biometricDevice: { ...settings.biometricDevice, enabled: e.target.checked }
                  })}
                />
              </div>
            </div>

            <div className="row g-3">
              <div className="col-md-4">
                <label className="form-label" style={{ fontSize: 13, fontWeight: 600 }}>Protocol / Device Type</label>
                <select
                  className="form-select"
                  value={settings.biometricDevice?.deviceType || 'HTTP_PUSH_WEBHOOK'}
                  onChange={e => setSettings({
                    ...settings,
                    biometricDevice: { ...settings.biometricDevice, deviceType: e.target.value }
                  })}
                >
                  <option value="HTTP_PUSH_WEBHOOK">HTTP Push / Cloud Webhook (Generic / Realtime)</option>
                  <option value="ZKTECO_ADMS">eSSL / ZKTeco Native ADMS Protocol</option>
                </select>
              </div>

              <div className="col-md-4">
                <label className="form-label" style={{ fontSize: 13, fontWeight: 600 }}>Device Secret Key (API Token)</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. biometric_secret_key_2026"
                  value={settings.biometricDevice?.secretKey || ''}
                  onChange={e => setSettings({
                    ...settings,
                    biometricDevice: { ...settings.biometricDevice, secretKey: e.target.value }
                  })}
                />
                <small className="text-muted">Enter this secret key in your machine’s cloud push settings.</small>
              </div>

              <div className="col-md-4">
                <label className="form-label" style={{ fontSize: 13, fontWeight: 600 }}>Authorized Device Serial Numbers / IDs</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="DEVICE_001, GATE_MACHINE_1"
                  value={deviceIdsString}
                  onChange={e => setDeviceIdsString(e.target.value)}
                />
                <small className="text-muted">Comma-separated list of approved device IDs.</small>
              </div>

              <div className="col-12 mt-2">
                <div className="p-3 bg-white rounded border">
                  <strong style={{ fontSize: 13, color: '#0f172a' }}>🔗 Server Push Endpoints (Enter in Biometric Device Menu):</strong>
                  <div className="mt-2 row g-2">
                    <div className="col-md-6">
                      <small className="text-muted d-block">Generic Webhook / HTTP Push URL:</small>
                      <code className="user-select-all p-1 bg-light rounded border d-block text-break">{httpPushEndpoint}</code>
                    </div>
                    <div className="col-md-6">
                      <small className="text-muted d-block">eSSL / ZKTeco ADMS Server Path:</small>
                      <code className="user-select-all p-1 bg-light rounded border d-block text-break">{admsEndpoint}</code>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Module: Geo-Fencing */}
          <div className="p-3 rounded mb-4" style={{ background: '#f8fafc', border: '1px solid #e2e8f0' }}>
            <div className="d-flex justify-content-between align-items-center mb-3">
              <div>
                <h5 style={{ fontWeight: 700, margin: 0 }}>Campus location (Geo-Fencing)</h5>
                <small className="text-muted">Prevents remote or proxy attendance from outside the college campus</small>
              </div>
              <div className="form-check form-switch">
                <input
                  type="checkbox"
                  className="form-check-input"
                  style={{ transform: 'scale(1.4)', cursor: 'pointer' }}
                  checked={settings.campusGeoFence?.enabled}
                  onChange={e => setSettings({
                    ...settings,
                    campusGeoFence: { ...settings.campusGeoFence, enabled: e.target.checked }
                  })}
                />
              </div>
            </div>

            <div className="row g-3">
              <div className="col-md-4">
                <label className="form-label" style={{ fontSize: 13 }}>Campus Latitude</label>
                <input
                  type="number"
                  step="any"
                  className="form-control"
                  value={settings.campusGeoFence?.latitude}
                  onChange={e => setSettings({
                    ...settings,
                    campusGeoFence: { ...settings.campusGeoFence, latitude: parseFloat(e.target.value) || 0 }
                  })}
                />
              </div>
              <div className="col-md-4">
                <label className="form-label" style={{ fontSize: 13 }}>Campus Longitude</label>
                <input
                  type="number"
                  step="any"
                  className="form-control"
                  value={settings.campusGeoFence?.longitude}
                  onChange={e => setSettings({
                    ...settings,
                    campusGeoFence: { ...settings.campusGeoFence, longitude: parseFloat(e.target.value) || 0 }
                  })}
                />
              </div>
              <div className="col-md-4">
                <label className="form-label" style={{ fontSize: 13 }}>Allowed Radius (Meters)</label>
                <input
                  type="number"
                  className="form-control"
                  value={settings.campusGeoFence?.radiusMeters}
                  onChange={e => setSettings({
                    ...settings,
                    campusGeoFence: { ...settings.campusGeoFence, radiusMeters: parseInt(e.target.value) || 500 }
                  })}
                />
              </div>
              <div className="col-12">
                <button type="button" className="btn btn-outline-secondary btn-sm" onClick={handlePickCurrentLocation}>
                  📍 Use My Current Location as Campus Center
                </button>
              </div>
            </div>
          </div>

          {/* Module: Anti-Spoofing Liveness */}
          <div className="p-3 rounded mb-4" style={{ background: '#f8fafc', border: '1px solid #e2e8f0' }}>
            <div className="d-flex justify-content-between align-items-center">
              <div>
                <h5 style={{ fontWeight: 700, margin: 0 }}>Live face verification</h5>
                <small className="text-muted">Requires live human blink to prevent printed photo or video replay attacks</small>
              </div>
              <div className="form-check form-switch">
                <input
                  type="checkbox"
                  className="form-check-input"
                  style={{ transform: 'scale(1.4)', cursor: 'pointer' }}
                  checked={settings.livenessDetection?.enabled}
                  onChange={e => setSettings({
                    ...settings,
                    livenessDetection: { ...settings.livenessDetection, enabled: e.target.checked }
                  })}
                />
              </div>
            </div>
          </div>

          {/* Module: Time Window & Shift Late Marking */}
          <div className="p-3 rounded mb-4" style={{ background: '#f8fafc', border: '1px solid #e2e8f0' }}>
            <div className="d-flex justify-content-between align-items-center mb-3">
              <div>
                <h5 style={{ fontWeight: 700, margin: 0 }}>Attendance window</h5>
                <small className="text-muted">Times are in IST. After end time, unmarked students are automatically Absent; manual Leave is preserved.</small>
              </div>
              <div className="form-check form-switch">
                <input
                  type="checkbox"
                  className="form-check-input"
                  style={{ transform: 'scale(1.4)', cursor: 'pointer' }}
                  checked={settings.timeWindow?.enabled}
                  onChange={e => setSettings({
                    ...settings,
                    timeWindow: { ...settings.timeWindow, enabled: e.target.checked }
                  })}
                />
              </div>
            </div>

            <div className="row g-3">
              <div className="col-md-4">
                <label className="form-label" style={{ fontSize: 13 }}>Shift Start Time</label>
                <input
                  type="time"
                  className="form-control"
                  value={settings.timeWindow?.startTime}
                  onChange={e => setSettings({
                    ...settings,
                    timeWindow: { ...settings.timeWindow, startTime: e.target.value }
                  })}
                />
              </div>
              <div className="col-md-4">
                <label className="form-label" style={{ fontSize: 13 }}>Shift End Time</label>
                <input
                  type="time"
                  className="form-control"
                  value={settings.timeWindow?.endTime}
                  onChange={e => setSettings({
                    ...settings,
                    timeWindow: { ...settings.timeWindow, endTime: e.target.value }
                  })}
                />
              </div>
              <div className="col-md-4">
                <label className="form-label" style={{ fontSize: 13 }}>Late Grace Period (Minutes)</label>
                <input
                  type="number"
                  className="form-control"
                  value={settings.timeWindow?.lateMinutes}
                  onChange={e => setSettings({
                    ...settings,
                    timeWindow: { ...settings.timeWindow, lateMinutes: parseInt(e.target.value) || 15 }
                  })}
                />
              </div>
            </div>
          </div>

          {/* Module: Minimum Attendance Percentage */}
          <div className="p-3 rounded mb-4" style={{ background: '#f8fafc', border: '1px solid #e2e8f0' }}>
            <h5 style={{ fontWeight: 700, margin: 0 }}>Attendance target (%)</h5>
            <small className="text-muted">Students with overall attendance below this will be flagged as defaulters</small>
            <div className="mt-2" style={{ maxWidth: 200 }}>
              <input
                type="number"
                min="1"
                max="100"
                className="form-control"
                value={settings.minAttendancePercentage}
                onChange={e => setSettings({ ...settings, minAttendancePercentage: parseInt(e.target.value) || 75 })}
              />
            </div>
          </div>

          <button type="submit" className="btn btn-primary-custom px-4 py-2">
            💾 Save Enterprise & Biometric Rules
          </button>
        </form>

        {/* Live Device Simulator Testing Panel */}
        <div className="mt-5 p-4 rounded" style={{ background: '#f8fafc', border: '1px solid #cbd5e1' }}>
          <div className="d-flex align-items-center justify-content-between mb-2">
            <div>
              <h5 style={{ fontWeight: 700, margin: 0 }}>🧪 Biometric Machine Punch Simulator (Test without Device)</h5>
              <small className="text-muted">
                Test how the system marks attendance when a student puts their finger on the physical machine.
              </small>
            </div>
            <span className="badge bg-secondary">Test Tool</span>
          </div>

          <form onSubmit={handleSimulatePunch} className="row g-3 align-items-end mt-1">
            <div className="col-md-5">
              <label className="form-label" style={{ fontSize: 13, fontWeight: 600 }}>Student Roll Number</label>
              <input
                type="text"
                className="form-control"
                placeholder="e.g. CS2026002 or CS2026001"
                value={simulateRoll}
                onChange={e => setSimulateRoll(e.target.value)}
                required
              />
            </div>
            <div className="col-md-4">
              <label className="form-label" style={{ fontSize: 13, fontWeight: 600 }}>Machine ID</label>
              <input
                type="text"
                className="form-control"
                value={simulateDeviceId}
                onChange={e => setSimulateDeviceId(e.target.value)}
              />
            </div>
            <div className="col-md-3">
              <button
                type="submit"
                className="btn btn-success w-100"
                disabled={simulating || !simulateRoll.trim()}
              >
                {simulating ? 'Processing Punch…' : '👆 Simulate Fingerprint Punch'}
              </button>
            </div>
          </form>

          {simulateResult && (
            <div className={`alert ${simulateResult.success ? 'alert-success' : 'alert-danger'} mt-3 mb-0`} role="alert">
              <strong>{simulateResult.success ? '✅ Punch Verified:' : '❌ Punch Failed:'}</strong> {simulateResult.message}
              {simulateResult.data?.student && (
                <div className="mt-1 small">
                  Student: <strong>{simulateResult.data.student.name}</strong> ({simulateResult.data.student.rollNumber}) · Status: <strong>{simulateResult.data.status}</strong>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SettingsManager;
