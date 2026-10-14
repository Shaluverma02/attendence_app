const mongoose = require('mongoose');
const Settings = require('../models/Settings');
const Student = require('../models/Student');
const Attendance = require('../models/Attendance');
const Holiday = require('../models/Holiday');
const { attendanceDay, windowMinutes } = require('../utils/attendanceTime');
const { isSunday } = require('../utils/holidays');

let running = false;
async function markAutomaticAbsences(now = new Date()) {
  if (running || mongoose.connection.readyState !== 1) return;
  running = true;
  try {
    const settings = await Settings.findOne({ key: 'global_settings' }).lean();
    const window = settings?.timeWindow;
    const times = windowMinutes(window);
    const day = attendanceDay(now);
    if (!window?.enabled || !times) return;
    // First run includes yesterday. Subsequent runs resume after the last completed day.
    const lastCompleted = settings.autoAbsentLastCompletedDate;
    let start = lastCompleted
      ? new Date(new Date(lastCompleted).getTime() + 86400000)
      : new Date(day.start.getTime() - 86400000);
    for (; start <= day.start; start = new Date(start.getTime() + 86400000)) {
      const cutoff = new Date(start.getTime() + times.end * 60000);
      if (now < cutoff) break;
      const date = attendanceDay(start).date;
      if (isSunday(date) || await Holiday.exists({ date })) {
        await Settings.updateOne({ key: 'global_settings' }, { $max: { autoAbsentLastCompletedDate: start } });
        continue;
      }
      const end = new Date(start.getTime() + 86400000);
      const students = await Student.find({ createdAt: { $lte: cutoff } }).select('_id').lean();
    // Any existing status, including manual Leave, is preserved.
    for (const student of students) {
      await Attendance.updateOne(
        { studentId: student._id, date: { $gte: start, $lt: end } },
        { $setOnInsert: { studentId: student._id, date: cutoff, status: 'Absent', subjectId: 'General', markedBy: 'SYSTEM_AUTO', verifiedByAI: false, overrideReason: 'Automatically marked absent after attendance window closed (IST).' } },
        { upsert: true, runValidators: true }
      );
    }
      await Settings.updateOne({ key: 'global_settings' }, { $max: { autoAbsentLastCompletedDate: start } });
    }
  } finally {
    running = false;
  }
}

function startAutoAbsentScheduler() {
  const run = () => markAutomaticAbsences().catch(error => console.error('Automatic absence marking failed:', error.message));
  run();
  const timer = setInterval(run, 60000);
  timer.unref();
  return timer;
}

module.exports = { markAutomaticAbsences, startAutoAbsentScheduler };
