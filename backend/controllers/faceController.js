const Student = require('../models/Student');
const VerificationLog = require('../models/VerificationLog');
const Attendance = require('../models/Attendance');

// Helper to calculate euclidean distance
const euclideanDistance = (desc1, desc2) => {
  if (desc1.length !== desc2.length) return Infinity;
  return Math.sqrt(desc1.reduce((acc, val, i) => acc + Math.pow(val - desc2[i], 2), 0));
};

// @desc    Register Face Data
// @route   POST /api/face/register
const registerFace = async (req, res) => {
  const { rollNumber, faceDescriptor } = req.body;
  
  if (!faceDescriptor || !Array.isArray(faceDescriptor)) {
    return res.status(400).json({ message: 'Invalid face descriptor' });
  }

  try {
    const student = await Student.findOne({ rollNumber });
    if (!student) return res.status(404).json({ message: 'Student not found. Check your Roll Number.' });

    student.faceDescriptor = faceDescriptor;
    await student.save();

    res.json({ message: 'Face registered successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Verify live face and mark attendance
// @route   POST /api/face/verify
const verifyFace = async (req, res) => {
  const { rollNumber, liveDescriptor } = req.body;
  const THRESHOLD = 0.5;

  try {
    const student = await Student.findOne({ rollNumber });
    if (!student) return res.status(404).json({ message: 'Student not found. Check your Roll Number.' });
    
    if (!student.faceDescriptor || student.faceDescriptor.length === 0) {
      return res.status(400).json({ message: 'Face not registered. Please register your face first.' });
    }

    const distance = euclideanDistance(student.faceDescriptor, liveDescriptor);
    const isMatch = distance < THRESHOLD;

    if (isMatch) {
      await VerificationLog.create({
        studentId: student._id,
        status: 'Success',
        similarityScore: distance,
        notes: 'Face matched successfully'
      });
      
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const existing = await Attendance.findOne({ studentId: student._id, date: { $gte: today } });
      
      if (!existing) {
        await Attendance.create({
          studentId: student._id,
          status: 'Present',
          verifiedByAI: true
        });
      }

      res.json({ message: 'Verification successful. Attendance marked!' });
    } else {
      await VerificationLog.create({
        studentId: student._id,
        status: 'Failed',
        similarityScore: distance,
        notes: 'Face did not match'
      });
      res.status(401).json({ message: 'Verification failed. Face does not match.' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get Verification Logs (Admin)
// @route   GET /api/face/logs
const getLogs = async (req, res) => {
  try {
    const logs = await VerificationLog.find()
      .populate({
        path: 'studentId',
        select: 'rollNumber branch userId',
        populate: {
          path: 'userId',
          select: 'name email profileImage'
        }
      })
      .sort({ timestamp: -1 });
    res.json(logs);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { registerFace, verifyFace, getLogs };
