const Attendance = require('../models/Attendance');
const Student = require('../models/Student');
const Settings = require('../models/Settings');
const Holiday = require('../models/Holiday');
const { buildRangeAttendance } = require('../utils/monthlyAttendance');
const { attendanceDay, windowMinutes } = require('../utils/attendanceTime');
const { markAutomaticAbsences } = require('../services/autoAbsent');
const audit = require('../services/audit');
const { allowedStudents } = require('../services/staffScope');

const getMyAttendanceSummary = async (req, res) => {
  try {
    const student = await Student.findOne({ userId: req.user._id }).populate('userId', 'name').lean();
    if (!student) return res.status(404).json({ message: 'Student profile not found' });
    await markAutomaticAbsences();
    const today = attendanceDay().date;
    const from = req.query.startDate || `${today.slice(0, 7)}-01`;
    const to = req.query.endDate || today;
    const valid = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(new Date(`${value}T00:00:00Z`).getTime()) && new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value;
    if (!valid(from) || !valid(to) || from > to || to > today || new Date(to) - new Date(from) > 365 * 86400000) return res.status(400).json({ message: 'Choose a valid date range up to today, spanning at most 366 days.' });
    const [records, holidays, settings] = await Promise.all([
      Attendance.find({ studentId: student._id, date: { $gte: new Date(`${from}T00:00:00+05:30`), $lt: new Date(new Date(`${to}T00:00:00+05:30`).getTime() + 86400000) } }).sort({ date: -1 }).lean(),
      Holiday.find({ date: { $gte: from, $lte: to } }).lean(),
      Settings.findOne({ key: 'global_settings' }).lean(),
    ]);
    res.json({ ...buildRangeAttendance(from, to, [student], records, holidays), records, timeWindow: settings?.timeWindow, threshold: settings?.minAttendancePercentage ?? 75 });
  } catch (error) { res.status(error.status || 500).json({ message: error.message }); }
};

const getMonthlyAttendance = async (req, res) => {
  const { month, startDate, endDate } = req.query;
  const isRange = startDate !== undefined || endDate !== undefined;
  if (!isRange && (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month || '') || Number(month.slice(0, 4)) < 1900)) {
    return res.status(400).json({ message: 'Provide a valid month in YYYY-MM format' });
  }
  const validDate = value => /^\d{4}-\d{2}-\d{2}$/.test(value || '') && Number(value.slice(0, 4)) >= 1900 && !Number.isNaN(new Date(`${value}T00:00:00Z`).getTime()) && new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value;
  if (isRange && (!validDate(startDate) || !validDate(endDate) || startDate > endDate || new Date(endDate) - new Date(startDate) > 365 * 86400000)) {
    return res.status(400).json({ message: 'Select valid From and To dates, in order, spanning at most 366 days.' });
  }
  try {
    await markAutomaticAbsences();
    const [year, number] = (month || '2000-01').split('-').map(Number);
    const from = isRange ? startDate : `${month}-01`;
    const to = isRange ? endDate : `${month}-${new Date(Date.UTC(year, number, 0)).getUTCDate()}`;
    const start = new Date(`${from}T00:00:00+05:30`);
    const end = new Date(new Date(`${to}T00:00:00+05:30`).getTime() + 86400000);
    const [students, records, holidays] = await Promise.all([
      Student.find().select('_id userId rollNumber branch').populate('userId', 'name').lean(),
      Attendance.find({ date: { $gte: start, $lt: end } }).select('studentId date status updatedAt').lean(),
      Holiday.find({ date: { $gte: from, $lte: to } }).lean(),
    ]);
    res.json({ month: isRange ? null : month, ...buildRangeAttendance(from, to, students, records, holidays) });
  } catch (error) {
    res.status(error.status || 500).json({ message: error.message });
  }
};

