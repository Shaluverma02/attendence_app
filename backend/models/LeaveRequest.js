const mongoose = require('mongoose');
const schema = new mongoose.Schema({
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
  startDate: { type: String, required: true }, endDate: { type: String, required: true },
  reason: { type: String, required: true, maxlength: 1000 },
  activeDates: { type: [String], default: [] },
  active: { type: Boolean, default: true },
  status: { type: String, enum: ['Pending','Processing','Approved','Rejected'], default: 'Pending' },
  decisionReason: { type: String, default: '', maxlength: 1000 },
  reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  reviewedAt: Date,
}, { timestamps: true });
schema.index({ studentId: 1, createdAt: -1 });
schema.index({ studentId: 1, activeDates: 1 }, { unique: true, partialFilterExpression: { active: true } });
module.exports = mongoose.model('LeaveRequest', schema);
