const mongoose = require('mongoose');

const studentSchema = new mongoose.Schema({
  classId: { type: mongoose.Schema.Types.ObjectId, ref: 'SchoolClass', default: null, index: true },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  rollNumber: {
    type: String,
    required: true,
    unique: true,
  },
  branch: {
    type: String,
    required: true,
  },
  course: {
    type: String,
    required: true,
  },
  semester: {
    type: String,
    required: true,
  },
  // Biometric machine enrollment ID (maps to standalone biometric device user ID)
  biometricEnrollId: {
    type: String,
    trim: true,
    default: '',
  },
  // Store facial descriptors as an array of numbers (Float32Array converted to Array)
  faceDescriptor: {
    type: [Number],
    default: [],
  },
}, {
  timestamps: true,
});

module.exports = mongoose.model('Student', studentSchema);
