const Student = require('../models/Student');
const User = require('../models/User');

// @desc    Get all students
// @route   GET /api/students
const getStudents = async (req, res) => {
  try {
    const students = await Student.find().populate('userId', 'name email profileImage');
    res.json(students);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Add a new student (Admin)
// @route   POST /api/students
const addStudent = async (req, res) => {
  const { name, email, password, rollNumber, branch, course, semester, faceDescriptor } = req.body;
  const profileImage = req.file ? `/uploads/${req.file.filename}` : '';

  try {
    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ message: 'User with this email already exists' });
    }

    const studentExists = await Student.findOne({ rollNumber });
    if (studentExists) {
      return res.status(400).json({ message: 'Roll Number already exists' });
    }

    const user = await User.create({
      name,
      email,
      password,
      role: 'student',
      profileImage
    });

    let parsedFaceDescriptor = [];
    if (faceDescriptor) {
      parsedFaceDescriptor = typeof faceDescriptor === 'string' ? JSON.parse(faceDescriptor) : faceDescriptor;
    }

    const student = await Student.create({
      userId: user._id,
      rollNumber,
      branch,
      course,
      semester,
      faceDescriptor: parsedFaceDescriptor
    });

    res.status(201).json({ user, student });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Bulk Import Students from JSON / CSV (Admin)
// @route   POST /api/students/bulk-import
const bulkImportStudents = async (req, res) => {
  try {
    const { students } = req.body;

    if (!Array.isArray(students) || students.length === 0) {
      return res.status(400).json({ message: 'No student records provided for bulk import' });
    }

    let createdCount = 0;
    let skippedCount = 0;
    const errors = [];

    for (let i = 0; i < students.length; i++) {
      const s = students[i];
      const name = s.name?.trim();
      const email = s.email?.trim()?.toLowerCase();
      const rollNumber = s.rollNumber?.trim();
      const branch = s.branch?.trim() || 'General';
      const course = s.course?.trim() || 'B.Tech';
      const semester = s.semester?.toString()?.trim() || '1';
      // First-time login password is the Roll Number itself, and mustChangePassword is set to true
      const password = s.password?.trim() || rollNumber;

      if (!name || !email || !rollNumber) {
        skippedCount++;
        errors.push(`Row ${i + 1}: Name, email, or rollNumber missing`);
        continue;
      }

      const existingUser = await User.findOne({ email });
      if (existingUser) {
        skippedCount++;
        errors.push(`Row ${i + 1}: Email ${email} already in use`);
        continue;
      }

      const existingRoll = await Student.findOne({ rollNumber });
      if (existingRoll) {
        skippedCount++;
        errors.push(`Row ${i + 1}: Roll Number ${rollNumber} already exists`);
        continue;
      }

      try {
        const user = await User.create({
          name,
          email,
          password,
          role: 'student',
          mustChangePassword: true,
        });

        await Student.create({
          userId: user._id,
          rollNumber,
          branch,
          course,
          semester,
          biometricEnrollId: rollNumber,
        });

        createdCount++;
      } catch (rowErr) {
        skippedCount++;
        errors.push(`Row ${i + 1} (${rollNumber}): ${rowErr.message}`);
      }
    }

    res.json({
      message: `Bulk import completed: ${createdCount} created, ${skippedCount} skipped.`,
      createdCount,
      skippedCount,
      errors,
    });
  } catch (error) {
    console.error('bulkImportStudents error:', error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete student
// @route   DELETE /api/students/:id
const deleteStudent = async (req, res) => {
  try {
    const student = await Student.findById(req.params.id);
    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }
    await User.findByIdAndDelete(student.userId);
    await Student.findByIdAndDelete(req.params.id);
    res.json({ message: 'Student removed' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get current student's own profile
// @route   GET /api/students/profile/me
const getMyProfile = async (req, res) => {
  try {
    const student = await Student.findOne({ userId: req.user._id }).populate('userId', 'name email profileImage');
    if (!student) {
      return res.status(404).json({ message: 'Student profile not found' });
    }
    res.json(student);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { getStudents, addStudent, deleteStudent, getMyProfile, bulkImportStudents };
