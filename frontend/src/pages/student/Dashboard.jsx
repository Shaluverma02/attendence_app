import React, { useContext, useState, useEffect } from 'react';
import { AuthContext } from '../../context/AuthContext';
import { Routes, Route, useNavigate } from 'react-router-dom';
import Sidebar from '../../components/Sidebar';
import StudentOverview from './Overview';
import CameraPage from './CameraPage';
import AttendanceHistory from './AttendanceHistory';
import SubjectAttendance from './SubjectAttendance';
import { TargetCalculator, LeaveRequests, Notifications, HolidayCalendar, ProfileSettings } from './PortalPages';
import { Announcements } from '../admin/ManagementPages';
import '../admin/AddStudent.css';
import api from '../../services/api';
import '../admin/AdminDashboard.css';
import './StudentDashboard.css';
import { FiGrid, FiCamera, FiCheckCircle, FiCalendar, FiPieChart, FiSend, FiBell, FiSettings } from 'react-icons/fi';

const navItems = [
  { path: '/student', icon: <FiGrid />, label: 'Overview' },
  { path: '/student/register-face', icon: <FiCamera />, label: 'Face Registration' },
  { path: '/student/mark-attendance', icon: <FiCheckCircle />, label: 'Mark Attendance' },
  { path: '/student/my-attendance', icon: <FiCalendar />, label: 'Daily Attendance' },
  { path: '/student/subject-attendance', icon: <FiCalendar />, label: 'Subject Attendance' },
  { path: '/student/target', icon: <FiPieChart />, label: 'Attendance Target' },
  { path: '/student/leaves', icon: <FiSend />, label: 'Leave Requests' },
  { path: '/student/notifications', icon: <FiBell />, label: 'Notifications' },
  { path: '/student/announcements', icon: <FiBell />, label: 'Announcements' },
  { path: '/student/holidays', icon: <FiCalendar />, label: 'Holiday Calendar' },
  { path: '/student/settings', icon: <FiSettings />, label: 'Profile Settings' },
];

// ---- Main Student Dashboard ----
const StudentDashboard = () => {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const [studentProfile, setStudentProfile] = useState(user?.studentProfile || null);

  const fetchProfile = async () => {
    try {
      const res = await api.get('/students/profile/me');
      setStudentProfile(res.data);
    } catch (err) {
      console.warn('Could not fetch student profile:', err);
    }
  };

  useEffect(() => {
    if (user?.studentProfile) {
      setStudentProfile(user.studentProfile);
    } else if (user) {
      fetchProfile();
    }
  }, [user]);

  const handleLogout = async () => { await logout(); navigate('/', { replace: true }); };

  return (
    <div className="dashboard-wrapper admin-shell student-shell">
      <Sidebar
        title="Attendly"
        subtitle={studentProfile ? studentProfile.rollNumber : user?.email}
        user={user}
        navItems={navItems}
        onLogout={handleLogout}
      />
      <div className="main-content">
        <Routes>
          <Route path="/" element={<StudentOverview studentProfile={studentProfile} />} />
          <Route path="/register-face" element={<CameraPage key="register" mode="register" studentProfile={studentProfile} onProfileUpdated={fetchProfile} />} />
          <Route path="/mark-attendance" element={<CameraPage key="mark" mode="mark" studentProfile={studentProfile} />} />
          <Route path="/my-attendance" element={<AttendanceHistory />} />
          <Route path="/subject-attendance" element={<SubjectAttendance />} />
          <Route path="/target" element={<TargetCalculator />} />
          <Route path="/leaves" element={<LeaveRequests />} />
          <Route path="/notifications" element={<Notifications />} />
          <Route path="/announcements" element={<div className="student-page"><header className="overview-heading"><div><span className="overview-eyebrow">CAMPUS & CLASS NOTICES</span><h1>Announcements.</h1><p>Updates from your administrators and teachers.</p></div></header><Announcements student /></div>} />
          <Route path="/holidays" element={<HolidayCalendar />} />
          <Route path="/settings" element={<ProfileSettings />} />
        </Routes>
      </div>
    </div>
  );
};

export default StudentDashboard;
