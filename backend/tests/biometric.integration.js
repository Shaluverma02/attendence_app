require('dotenv').config({ quiet: true });
const assert = require('node:assert/strict');
const express = require('express');
const cookieParser = require('cookie-parser');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');

const User = require('../models/User');
const Student = require('../models/Student');
const Settings = require('../models/Settings');
const Attendance = require('../models/Attendance');
const VerificationLog = require('../models/VerificationLog');
const { attendanceDay } = require('../utils/attendanceTime');

let server;
const userIds = [], studentIds = [];

async function main() {
  await mongoose.connect(process.env.DB_CONNECT, {
    dbName: `attendance_biometric_test_${Date.now()}`,
    serverSelectionTimeoutMS: 5000
  });

  // Create Admin
  const admin = await User.create({
    name: 'Bio Admin',
    email: 'bioadmin@test.com',
    password: 'Password123!',
    role: 'admin'
  });
  userIds.push(admin._id);

  // Create Student
  const studentUser = await User.create({
    name: 'Bio Student',
    email: 'biostudent@test.com',
    password: 'Password123!',
    role: 'student'
  });
  userIds.push(studentUser._id);

  const student = await Student.create({
    userId: studentUser._id,
    rollNumber: 'BIO001',
    biometricEnrollId: '101',
    branch: 'CS',
    course: 'BCA',
    semester: '1'
  });
  studentIds.push(student._id);

  // Create Global Settings with Biometric Device enabled
  await Settings.create({
    key: 'global_settings',
    minAttendancePercentage: 75,
    timeWindow: { enabled: false },
    biometricDevice: {
      enabled: true,
      deviceType: 'HTTP_PUSH_WEBHOOK',
      secretKey: 'test_secret_123',
      allowedDeviceIds: ['DEVICE_001', 'ZK_TEST_SN'],
      autoCreateAttendance: true
    }
  });

  const app = express();
  app.use(express.json());
  app.use(cookieParser());
  app.use('/api/biometric', require('../routes/biometricRoutes'));

  const biometricController = require('../controllers/biometricController');
  app.get('/iclock/cdata', biometricController.handleZkAdmsHandshake);
  app.post('/iclock/cdata', express.text({ type: '*/*' }), biometricController.handleZkAdmsDataUpload);

  server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;

  const adminToken = `jwt=${jwt.sign({ id: admin._id }, process.env.JWT_SECRET)}`;

  // 1. Unauthorized push without secretKey
  const res1 = await fetch(`${base}/api/biometric/push`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ deviceId: 'DEVICE_001', secretKey: 'wrong_key', rollNumber: 'BIO001' })
  });
  assert.equal(res1.status, 401);

  // 2. Unauthorized device ID
  const res2 = await fetch(`${base}/api/biometric/push`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ deviceId: 'UNKNOWN_DEVICE', secretKey: 'test_secret_123', rollNumber: 'BIO001' })
  });
  assert.equal(res2.status, 403);

  // 3. Valid punch via Generic HTTP Webhook using Roll Number
  const res3 = await fetch(`${base}/api/biometric/push`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      deviceId: 'DEVICE_001',
      secretKey: 'test_secret_123',
      rollNumber: 'BIO001',
      verifyMode: 'Fingerprint'
    })
  });
  const data3 = await res3.json();
  assert.equal(res3.status, 201);
  assert.equal(data3.success, true);
  assert.equal(data3.status, 'Present');

  // Verify DB record
  const day = attendanceDay();
  const record = await Attendance.findOne({ studentId: student._id, date: { $gte: day.start, $lt: day.end } });
  assert.ok(record);
  assert.equal(record.status, 'Present');
  assert.equal(record.markedBy, 'BIOMETRIC_DEVICE');
  assert.equal(record.deviceId, 'DEVICE_001');

  // 4. Repeat punch returns 200 and acknowledges without duplicate error
  const res4 = await fetch(`${base}/api/biometric/push`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      deviceId: 'DEVICE_001',
      secretKey: 'test_secret_123',
      rollNumber: 'BIO001',
      verifyMode: 'Fingerprint'
    })
  });
  const data4 = await res4.json();
  assert.equal(res4.status, 200);
  assert.equal(data4.success, true);

  // 5. Punch using Biometric Enrollment ID '101'
  const res5 = await fetch(`${base}/api/biometric/push`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      deviceId: 'DEVICE_001',
      secretKey: 'test_secret_123',
      enrollId: '101',
      verifyMode: 'Fingerprint'
    })
  });
  assert.equal(res5.status, 200);

  // 6. Unknown student returns 404
  const res6 = await fetch(`${base}/api/biometric/push`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      deviceId: 'DEVICE_001',
      secretKey: 'test_secret_123',
      rollNumber: 'NON_EXISTENT_ROLL'
    })
  });
  assert.equal(res6.status, 404);

  // 7. Admin Simulator Punch
  const res7 = await fetch(`${base}/api/biometric/simulate-punch`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Cookie': adminToken
    },
    body: JSON.stringify({
      rollNumber: 'BIO001',
      deviceId: 'SIMULATOR_TEST',
      verifyMode: 'Fingerprint'
    })
  });
  const data7 = await res7.json();
  assert.equal(res7.status, 200);
  assert.equal(data7.success, true);

  // 8. eSSL / ZKTeco ADMS GET Handshake
  const res8 = await fetch(`${base}/iclock/cdata?SN=ZK_TEST_SN&options=all`);
  const text8 = await res8.text();
  assert.equal(res8.status, 200);
  assert.ok(text8.includes('GET OPTION FROM: ZK_TEST_SN'));

  // 9. eSSL / ZKTeco ADMS POST ATTLOG
  const res9 = await fetch(`${base}/iclock/cdata?SN=ZK_TEST_SN&table=ATTLOG`, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain' },
    body: `101\t${new Date().toISOString().slice(0, 10)} 08:30:00\t1\t1\n`
  });
  const text9 = await res9.text();
  assert.equal(res9.status, 200);
  assert.ok(text9.startsWith('OK'));

  console.log('PASS: Biometric device webhook validation, secret key, device authorization, roll/enrollId matching, attendance recording, repeat punch handling, simulator, and eSSL/ZKTeco ADMS protocol.');
}

main().catch(err => {
  console.error(err);
  process.exitCode = 1;
}).finally(async () => {
  if (server) await new Promise(r => server.close(r));
  if (mongoose.connection.readyState === 1) {
    await Promise.all([
      User.deleteMany({ _id: { $in: userIds } }),
      Student.deleteMany({ _id: { $in: studentIds } }),
      Attendance.deleteMany({ studentId: { $in: studentIds } }),
      VerificationLog.deleteMany({ deviceId: { $in: ['DEVICE_001', 'SIMULATOR_TEST', 'ZK_TEST_SN', 'UNKNOWN_DEVICE'] } }),
      Settings.deleteMany({ key: 'global_settings' })
    ]);
    await mongoose.disconnect();
  }
});
