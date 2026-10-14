const express = require('express');
const router = express.Router();
const {
  markAttendance,
  getAttendance,
  getStudentAttendance,
  manualOverrideAttendance,
  getAttendanceAnalytics,
  getMonthlyAttendance,
  getMyAttendanceSummary,
} = require('../controllers/attendanceController');
const { protect, admin } = require('../middleware/authMiddleware');
const rateLimit = require('express-rate-limit');
router.post('/public/lookup', rateLimit({ windowMs: 15 * 60 * 1000, max: 30, standardHeaders: true, legacyHeaders: false, message: { message: 'Too many lookups. Please try again in 15 minutes.' } }), require('../controllers/publicAttendanceController'));

router.route('/')
  .get(protect, admin, getAttendance)
  .post(protect, markAttendance);

router.get('/analytics', protect, admin, getAttendanceAnalytics);
router.get('/monthly', protect, admin, getMonthlyAttendance);
router.get('/me/summary', protect, getMyAttendanceSummary);
router.post('/override', protect, admin, manualOverrideAttendance);

router.route('/student/:rollNumber')
  .get(protect, getStudentAttendance);

module.exports = router;
