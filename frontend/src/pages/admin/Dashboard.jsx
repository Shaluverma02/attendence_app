import React, { useContext } from 'react';
import { AuthContext } from '../../context/AuthContext';
import { Routes, Route, useNavigate } from 'react-router-dom';
import Sidebar from '../../components/Sidebar';

import MonthlyAttendance from './MonthlyAttendance';
import Overview from './Overview';
import LeaveReviews from './LeaveReviews';
import { ClassManagement,TeacherManagement,Announcements,BulkAttendance,AuditHistory,AttendanceReports } from './ManagementPages';
import '../student/PortalPages.css';
import AdminPage from './AdminPage';
import StudentList from './StudentList';
import BulkImport from './BulkImport';
import AttendanceRecords from './AttendanceRecords';
import DefaultersList from './Watchlist';
import SettingsManager from './SettingsManager';
import VerificationLogs from './ActivityLogs';

import AddStudent from './AddStudent';
import './AdminDashboard.css';
import { FiGrid, FiUsers, FiUpload, FiUserPlus, FiCalendar, FiClipboard, FiAlertTriangle, FiSettings, FiShield } from 'react-icons/fi';

const navItems = [
  { path: '/admin', icon: <FiGrid />, label: 'Overview' },
  { path: '/admin/monthly-attendance', icon: <FiCalendar />, label: 'Attendance Sheet' },
  { path: '/admin/students', icon: <FiUsers />, label: 'Students' },
  { path: '/admin/add-student', icon: <FiUserPlus />, label: 'Add Student' },
  { path: '/admin/bulk-import', icon: <FiUpload />, label: 'Bulk Import' },
  { path: '/admin/attendance', icon: <FiClipboard />, label: 'Attendance Records' },
  { path: '/admin/leaves', icon: <FiClipboard />, label: 'Leave Requests' },
  { path: '/admin/defaulters', icon: <FiAlertTriangle />, label: 'Defaulters' },
  { path: '/admin/settings', icon: <FiSettings />, label: 'Settings & Rules' },
  { path: '/admin/logs', icon: <FiShield />, label: 'Verification Logs' },
  { path: '/admin/classes', icon: <FiUsers />, label: 'Classes & Sections' },
  { path: '/admin/teachers', icon: <FiUserPlus />, label: 'Teacher Accounts' },
  { path: '/admin/announcements', icon: <FiClipboard />, label: 'Announcements' },
  { path: '/admin/bulk-attendance', icon: <FiClipboard />, label: 'Bulk Attendance' },
  { path: '/admin/reports', icon: <FiCalendar />, label: 'Reports & Trends' },
  { path: '/admin/audit', icon: <FiShield />, label: 'Audit History' },
];

const AdminDashboard = () => {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const handleLogout = async () => { await logout(); navigate('/', { replace: true }); };

  return (
    <div className="dashboard-wrapper admin-shell">
      <Sidebar
        title="Attendly"
        subtitle="ADMIN WORKSPACE"
        user={user}
        navItems={navItems}
        onLogout={handleLogout}
      />
      <div className="main-content">
        <Routes>
          <Route path="/classes" element={<AdminPage title="Classes & sections" subtitle="Organize students and assign teachers." icon={FiUsers}><ClassManagement /></AdminPage>} />
          <Route path="/teachers" element={<AdminPage title="Teacher accounts" subtitle="Create staff accounts and grant assigned-class access." icon={FiUserPlus}><TeacherManagement /></AdminPage>} />
          <Route path="/announcements" element={<AdminPage title="Announcements" subtitle="Publish notices to all students or a selected class." icon={FiClipboard}><Announcements /></AdminPage>} />
          <Route path="/bulk-attendance" element={<AdminPage title="Bulk attendance" subtitle="Correct multiple records with a documented reason." icon={FiClipboard}><BulkAttendance /></AdminPage>} />
          <Route path="/reports" element={<AdminPage title="Reports & trends" subtitle="Explore daily, weekly and monthly trends. Export PDF and Excel." icon={FiCalendar}><AttendanceReports /></AdminPage>} />
          <Route path="/audit" element={<AdminPage title="Audit history" subtitle="Track who changed attendance, holidays and class assignments." icon={FiShield}><AuditHistory /></AdminPage>} />
          <Route path="/leaves" element={<AdminPage title="Leave requests" subtitle="Review student requests with a reason." icon={FiClipboard}><LeaveReviews /></AdminPage>} />
          <Route path="/" element={<Overview />} />
          <Route path="/students" element={<AdminPage title="Students" subtitle="Manage student profiles, enrollment and face registration." icon={FiUsers}><StudentList /></AdminPage>} />
          <Route path="/bulk-import" element={<AdminPage title="Import students" subtitle="Bring your student list into Attendly with a CSV file." icon={FiUpload}><BulkImport /></AdminPage>} />
          <Route path="/add-student" element={<AddStudent />} />
          <Route path="/attendance" element={<AdminPage title="Attendance records" subtitle="Review daily records, mark leave and correct attendance." icon={FiClipboard}><AttendanceRecords /></AdminPage>} />
          <Route path="/monthly-attendance" element={<AdminPage title="Attendance sheet" subtitle="Daily attendance, date ranges, percentages and holidays." icon={FiCalendar}><MonthlyAttendance /></AdminPage>} />
          <Route path="/defaulters" element={<AdminPage title="Attendance watchlist" subtitle="Find students who need help meeting the attendance target." icon={FiAlertTriangle}><DefaultersList /></AdminPage>} />
          <Route path="/settings" element={<AdminPage title="Settings & rules" subtitle="Manage campus location, attendance timing and your percentage target." icon={FiSettings}><SettingsManager /></AdminPage>} />
          <Route path="/logs" element={<AdminPage title="Verification activity" subtitle="Review face verification attempts and matching results." icon={FiShield}><VerificationLogs /></AdminPage>} />
        </Routes>
      </div>
    </div>
  );
};

export default AdminDashboard;
