const mongoose = require('mongoose');

const settingsSchema = new mongoose.Schema({
  key: {
    type: String,
    required: true,
    unique: true,
    default: 'global_settings',
  },
  campusGeoFence: {
    enabled: { type: Boolean, default: false },
    latitude: { type: Number, default: 28.6139 }, // Default coordinates (e.g., Delhi / College)
    longitude: { type: Number, default: 77.2090 },
    radiusMeters: { type: Number, default: 500 }, // Allowed radius in meters
  },
  livenessDetection: {
    enabled: { type: Boolean, default: true },
    requireBlink: { type: Boolean, default: true },
  },
  timeWindow: {
    enabled: { type: Boolean, default: false },
    startTime: { type: String, default: '09:00' },
    endTime: { type: String, default: '18:00' },
    lateMinutes: { type: Number, default: 15 },
  },
  minAttendancePercentage: {
    type: Number,
    default: 75,
  },
  biometricDevice: {
    enabled: { type: Boolean, default: false },
    deviceType: { type: String, default: 'HTTP_PUSH_WEBHOOK' }, // 'HTTP_PUSH_WEBHOOK', 'ZKTECO_ADMS', 'eSSL'
    secretKey: { type: String, default: 'biometric_secret_key_2026' },
    allowedDeviceIds: { type: [String], default: ['DEVICE_001'] },
    autoCreateAttendance: { type: Boolean, default: true },
  },
  autoAbsentLastCompletedDate: { type: Date, default: null },
}, {
  timestamps: true,
});

module.exports = mongoose.model('Settings', settingsSchema);
