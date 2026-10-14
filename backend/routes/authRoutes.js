const express = require('express');
const router = express.Router();
const {
  loginUser,
  registerUser,
  logoutUser,
  getMe,
  forgotPassword,
  resetPassword,
  devCheckResetEmail,
  devResetPassword,
} = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
const rateLimit = require('express-rate-limit');

// Rate limiting for login (relaxed for development/testing)
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: process.env.NODE_ENV === 'production' ? 10 : 100,
  message: 'Too many login attempts from this IP, please try again after 15 minutes',
});

router.post('/login', loginLimiter, loginUser);
router.post('/register', registerUser);
router.post('/logout', logoutUser);
router.get('/me', protect, getMe);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);
router.post('/dev-check-email', devCheckResetEmail);
router.post('/dev-reset-password', devResetPassword);

module.exports = router;
