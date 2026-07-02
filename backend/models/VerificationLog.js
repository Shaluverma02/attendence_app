const mongoose = require('mongoose');

const verificationLogSchema = new mongoose.Schema({
  studentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Student',
  },
  status: {
    type: String,
    enum: ['Success', 'Failed'],
    required: true,
  },
  similarityScore: {
    type: Number,
  },
  timestamp: {
    type: Date,
    default: Date.now,
  },
  notes: {
    type: String,
  }
});

module.exports = mongoose.model('VerificationLog', verificationLogSchema);
