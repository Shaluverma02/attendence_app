const express = require('express');
const router = express.Router();
const { getStudents, addStudent, deleteStudent, getMyProfile, bulkImportStudents } = require('../controllers/studentController');
const { protect, admin } = require('../middleware/authMiddleware');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Ensure uploads directory exists
const uploadDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir);
}

const storage = multer.diskStorage({
  destination(req, file, cb) {
    cb(null, 'uploads/');
  },
  filename(req, file, cb) {
    cb(null, `${req.body.studentId || Date.now()}${path.extname(file.originalname)}`);
  },
});

const upload = multer({ storage });

router.get('/profile/me', protect, getMyProfile);
router.post('/bulk-import', protect, admin, bulkImportStudents);

router.route('/')
  .get(protect, admin, getStudents)
  .post(protect, admin, upload.single('profileImage'), addStudent);
  
router.route('/:id')
  .delete(protect, admin, deleteStudent);

module.exports = router;
