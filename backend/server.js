const express = require('express');
const dotenv = require('dotenv');
const cors = require('cors');
const connectDB = require('./config/db');

// Load env vars
dotenv.config();

const cookieParser = require('cookie-parser');

// Connect to database
connectDB().then(() => require('./services/autoAbsent').startAutoAbsentScheduler());

const app = express();

// Body parser
app.use(express.json());

// Cookie parser
app.use(cookieParser());

// Enable CORS
const allowedOrigins = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:5174',
  'http://127.0.0.1:5174'
];
app.use(cors({
  origin: function (origin, callback) {
    if (!origin || allowedOrigins.indexOf(origin) !== -1) {
      callback(null, true);
    } else {
      callback(null, origin); // Allow dev origins flexibly
    }
  },
  credentials: true
}));

// Make uploads folder static
app.use('/uploads', express.static('uploads'));

// Routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/students', require('./routes/studentRoutes'));
app.use('/api/attendance', require('./routes/attendanceRoutes'));
app.use('/api/face', require('./routes/faceRoutes'));
app.use('/api/settings', require('./routes/settingsRoutes'));
app.use('/api/holidays', require('./routes/holidayRoutes'));
app.use('/api/portal', require('./routes/portalRoutes'));
app.use('/api/manage', require('./routes/managementRoutes'));

app.get('/', (req, res) => {
  res.send('API is running...');
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, console.log(`Server running on port ${PORT}`));
