const mongoose = require('mongoose');

const sessionAuditSchema = new mongoose.Schema({
  actorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  action: { type: String, required: true },
  reason: { type: String, default: '', maxlength: 1000 },
  previousStatus: String,
  newStatus: String,
  changedAt: { type: Date, default: Date.now },
}, { _id: false });

const classSessionSchema = new mongoose.Schema({
  subjectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', required: true },
  startsAt: { type: Date, required: true },
  endsAt: { type: Date, required: true },
  room: { type: String, default: '', trim: true, maxlength: 80 },
  teacher: { type: String, default: '', trim: true, maxlength: 120 },
  status: { type: String, enum: ['Scheduled', 'Held', 'Cancelled'], default: 'Scheduled' },
  // Enrollment is frozen for a class, so later promotions/admissions do not rewrite history.
  studentIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Student' }],
  cancellationReason: { type: String, default: '', maxlength: 1000 },
  auditHistory: [sessionAuditSchema],
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true });

classSessionSchema.index({ subjectId: 1, startsAt: 1 });
classSessionSchema.index({ studentIds: 1, startsAt: 1 });
classSessionSchema.index({ endsAt: 1, status: 1 });

module.exports = mongoose.model('ClassSession', classSessionSchema);
