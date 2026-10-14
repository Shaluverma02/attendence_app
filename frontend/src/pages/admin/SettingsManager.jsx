import { useState, useEffect } from 'react';
import api from '../../services/api';
const SettingsManager = () => {
  const [settings, setSettings] = useState({
    campusGeoFence: { enabled: false, latitude: 28.6139, longitude: 77.2090, radiusMeters: 500 },
    livenessDetection: { enabled: true, requireBlink: true },
    timeWindow: { enabled: false, startTime: '09:00', endTime: '18:00', lateMinutes: 15 },
    minAttendancePercentage: 75,
  });
  const [loadError, setLoadError] = useState('');
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    api.get('/settings')
      .then(res => { if (res.data) setSettings(res.data); })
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
    try {
      await api.put('/settings', settings);
      setMsg('✅ Enterprise settings updated successfully!');
      setTimeout(() => setMsg(''), 3000);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to save settings');
    }
  };

  if (loading) return <div className="p-4 text-center">Loading settings...</div>;

  return (
    <div className="card-custom">
      {loadError && <div className="alert alert-danger m-3" role="alert">{loadError}</div>}
      <div className="card-header-custom">
        <h4 style={{ fontWeight: 700, margin: 0 }}>Campus settings</h4>
      </div>
      <div className="card-body-custom">
        {msg && <div className="alert alert-success">{msg}</div>}

        <form onSubmit={handleSave}>
          {/* Module: Geo-Fencing */}
          <div className="p-3 rounded mb-4" style={{ background: '#f8fafc', border: '1px solid #e2e8f0' }}>
            <div className="d-flex justify-content-between align-items-center mb-3">
              <div>
                <h5 style={{ fontWeight: 700, margin: 0 }}>Campus location</h5>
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
                <small className="text-muted">Times are in IST. After end time, unmarked students are automatically Absent; manual Leave is preserved. Checked every minute while the server runs.</small>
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
            💾 Save Enterprise Security Rules
          </button>
        </form>
      </div>
    </div>
  );
};


export default SettingsManager;
