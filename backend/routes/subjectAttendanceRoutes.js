const router = require('express').Router();
const mongoose = require('mongoose');
const { protect } = require('../middleware/authMiddleware');
const { staff, classFilter, fail } = require('../services/staffScope');
const Student = require('../models/Student');
const SchoolClass = require('../models/SchoolClass');
const ClassSubject = require('../models/ClassSubject');
const SubjectAttendance = require('../models/SubjectAttendance');
const { attendanceDay } = require('../utils/attendanceTime');
const { isSunday } = require('../utils/holidays');
const Holiday = require('../models/Holiday');
const wrap = fn => async (req, res) => {
  try { await fn(req, res); }
  catch (error) { res.status(error.code === 11000 ? 409 : error.status || 500).json({ message: error.code === 11000 ? 'This subject or attendance record already exists. Refresh and retry.' : error.status ? error.message : 'Could not save or load attendance. Please retry.' }); }
};
const validDate = date => typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date) && !Number.isNaN(new Date(date).getTime()) && new Date(date).toISOString().slice(0, 10) === date && date <= attendanceDay().date;
async function assignedClass(req) {
  const classId = req.body.classId || req.query.classId;
  if (!classId || !mongoose.isValidObjectId(classId)) fail('Choose a class.');
  await classFilter(req.user, classId);
  const item = await SchoolClass.findById(classId).lean();
  if (!item) fail('Class not found', 404);
  return item;
}
async function subjectForClass(id, classId) {
  if (!mongoose.isValidObjectId(id)) fail('Choose a valid subject.');
  const subject = await ClassSubject.findOne({ _id: id, classId }).lean();
  if (!subject) fail('This subject does not belong to the selected class.', 403);
  return subject;
}
router.use(protect);
router.get('/me', wrap(async (req, res) => {
  if (req.user.role !== 'student') fail('Student access required', 403);
  const student = await Student.findOne({ userId: req.user._id }).lean();
  if (!student) fail('Student profile not found', 404);
  const records = await SubjectAttendance.find({ studentId: student._id }).sort({ date: -1, updatedAt: -1 }).lean();
  const subjects = await ClassSubject.find({ $or: [{ classId: student.classId || null }, { _id: { $in: records.map(record => record.subjectId) } }] }).populate('classId', 'name section').sort({ name: 1 }).lean();
  res.json({ subjects: subjects.map(subject => {
    const entries = records.filter(record => String(record.subjectId) === String(subject._id));
    const present = entries.filter(record => record.status === 'Present').length;
    return { ...subject, present, absent: entries.length - present, total: entries.length, percentage: entries.length ? Math.round(present / entries.length * 1000) / 10 : null, records: entries.map(({ _id, date, status }) => ({ _id, date, status })) };
  }) });
}));
router.use(staff);
router.get('/reports', wrap(async (req, res) => {
  const item = await assignedClass(req);
  const { subjectId, startDate, endDate } = req.query;
  if (!validDate(startDate) || !validDate(endDate) || startDate > endDate || new Date(endDate) - new Date(startDate) > 365 * 86400000) fail('Choose valid dates up to today, spanning at most 366 days.');
  if (subjectId) await subjectForClass(subjectId, item._id);
  const subjects = await ClassSubject.find({ classId: item._id, ...(subjectId ? { _id: subjectId } : {}) }).sort({ name: 1 }).lean();
  const records = await SubjectAttendance.find({ classId: item._id, subjectId: { $in: subjects.map(subject => subject._id) }, date: { $gte: startDate, $lte: endDate } }).populate({ path: 'studentId', select: 'rollNumber userId', populate: { path: 'userId', select: 'name' } }).populate('markedBy', 'name').sort({ date: -1, updatedAt: -1 }).lean();
  const groups = new Map();
  for (const record of records) {
    if (!record.studentId) continue;
    const key = `${record.studentId._id}:${record.subjectId}`;
    if (!groups.has(key)) groups.set(key, { id: key, name: record.studentId.userId?.name || 'Student', rollNumber: record.studentId.rollNumber, subject: subjects.find(subject => String(subject._id) === String(record.subjectId)), present: 0, absent: 0 });
    groups.get(key)[record.status === 'Present' ? 'present' : 'absent']++;
  }
  res.json({ rows: [...groups.values()].map(row => ({ ...row, total: row.present + row.absent, percentage: Math.round(row.present / (row.present + row.absent) * 1000) / 10 })), records: records.filter(record => record.studentId).map(record => ({ _id: record._id, date: record.date, status: record.status, name: record.studentId.userId?.name || 'Student', rollNumber: record.studentId.rollNumber, subject: subjects.find(subject => String(subject._id) === String(record.subjectId)), markedBy: record.markedBy?.name || 'Faculty' })) });
}));
router.get('/subjects', wrap(async (req, res) => {
  const item = await assignedClass(req);
  res.json(await ClassSubject.find({ classId: item._id }).sort({ name: 1 }).lean());
}));
router.post('/subjects', wrap(async (req, res) => {
  const item = await assignedClass(req);
  const { code, name } = req.body;
  if (typeof code !== 'string' || !code.trim() || code.trim().length > 30 || typeof name !== 'string' || !name.trim() || name.trim().length > 120) fail('Enter a subject code and name.');
  res.status(201).json(await ClassSubject.create({ classId: item._id, code: code.trim().toUpperCase(), name: name.trim() }));
}));
router.get('/register', wrap(async (req, res) => {
  const item = await assignedClass(req);
  const subject = await subjectForClass(req.query.subjectId, item._id);
  if (!validDate(req.query.date)) fail('Choose a valid date up to today.');
  const [students, records] = await Promise.all([
    Student.find({ classId: item._id }).select('_id userId rollNumber').populate('userId', 'name').sort({ rollNumber: 1 }).lean(),
    SubjectAttendance.find({ classId: item._id, subjectId: subject._id, date: req.query.date }).lean(),
  ]);
  res.json({ students: students.map(student => ({ _id: student._id, name: student.userId?.name || 'Student', rollNumber: student.rollNumber, status: records.find(record => String(record.studentId) === String(student._id))?.status || '' })) });
}));
router.post('/register', wrap(async (req, res) => {
  const item = await assignedClass(req);
  const subject = await subjectForClass(req.body.subjectId, item._id);
  const { date, entries } = req.body;
  if (!validDate(date)) fail('Choose a valid date up to today.');
  if (isSunday(date) || await Holiday.exists({ date })) fail('Attendance cannot be marked on a holiday.');
  if (!Array.isArray(entries) || !entries.length || entries.length > 300 || entries.some(entry => !entry || !mongoose.isValidObjectId(entry.studentId) || !['Present', 'Absent'].includes(entry.status))) fail('Mark Present or Absent for 1–300 students.');
  const ids = entries.map(entry => String(entry.studentId));
  if (new Set(ids).size !== ids.length) fail('A student cannot appear twice.');
  if (await Student.countDocuments({ _id: { $in: ids }, classId: item._id }) !== ids.length) fail('Students must belong to your selected class.', 403);
  await SubjectAttendance.bulkWrite(entries.map(entry => ({ updateOne: {
    filter: { studentId: entry.studentId, subjectId: subject._id, date },
    update: { $set: { classId: item._id, status: entry.status, markedBy: req.user._id } },
    upsert: true,
  } })));
  res.json({ message: `${entries.length} students saved for ${subject.name} on ${date}.` });
}));
module.exports = router;
