const User = require('../models/User');
const Student = require('../models/Student');
const jwt = require('jsonwebtoken');

const generateToken = (res, id) => {
  const token = jwt.sign({ id }, process.env.JWT_SECRET || 'fallback_secret_key_attendance', {
    expiresIn: '30d',
  });

  res.cookie('jwt', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
  });
};

// @desc    Auth user & get token
// @route   POST /api/auth/login
const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Please provide email and password' });
    }

    const identifier = (email || '').trim();
    let user = await User.findOne({ email: identifier.toLowerCase() });

    // If not found by email, check if identifier is a student Roll Number
    if (!user) {
      const student = await Student.findOne({
        rollNumber: { $regex: new RegExp(`^${identifier.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') }
      });
      if (student) {
        user = await User.findById(student.userId);
      }
    }

    if (user && (await user.matchPassword(password))) {
      generateToken(res, user._id);

      let studentProfile = null;
      if (user.role === 'student') {
        studentProfile = await Student.findOne({ userId: user._id });
      }

      res.json({
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        profileImage: user.profileImage,
        studentProfile: studentProfile || undefined,
        mustChangePassword: Boolean(user.mustChangePassword),
      });
    } else {
      res.status(401).json({ message: 'Invalid email or password' });
    }
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: error.message || 'Server error during login' });
  }
};

// @desc    Register a new user
// @route   POST /api/auth/register
const registerUser = async (req, res) => {
  try {
    const { name, email, password, role, rollNumber, branch, course, semester } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Please fill all required fields' });
    }

    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ message: 'User already exists with this email' });
    }

    if (role && role !== 'student') return res.status(403).json({ message: 'Staff accounts can only be created by an administrator.' });
    const userRole = 'student';

    // If student, check if rollNumber already exists
    if (userRole === 'student' && rollNumber) {
      const studentExists = await Student.findOne({ rollNumber });
      if (studentExists) {
        return res.status(400).json({ message: 'Roll Number already registered' });
      }
    }

    const user = await User.create({
      name,
      email,
      password,
      role: userRole,
    });

    let studentProfile = null;
    if (user) {
      if (userRole === 'student' && rollNumber) {
        studentProfile = await Student.create({
          userId: user._id,
          rollNumber,
          branch: branch || 'General',
          course: course || 'General',
          semester: semester || '1',
        });
      }

      generateToken(res, user._id);
      res.status(201).json({
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        studentProfile: studentProfile || undefined,
      });
    } else {
      res.status(400).json({ message: 'Invalid user data' });
    }
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ message: error.message || 'Server error during registration' });
  }
};

// @desc    Logout user / clear cookie
// @route   POST /api/auth/logout
const logoutUser = (req, res) => {
  res.cookie('jwt', '', {
    httpOnly: true,
    expires: new Date(0),
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    secure: process.env.NODE_ENV === 'production',
  });
  res.status(200).json({ message: 'Logged out successfully' });
};

// @desc    Get current user session
// @route   GET /api/auth/me
const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password');
    if (user) {
      let studentProfile = null;
      if (user.role === 'student') {
        studentProfile = await Student.findOne({ userId: user._id });
      }
      res.json({
        ...user.toObject(),
        studentProfile: studentProfile || undefined,
      });
    } else {
      res.status(404).json({ message: 'User not found' });
    }
  } catch (error) {
    console.error('getMe error:', error);
    res.status(500).json({ message: error.message || 'Server error fetching user session' });
  }
};

// @desc    Forgot Password
// @route   POST /api/auth/forgot-password
const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email });

    if (!user) {
      return res.status(404).json({ message: 'User not found with that email' });
    }

    const resetToken = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
    
    user.resetPasswordToken = resetToken;
    user.resetPasswordExpire = Date.now() + 15 * 60 * 1000; // 15 minutes

    await user.save();

    res.status(200).json({ 
      message: 'Password reset link generated successfully.',
      resetToken,
      resetUrl: `/reset-password/${resetToken}`
    });
  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({ message: error.message || 'Server error generating reset token' });
  }
};

// @desc    Check an email for the development-only password reset flow
// @route   POST /api/auth/dev-check-email
const devCheckResetEmail = async (req, res) => {
  if (process.env.NODE_ENV === 'production') {
    return res.status(404).json({ message: 'Not found' });
  }

  try {
    const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    if (!email) {
      return res.status(400).json({ message: 'Please provide an email address' });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ message: 'No account is registered with that email' });
    }

    return res.status(200).json({ message: 'Email matched. You can set a new password.' });
  } catch (error) {
    console.error('Development password reset email check error:', error);
    return res.status(500).json({ message: error.message || 'Server error checking email' });
  }
};

// @desc    Reset a password by email in development only
// @route   POST /api/auth/dev-reset-password
const devResetPassword = async (req, res) => {
  if (process.env.NODE_ENV === 'production') {
    return res.status(404).json({ message: 'Not found' });
  }

  try {
    const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const { newPassword } = req.body;

    if (!email || typeof newPassword !== 'string' || !newPassword) {
      return res.status(400).json({ message: 'Please provide an email and new password' });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters long' });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ message: 'No account is registered with that email' });
    }

    user.password = newPassword;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;
    await user.save();

    return res.status(200).json({ message: 'Password has been reset successfully' });
  } catch (error) {
    console.error('Development password reset error:', error);
    return res.status(500).json({ message: error.message || 'Server error resetting password' });
  }
};

// @desc    Reset Password
// @route   POST /api/auth/reset-password
const resetPassword = async (req, res) => {
  try {
    const { token, newPassword } = req.body;

    const user = await User.findOne({
      resetPasswordToken: token,
      resetPasswordExpire: { $gt: Date.now() }
    });

    if (!user) {
      return res.status(400).json({ message: 'Invalid or expired reset token' });
    }

    user.password = newPassword;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;

    await user.save();

    res.status(200).json({ message: 'Password has been reset successfully' });
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({ message: error.message || 'Server error resetting password' });
  }
};

module.exports = {
  loginUser,
  registerUser,
  logoutUser,
  getMe,
  forgotPassword,
  resetPassword,
  devCheckResetEmail,
  devResetPassword,
};
