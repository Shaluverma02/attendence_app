const mongoose = require('mongoose');
const schema = new mongoose.Schema({
  classId: { type: mongoose.Schema.Types.ObjectId, ref: 'SchoolClass', required: true },
  code: { type: String, required: true, trim: true, uppercase: true, maxlength: 30 },
  name: { type: String, required: true, trim: true, maxlength: 120 },
}, { timestamps: true });
schema.index({ classId: 1, code: 1 }, { unique: true });
module.exports = mongoose.model('ClassSubject', schema);
