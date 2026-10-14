const express = require('express');
const router = express.Router();
const { registerFace, verifyFace, getLogs } = require('../controllers/faceController');
const { protect, admin } = require('../middleware/authMiddleware');
const rateLimit = require('express-rate-limit');

const faceLimiter = rateLimit({
  windowMs: 5 * 60 * 1000, // 5 minutes
  max: process.env.NODE_ENV === 'production' ? 15 : 100,
  message: 'Too many face verification attempts, please try again later',
});

const faceAccess = (req,res,next) => ['student','admin'].includes(req.user.role) ? next() : res.status(403).json({message:'Face check-in is available for student accounts.'});
router.post('/register', protect, faceAccess, registerFace);
router.post('/verify', protect, faceAccess, faceLimiter, verifyFace);
router.get('/logs', protect, admin, getLogs);

module.exports = router;
