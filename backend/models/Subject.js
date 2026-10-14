const mongoose = require('mongoose');

const subjectSchema = new mongoose.Schema({
  code: { type: String, required: true, trim: true, uppercase: true, maxlength: 30 },
  name: { type: String, required: true, trim: true, maxlength: 120 },
  branch: { type: String, required: true, trim: true, maxlength: 80 },
  course: { type: String, required: true, trim: true, maxlength: 80 },
  semester: { type: String, required: true, trim: true, maxlength: 20 },
  section: { type: String, trim: true, default: '', maxlength: 30 },
  academicYear: { type: String, trim: true, default: '', maxlength: 30 },
  teacher: { type: String, trim: true, default: '', maxlength: 120 },
  active: { type: Boolean, default: true },
}, { timestamps: true });

subjectSchema.index({ code: 1, branch: 1, course: 1, semester: 1, section: 1, academicYear: 1 }, { unique: true });

module.exports = mongoose.model('Subject', subjectSchema);
