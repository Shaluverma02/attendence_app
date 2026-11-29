const express = require('express');
const router = express.Router();
const {
  handleBiometricPush,
  simulatePunch,
  getBiometricConfig
} = require('../controllers/biometricController');
const { protect, admin } = require('../middleware/authMiddleware');

// Public Webhook for Physical Biometric Machines (Authenticated via secretKey / Device ID header)
router.post('/push', handleBiometricPush);

// Admin-Only Endpoints for Simulator & Config
router.get('/config', protect, admin, getBiometricConfig);
router.post('/simulate-punch', protect, admin, simulatePunch);

module.exports = router;
