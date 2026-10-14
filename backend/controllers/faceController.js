const Student = require('../models/Student');
const VerificationLog = require('../models/VerificationLog');
const Attendance = require('../models/Attendance');
const Settings = require('../models/Settings');
const { attendanceDay } = require('../utils/attendanceTime');

// Helper to calculate euclidean distance
const euclideanDistance = (desc1, desc2) => {
  if (desc1.length !== desc2.length) return Infinity;
  return Math.sqrt(desc1.reduce((acc, val, i) => acc + Math.pow(val - desc2[i], 2), 0));
};

// Helper to calculate distance in meters between two lat/lng pairs (Haversine formula)
const calculateDistanceMeters = (lat1, lon1, lat2, lon2) => {
  const R = 6371e3; // Earth radius in meters
  const toRad = deg => (deg * Math.PI) / 180;
  const phi1 = toRad(lat1);
  const phi2 = toRad(lat2);
  const deltaPhi = toRad(lat2 - lat1);
  const deltaLambda = toRad(lon2 - lon1);

  const a =
    Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
    Math.cos(phi1) * Math.cos(phi2) * Math.sin(deltaLambda / 2) * Math.sin(deltaLambda / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return Math.round(R * c);
};

// @desc    Register Face Data
// @route   POST /api/face/register
const registerFace = async (req, res) => {
  let { rollNumber, faceDescriptor } = req.body;
  
  if (!faceDescriptor || !Array.isArray(faceDescriptor) || faceDescriptor.length === 0) {
    return res.status(400).json({ message: 'Invalid or missing face descriptor data' });
  }

  try {
    let student = null;
    if (rollNumber) {
      student = await Student.findOne({ rollNumber });
    } else if (req.user) {
      student = await Student.findOne({ userId: req.user._id });
    }

    if (!student) return res.status(404).json({ message: 'Student profile not found. Please verify your Roll Number.' });
    if (req.user.role === 'student' && String(student.userId) !== String(req.user._id)) return res.status(403).json({message:'You can only register your own face.'});

    student.faceDescriptor = faceDescriptor;
    await student.save();

    res.json({ message: 'Face biometric data registered successfully!' });
  } catch (error) {
    console.error('Register face error:', error);
    res.status(500).json({ message: error.message || 'Server error saving face registration' });
  }
};

// @desc    Verify live face and mark attendance
// @route   POST /api/face/verify
const verifyFace = async (req, res) => {
  let { rollNumber, liveDescriptor, location, livenessVerified } = req.body;
  const THRESHOLD = 0.58; // Standard reliable threshold for 128D FaceNet embeddings

  if (!liveDescriptor || !Array.isArray(liveDescriptor) || liveDescriptor.length === 0) {
    return res.status(400).json({ message: 'Live face descriptor data is missing or invalid' });
  }

  try {
    const settings = await Settings.findOne({ key: 'global_settings' });

    // 1. Geo-Fencing Validation (if enabled)
    let locationData = { withinFence: true };
    if (settings?.campusGeoFence?.enabled) {
      if (!location || location.latitude === undefined || location.longitude === undefined) {
        return res.status(403).json({
          message: '📍 Location Required: Campus geo-fencing is enabled. Please allow GPS location permissions.'
        });
      }

      const distance = calculateDistanceMeters(
        location.latitude,
        location.longitude,
        settings.campusGeoFence.latitude,
        settings.campusGeoFence.longitude
      );

      locationData = {
        latitude: location.latitude,
        longitude: location.longitude,
        distanceMeters: distance,
        withinFence: distance <= settings.campusGeoFence.radiusMeters,
      };

      if (!locationData.withinFence) {
        return res.status(403).json({
          message: `🚫 Outside Campus Geo-Fence! You are ${distance}m away from college (Allowed radius: ${settings.campusGeoFence.radiusMeters}m). Attendance cannot be marked remotely.`
        });
      }
    }

    // 2. Time-Window Validation (if enabled)
    let attendanceStatus = 'Present';
    if (settings?.timeWindow?.enabled) {
      const now = new Date();
      const currentTotalMin = attendanceDay(now).minutes;

      const [startH, startM] = settings.timeWindow.startTime.split(':').map(Number);
      const [endH, endM] = settings.timeWindow.endTime.split(':').map(Number);
      const startTotalMin = startH * 60 + startM;
      const endTotalMin = endH * 60 + endM;
      const lateTotalMin = startTotalMin + (settings.timeWindow.lateMinutes || 15);

      if (currentTotalMin < startTotalMin || currentTotalMin >= endTotalMin) {
        return res.status(403).json({
          message: `⏰ Attendance Window Closed: Allowed time window is ${settings.timeWindow.startTime} to ${settings.timeWindow.endTime}.`
        });
      }

      if (currentTotalMin > lateTotalMin) {
        attendanceStatus = 'Late';
      }
    }

    // 3. Find student profile
    let student = null;
    if (rollNumber) {
      student = await Student.findOne({ rollNumber });
    } else if (req.user) {
      student = await Student.findOne({ userId: req.user._id });
    }

    if (!student) {
      return res.status(404).json({ message: 'Student profile not found. Please verify your roll number.' });
    }
    
    if (req.user.role === 'student' && String(student.userId) !== String(req.user._id)) return res.status(403).json({message:'You can only verify your own attendance.'});
    if (!student.faceDescriptor || student.faceDescriptor.length === 0) {
      return res.status(400).json({ message: 'Face not registered. Please register your face first.' });
    }

    // 4. Face Recognition Matching
    const distance = euclideanDistance(student.faceDescriptor, liveDescriptor);
    const isMatch = distance < THRESHOLD;

    if (isMatch) {
      await VerificationLog.create({
        studentId: student._id,
        status: 'Success',
        similarityScore: distance,
        notes: `Face matched successfully (Distance: ${distance.toFixed(3)})`
      });
      
      const day = attendanceDay();
      const existing = await Attendance.findOne({ studentId: student._id, date: { $gte: day.start, $lt: day.end } });
      
      if (!existing) {
        await Attendance.create({
          studentId: student._id,
          status: attendanceStatus,
          verifiedByAI: true,
          livenessVerified: Boolean(livenessVerified),
          markedBy: 'AI_FACE',
          location: locationData,
        });
        return res.json({
          message: `Verification successful! Attendance marked as "${attendanceStatus}" for today.`,
          status: attendanceStatus
        });
      } else {
        return res.json({
          message: `Verification successful! Attendance was already marked as "${existing.status}" for today.`,
          status: existing.status
        });
      }
    } else {
      await VerificationLog.create({
        studentId: student._id,
        status: 'Failed',
        similarityScore: distance,
        notes: `Face distance (${distance.toFixed(3)}) exceeded threshold (${THRESHOLD})`
      });
      return res.status(401).json({
        message: 'Verification failed. Face does not match registered profile. Please look directly into the camera in good lighting.'
      });
    }
  } catch (error) {
    console.error('Face verify error:', error);
    res.status(500).json({ message: error.message || 'Server error during face verification' });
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
