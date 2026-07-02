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
      parsedFaceDescriptor = JSON.parse(faceDescriptor);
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

module.exports = { getStudents, addStudent, deleteStudent };