// @desc    Mark attendance (Standard)
// @route   POST /api/attendance
const markAttendance = async (req, res) => {
  const { rollNumber, subjectId, status, verifiedByAI } = req.body;
  
  try {
    const settings = await Settings.findOne({ key: 'global_settings' });
    const day = attendanceDay();
    const times = windowMinutes(settings?.timeWindow);
    if (settings?.timeWindow?.enabled && times && (day.minutes < times.start || day.minutes >= times.end)) {
      return res.status(403).json({ message: 'Attendance window is closed (IST). Use admin override for corrections or Leave.' });
    }
    const student = await Student.findOne({ rollNumber });
    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }
    if (req.user.role === 'teacher') await allowedStudents(req.user, [String(student._id)]);
    if (req.user.role === 'student' && String(student.userId) !== String(req.user._id)) return res.status(403).json({ message: 'You can only mark your own attendance.' });
    
    
    const existing = await Attendance.findOne({
      studentId: student._id,
      date: { $gte: day.start, $lt: day.end }
    });

    if (existing) {
      return res.status(400).json({ message: 'Attendance already marked for today' });
    }

    const attendance = await Attendance.create({
      studentId: student._id,
      subjectId: subjectId || 'General',
      status: status || 'Present',
      verifiedByAI: verifiedByAI || false,
      markedBy: verifiedByAI ? 'AI_FACE' : 'FACULTY',
    });

    res.status(201).json(attendance);
  } catch (error) {
    res.status(error.status || 500).json({ message: error.message });
  }
};

// @desc    Admin Manual Override Attendance with Audit Reason
// @route   POST /api/attendance/override
const manualOverrideAttendance = async (req, res) => {
  try {
    const { studentId, date, status, overrideReason, subjectId } = req.body;

    if (!studentId || !status || typeof overrideReason !== 'string' || !overrideReason.trim() || overrideReason.trim().length > 1000) {
      return res.status(400).json({ message: 'Student ID, status, and reason are required' });
    }

    const targetDate = date ? new Date(`${date}T00:00:00+05:30`) : new Date();
    if (Number.isNaN(targetDate.getTime()) || !['Present', 'Late', 'Absent', 'Leave'].includes(status)) {
      return res.status(400).json({ message: 'Provide a valid date and attendance status' });
    }
    const day = attendanceDay(targetDate);
    const dayStart = day.start;
    const dayEnd = day.end;

    let record = await Attendance.findOne({
      studentId,
      date: { $gte: dayStart, $lt: dayEnd }
    });

    const previousStatus = record?.status || null;
    if (record) {
      record.status = status;
      record.overrideReason = overrideReason;
      record.markedBy = 'ADMIN_MANUAL';
      if (subjectId) record.subjectId = subjectId;
      await record.save();
    } else {
      record = await Attendance.create({
        studentId,
        date: targetDate,
        status,
        subjectId: subjectId || 'General',
        verifiedByAI: false,
        markedBy: 'ADMIN_MANUAL',
        overrideReason,
      });
    }

    record.auditHistory.push({ previousStatus, newStatus: status, actorId: req.user._id, reason: overrideReason });
    await record.save();
    await audit(req.user._id, 'ATTENDANCE_CORRECTED', 'Attendance', record._id, overrideReason, { studentId, date: targetDate, status: previousStatus }, { studentId, date: targetDate, status });

    const populated = await Attendance.findById(record._id).populate({
      path: 'studentId',
      populate: { path: 'userId', select: 'name email profileImage' }
    });

    res.json({ message: 'Attendance manually recorded/updated successfully', record: populated });
  } catch (error) {
    console.error('manualOverrideAttendance error:', error);
    res.status(error.status || 500).json({ message: error.message });
  }
};

// @desc    Get all attendance (Admin) with optional filters
// @route   GET /api/attendance
const getAttendance = async (req, res) => {
  try {
    const { branch, status, startDate, endDate, rollNumber } = req.query;
    let query = {};

    if (status) query.status = status;
    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        query.date.$lte = end;
      }
    }

    let records = await Attendance.find(query)
      .populate({
        path: 'studentId',
        populate: {
          path: 'userId',
          select: 'name email profileImage'
        }
      })
      .sort({ date: -1 });

    // In-memory filter for student nested fields if specified
    if (branch) {
      records = records.filter(r => r.studentId?.branch?.toLowerCase() === branch.toLowerCase());
    }
    if (rollNumber) {
      records = records.filter(r => r.studentId?.rollNumber?.toLowerCase().includes(rollNumber.toLowerCase()));
    }

    res.json(records);
  } catch (error) {
    res.status(error.status || 500).json({ message: error.message });
  }
};

