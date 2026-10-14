const mongoose = require('mongoose');
const schema = new mongoose.Schema({
  date: { type: String, required: true, unique: true },
  reason: { type: String, required: true, trim: true, maxlength: 500 },
  markedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true });
module.exports = mongoose.model('Holiday', schema);
