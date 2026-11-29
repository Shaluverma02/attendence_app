const Student = require('../models/Student');
const Attendance = require('../models/Attendance');
const Settings = require('../models/Settings');
const VerificationLog = require('../models/VerificationLog');
const { attendanceDay } = require('../utils/attendanceTime');

// Helper to determine status based on campus time window
const calculateAttendanceStatus = (settings, punchDate = new Date()) => {
  if (!settings?.timeWindow?.enabled) return 'Present';

  const currentTotalMin = attendanceDay(punchDate).minutes;
  const [startH, startM] = (settings.timeWindow.startTime || '09:00').split(':').map(Number);
  const startTotalMin = startH * 60 + startM;
  const lateGrace = settings.timeWindow.lateMinutes || 15;
  const lateTotalMin = startTotalMin + lateGrace;

  if (currentTotalMin > lateTotalMin) {
    return 'Late';
  }
  return 'Present';
};

// @desc    Process a punch for a student identifier
const recordStudentPunch = async ({ identifier, deviceId, verifyMode = 'Fingerprint', punchDate = new Date() }) => {
  const settings = await Settings.findOne({ key: 'global_settings' });
  const rawId = String(identifier || '').trim();

  if (!rawId) {
    return { success: false, statusCode: 400, message: 'Student roll number or biometric enrollment ID is required' };
  }

  // Find student by rollNumber or biometricEnrollId
  const student = await Student.findOne({
    $or: [
      { rollNumber: { $regex: new RegExp(`^${rawId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') } },
      { biometricEnrollId: rawId }
    ]
  }).populate('userId', 'name email');

  if (!student) {
    await VerificationLog.create({
      status: 'Failed',
      method: 'BIOMETRIC_DEVICE',
      deviceId: deviceId || 'UNKNOWN_DEVICE',
      notes: `Biometric device punch failed: No student found matching ID "${rawId}"`
    });
    return { success: false, statusCode: 404, message: `Student profile not found for identifier "${rawId}"` };
  }

  const attendanceStatus = calculateAttendanceStatus(settings, punchDate);
  const day = attendanceDay(punchDate);

  const existing = await Attendance.findOne({
    studentId: student._id,
    date: { $gte: day.start, $lt: day.end }
  });

  if (!existing) {
    const newRecord = await Attendance.create({
      studentId: student._id,
      date: punchDate,
      status: attendanceStatus,
      markedBy: 'BIOMETRIC_DEVICE',
      deviceId: deviceId || 'DEVICE_001',
      overrideReason: `Biometric machine punch (${verifyMode}) from device ${deviceId || 'DEVICE_001'}`
    });

    await VerificationLog.create({
      studentId: student._id,
      status: 'Success',
      method: 'BIOMETRIC_DEVICE',
      deviceId: deviceId || 'DEVICE_001',
      notes: `Punch recorded as "${attendanceStatus}" for ${student.userId?.name || student.rollNumber} (${verifyMode})`
    });

    return {
      success: true,
      statusCode: 201,
      message: `Punch recorded! Attendance marked as "${attendanceStatus}"`,
      student: {
        id: student._id,
        name: student.userId?.name,
        rollNumber: student.rollNumber,
        branch: student.branch
      },
      status: attendanceStatus,
      recordId: newRecord._id
    };
  } else {
    await VerificationLog.create({
      studentId: student._id,
      status: 'Success',
      method: 'BIOMETRIC_DEVICE',
      deviceId: deviceId || 'DEVICE_001',
      notes: `Repeat punch received. Already marked as "${existing.status}"`
    });

    return {
      success: true,
      statusCode: 200,
      message: `Punch acknowledged. Attendance was already marked as "${existing.status}" for today.`,
      student: {
        id: student._id,
        name: student.userId?.name,
        rollNumber: student.rollNumber,
        branch: student.branch
      },
      status: existing.status,
      recordId: existing._id
    };
  }
};

// @desc    Generic HTTP Push Webhook (for Modern Biometric Devices / Custom Push / IoT)
// @route   POST /api/biometric/push
const handleBiometricPush = async (req, res) => {
  try {
    const settings = await Settings.findOne({ key: 'global_settings' });
    const config = settings?.biometricDevice;

    if (!config?.enabled) {
      return res.status(403).json({
        success: false,
        message: 'Biometric device integration is currently disabled in Campus Settings.'
      });
    }

    const deviceId = req.body.deviceId || req.headers['x-device-id'] || 'DEVICE_001';
    const providedKey = req.body.secretKey || req.headers['x-biometric-key'] || req.query.secretKey;

    // Validate Secret Key if configured
    if (config.secretKey && providedKey !== config.secretKey) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized: Invalid biometric secret key'
      });
    }

    // Validate Allowed Device IDs if specified
    if (config.allowedDeviceIds && config.allowedDeviceIds.length > 0) {
      const allowed = config.allowedDeviceIds.map(d => d.trim().toUpperCase());
      if (!allowed.includes(String(deviceId).trim().toUpperCase())) {
        return res.status(403).json({
          success: false,
          message: `Device "${deviceId}" is not authorized. Add it to Allowed Device IDs in Admin Settings.`
        });
      }
    }

    const identifier = req.body.rollNumber || req.body.userId || req.body.enrollId || req.body.pin;
    const verifyMode = req.body.verifyMode || 'Fingerprint';
    const punchDate = req.body.punchTime ? new Date(req.body.punchTime) : new Date();

    const result = await recordStudentPunch({
      identifier,
      deviceId,
      verifyMode,
      punchDate: Number.isNaN(punchDate.getTime()) ? new Date() : punchDate
    });

    return res.status(result.statusCode).json(result);
  } catch (error) {
    console.error('Biometric push error:', error);
    return res.status(500).json({ success: false, message: error.message || 'Server error processing biometric punch' });
  }
};

// @desc    eSSL / ZKTeco ADMS Protocol Endpoint
// @route   GET /iclock/cdata and POST /iclock/cdata
const handleZkAdmsHandshake = async (req, res) => {
  // Device sends: GET /iclock/cdata?SN=xxx&options=all
  const sn = req.query.SN || 'DEVICE_001';
  res.setHeader('Content-Type', 'text/plain');
  res.send(`GET OPTION FROM: ${sn}\nStamp=9999\nOpStamp=9999\nPhotoStamp=0\nErrorDelay=30\nDelay=10\nTransTimes=00:00;14:05\nTransInterval=1\nTransFlag=1111000000\nRealtime=1\nEncrypt=0\n`);
};

const handleZkAdmsDataUpload = async (req, res) => {
  // Device sends: POST /iclock/cdata?SN=xxx&table=ATTLOG
  try {
    const rawData = typeof req.body === 'string' ? req.body : JSON.stringify(req.body);
    const sn = req.query.SN || 'ZK_DEVICE';
    let processedCount = 0;

    // Parse tab or space-separated log lines: "USER_ID \t TIME \t STATUS \t VERIFY_MODE"
    const lines = rawData.split(/\r?\n/).filter(line => line.trim().length > 0);
    for (const line of lines) {
      const parts = line.split(/[\t\s]+/);
      if (parts.length >= 2) {
        const identifier = parts[0].trim();
        const punchTimeStr = parts.slice(1, 3).join(' '); // Date + Time
        const punchDate = new Date(punchTimeStr);

        await recordStudentPunch({
          identifier,
          deviceId: sn,
          verifyMode: 'Fingerprint',
          punchDate: Number.isNaN(punchDate.getTime()) ? new Date() : punchDate
        });
        processedCount++;
      }
    }

    res.setHeader('Content-Type', 'text/plain');
    return res.send(`OK: ${processedCount}`);
  } catch (error) {
    console.error('ZKTeco ADMS upload error:', error);
    res.setHeader('Content-Type', 'text/plain');
    return res.send('OK');
  }
};

// @desc    Admin Simulator Punch (Test without physical machine)
// @route   POST /api/biometric/simulate-punch
const simulatePunch = async (req, res) => {
  try {
    // Respect the admin enabled toggle
    const settings = await Settings.findOne({ key: 'global_settings' });
    if (!settings?.biometricDevice?.enabled) {
      return res.status(403).json({
        success: false,
        message: 'Biometric device integration is currently disabled. Enable it in Admin Settings first.'
      });
    }

    const { rollNumber, deviceId, verifyMode } = req.body;
    if (!rollNumber) {
      return res.status(400).json({ success: false, message: 'Please provide a roll number to simulate punch' });
    }

    const result = await recordStudentPunch({
      identifier: rollNumber,
      deviceId: deviceId || 'SIMULATOR_001',
      verifyMode: verifyMode || 'Fingerprint',
      punchDate: new Date()
    });

    return res.status(result.statusCode).json(result);
  } catch (error) {
    console.error('Simulate punch error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get Biometric Device Configuration & Endpoints for Admin Setup
// @route   GET /api/biometric/config
const getBiometricConfig = async (req, res) => {
  try {
    const settings = await Settings.findOne({ key: 'global_settings' });
    const host = req.get('host') || 'localhost:5000';
    const protocol = req.protocol || 'http';

    res.json({
      config: settings?.biometricDevice || {},
      endpoints: {
        httpPushUrl: `${protocol}://${host}/api/biometric/push`,
        admsServerUrl: `${protocol}://${host}/iclock/cdata`,
        sampleJsonPayload: {
          deviceId: 'DEVICE_001',
          secretKey: settings?.biometricDevice?.secretKey || 'biometric_secret_key_2026',
          rollNumber: 'CS2026001',
          verifyMode: 'Fingerprint'
        }
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  handleBiometricPush,
  handleZkAdmsHandshake,
  handleZkAdmsDataUpload,
  simulatePunch,
  getBiometricConfig,
  recordStudentPunch
};