// @desc    Get attendance for a specific student
// @route   GET /api/attendance/student/:rollNumber
const getStudentAttendance = async (req, res) => {
  try {
    const student = await Student.findOne({ rollNumber: req.params.rollNumber });
    if (!student) return res.status(404).json({ message: 'Student not found' });
    if (req.user.role === 'teacher') await allowedStudents(req.user, [String(student._id)]);
    if (req.user.role === 'student' && String(student.userId) !== String(req.user._id)) return res.status(403).json({ message: 'You can only view your own attendance.' });

    const attendance = await Attendance.find({ studentId: student._id }).sort({ date: -1 });
    res.json(attendance);
  } catch (error) {
    res.status(error.status || 500).json({ message: error.message });
  }
};

// @desc    Get Analytics & Defaulters List (< 75%)
// @route   GET /api/attendance/analytics
const getAttendanceAnalytics = async (req, res) => {
  try {
    const settings = await Settings.findOne({ key: 'global_settings' });
    const minThreshold = settings?.minAttendancePercentage || 75;

    const students = await Student.find().populate('userId', 'name email profileImage');
    const allAttendance = await Attendance.find();

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const todayRecords = allAttendance.filter(a => new Date(a.date) >= todayStart);
    const todayPresent = todayRecords.filter(a => a.status === 'Present' || a.status === 'Late').length;
    const todayAbsent = todayRecords.filter(a => a.status === 'Absent').length;

    // Calculate percentage per student
    const studentStats = students.map(student => {
      const studentRecords = allAttendance.filter(a => a.studentId.toString() === student._id.toString());
      const totalClasses = studentRecords.length;
      const presentClasses = studentRecords.filter(a => a.status === 'Present' || a.status === 'Late').length;
      const percentage = totalClasses > 0 ? Number(((presentClasses / totalClasses) * 100).toFixed(1)) : 100;

      return {
        _id: student._id,
        rollNumber: student.rollNumber,
        name: student.userId?.name || 'Unknown',
        email: student.userId?.email || 'N/A',
        branch: student.branch,
        course: student.course,
        semester: student.semester,
        totalClasses,
        presentClasses,
        percentage,
        isDefaulter: percentage < minThreshold && totalClasses > 0,
      };
    });

    const defaulters = studentStats.filter(s => s.isDefaulter);

    // Branch-wise stats
    const branchStats = {};
    studentStats.forEach(s => {
      if (!branchStats[s.branch]) {
        branchStats[s.branch] = { branch: s.branch, totalStudents: 0, totalClasses: 0, presentClasses: 0 };
      }
      branchStats[s.branch].totalStudents += 1;
      branchStats[s.branch].totalClasses += s.totalClasses;
      branchStats[s.branch].presentClasses += s.presentClasses;
    });

    const branchSummary = Object.values(branchStats).map(b => ({
      ...b,
      overallPercentage: b.totalClasses > 0 ? Number(((b.presentClasses / b.totalClasses) * 100).toFixed(1)) : 100,
    }));

    res.json({
      summary: {
        totalStudents: students.length,
        todayMarked: todayRecords.length,
        todayPresent,
        todayAbsent: students.length - todayPresent,
        defaultersCount: defaulters.length,
        minThreshold,
      },
      defaulters,
      branchSummary,
      allStudentStats: studentStats,
    });
  } catch (error) {
    console.error('getAttendanceAnalytics error:', error);
    res.status(error.status || 500).json({ message: error.message });
  }
};

module.exports = {
  getMyAttendanceSummary,
  getMonthlyAttendance,
  markAttendance,
  getAttendance,
  getStudentAttendance,
  manualOverrideAttendance,
  getAttendanceAnalytics,
};
