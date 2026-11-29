const mongoose = require('mongoose');
const schema = new mongoose.Schema({
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
  classId: { type: mongoose.Schema.Types.ObjectId, ref: 'SchoolClass', required: true },
  subjectId: { type: mongoose.Schema.Types.ObjectId, ref: 'ClassSubject', required: true },
  date: { type: String, required: true },
  status: { type: String, enum: ['Present', 'Absent'], required: true },
  markedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true });
schema.index({ studentId: 1, subjectId: 1, date: 1 }, { unique: true });
schema.index({ classId: 1, subjectId: 1, date: 1 });
module.exports = mongoose.model('SubjectAttendance', schema);
