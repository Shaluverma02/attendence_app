const mongoose = require('mongoose');

const attendanceSchema = new mongoose.Schema({
  studentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Student',
    required: true,
  },
  subjectId: {
    type: String,
    default: 'General',
  },
  sessionId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'ClassSession',
  },
  date: {
    type: Date,
    required: true,
    default: Date.now,
  },
  status: {
    type: String,
    enum: ['Present', 'Absent', 'Late', 'Leave'],
    default: 'Present',
  },
  verifiedByAI: {
    type: Boolean,
    default: false,
  },
  livenessVerified: {
    type: Boolean,
    default: false,
  },
  markedBy: {
    type: String,
    enum: ['AI_FACE', 'ADMIN_MANUAL', 'FACULTY', 'SYSTEM_AUTO', 'BIOMETRIC_DEVICE'],
    default: 'AI_FACE',
  },
  deviceId: {
    type: String,
    default: '',
  },
  overrideReason: {
    type: String,
    default: '',
  },
  auditHistory: [{
    _id: false,
    previousStatus: { type: String, enum: ['Present', 'Absent', 'Late', 'Leave', null], default: null },
    newStatus: { type: String, enum: ['Present', 'Absent', 'Late', 'Leave'], required: true },
    actorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    reason: { type: String, required: true, maxlength: 1000 },
    changedAt: { type: Date, default: Date.now },
  }],
  location: {
    latitude: Number,
    longitude: Number,
    distanceMeters: Number,
    withinFence: Boolean,
  }
}, {
  timestamps: true,
});

// Existing day-based records remain intact and are excluded from official class percentages.
attendanceSchema.index({ studentId: 1, sessionId: 1 }, {
  unique: true,
  partialFilterExpression: { sessionId: { $type: 'objectId' } },
});
attendanceSchema.index({ studentId: 1, date: -1 });

module.exports = mongoose.model('Attendance', attendanceSchema);
