const express = require('express');
const router = express.Router();
const { registerFace, verifyFace, getLogs } = require('../controllers/faceController');
const { protect, admin } = require('../middleware/authMiddleware');
const rateLimit = require('express-rate-limit');

const faceLimiter = rateLimit({
  windowMs: 5 * 60 * 1000, // 5 minutes
  max: 10, // Limit each IP to 10 requests per window
  message: 'Too many face verification attempts, please try again later',
});

router.post('/register', protect, registerFace);
router.post('/verify', protect, faceLimiter, verifyFace);
router.get('/logs', protect, admin, getLogs);

module.exports = router;
