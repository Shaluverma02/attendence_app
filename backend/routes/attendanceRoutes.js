const express = require('express');
const router = express.Router();
const { markAttendance, getAttendance, getStudentAttendance } = require('../controllers/attendanceController');
const { protect, admin } = require('../middleware/authMiddleware');

router.route('/')
  .get(protect, admin, getAttendance)
  .post(protect, markAttendance);

router.route('/student/:rollNumber')
  .get(protect, getStudentAttendance);

module.exports = router;
