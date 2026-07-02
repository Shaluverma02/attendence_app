const Attendance = require('../models/Attendance');
const Student = require('../models/Student');

// @desc    Mark attendance
// @route   POST /api/attendance
const markAttendance = async (req, res) => {
  const { rollNumber, subjectId, status, verifiedByAI } = req.body;
  
  try {
    const student = await Student.findOne({ rollNumber });
    
    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }
    
    // Check if already marked today
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const existing = await Attendance.findOne({
      studentId: student._id,
      date: { $gte: today }
    });

    if (existing) {
      return res.status(400).json({ message: 'Attendance already marked for today' });
    }

    const attendance = await Attendance.create({
      studentId: student._id,
      subjectId: subjectId || 'General',
      status: status || 'Present',
      verifiedByAI: verifiedByAI || false
    });

    res.status(201).json(attendance);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get all attendance (Admin)
// @route   GET /api/attendance
const getAttendance = async (req, res) => {
  try {
    const attendance = await Attendance.find()
      .populate({
        path: 'studentId',
        populate: {
          path: 'userId',
          select: 'name email profileImage'
        }
      })
      .sort({ date: -1 });
    res.json(attendance);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get attendance for a specific student
// @route   GET /api/attendance/student/:rollNumber
const getStudentAttendance = async (req, res) => {
  try {
    const student = await Student.findOne({ rollNumber: req.params.rollNumber });
    if (!student) return res.status(404).json({ message: 'Student not found' });

    const attendance = await Attendance.find({ studentId: student._id }).sort({ date: -1 });
    res.json(attendance);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { markAttendance, getAttendance, getStudentAttendance };
