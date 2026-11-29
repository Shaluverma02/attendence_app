const mongoose = require('mongoose');
const dotenv = require('dotenv');
const User = require('./models/User');
const connectDB = require('./config/db');

dotenv.config();

const seedAdmin = async () => {
  try {
    await connectDB();
    const email = (process.env.ADMIN_EMAIL || 'admin@example.com').trim().toLowerCase();
    const password = process.env.ADMIN_PASSWORD;

    if (!password || password.length < 6) {
      throw new Error('ADMIN_PASSWORD must be at least 6 characters');
    }

    const admin = await User.findOne({ email });
    if (admin) {
      admin.name = 'Super Admin';
      admin.password = password;
      admin.role = 'admin';
      await admin.save();
      console.log(`Admin password updated: ${email}`);
    } else {
      await User.create({
        name: 'Super Admin',
        email,
        password,
        role: 'admin'
      });
      console.log(`Admin created: ${email}`);
    }

    await mongoose.disconnect();
  } catch (error) {
    console.error(error);
    if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
    process.exitCode = 1;
  }
};

seedAdmin();
