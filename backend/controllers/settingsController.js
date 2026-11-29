const Settings = require('../models/Settings');
const { windowMinutes } = require('../utils/attendanceTime');

// @desc    Get system settings (creates default if not found)
// @route   GET /api/settings
const getSettings = async (req, res) => {
  try {
    let settings = await Settings.findOne({ key: 'global_settings' });
    if (!settings) {
      settings = await Settings.create({ key: 'global_settings' });
    }
    res.json(settings);
  } catch (error) {
    console.error('getSettings error:', error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update system settings (Admin only)
// @route   PUT /api/settings
const updateSettings = async (req, res) => {
  try {
    const { campusGeoFence, livenessDetection, timeWindow, minAttendancePercentage, biometricDevice } = req.body;
    let settings = await Settings.findOne({ key: 'global_settings' });
    if (!settings) {
      settings = new Settings({ key: 'global_settings' });
    }

    if (campusGeoFence !== undefined) settings.campusGeoFence = { ...settings.campusGeoFence, ...campusGeoFence };
    if (livenessDetection !== undefined) settings.livenessDetection = { ...settings.livenessDetection, ...livenessDetection };
    if (timeWindow !== undefined) {
      const merged = { ...settings.timeWindow.toObject(), ...timeWindow };
      if (!windowMinutes(merged)) {
        return res.status(400).json({ message: 'Use valid HH:MM times. End time must be later than start time (IST).' });
      }
      settings.timeWindow = merged;
    }
    if (minAttendancePercentage !== undefined) settings.minAttendancePercentage = minAttendancePercentage;
    if (biometricDevice !== undefined) {
      settings.biometricDevice = { ...settings.biometricDevice.toObject(), ...biometricDevice };
    }

    await settings.save();
    res.json(settings);
  } catch (error) {
    console.error('updateSettings error:', error);
    res.status(500).json({ message: error.message });
  }
};

module.exports = { getSettings, updateSettings };
