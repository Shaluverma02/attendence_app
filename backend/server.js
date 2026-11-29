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
  'http://127.0.0.1:5174',
  // Production: Vercel frontend URL (set FRONTEND_URL env var in Render dashboard)
  process.env.FRONTEND_URL,
].filter(Boolean);

app.use(cors({
  origin: function (origin, callback) {
    // Allow requests with no origin (mobile apps, curl, Postman)
    if (!origin) return callback(null, true);
    if (allowedOrigins.some(o => origin.startsWith(o))) {
      return callback(null, true);
    }
    // In development, allow all origins
    if (process.env.NODE_ENV !== 'production') {
      return callback(null, true);
    }
    return callback(new Error(`CORS: Origin ${origin} not allowed`));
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
app.use('/api/subject-attendance', require('./routes/subjectAttendanceRoutes'));
app.use('/api/biometric', require('./routes/biometricRoutes'));

// Standalone Biometric Machine ADMS / eSSL Push Endpoints
const biometricController = require('./controllers/biometricController');
app.get('/iclock/cdata', biometricController.handleZkAdmsHandshake);
app.post('/iclock/cdata', express.text({ type: '*/*' }), biometricController.handleZkAdmsDataUpload);

app.get('/', (req, res) => {
  res.send('API is running...');
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, console.log(`Server running on port ${PORT}`));
