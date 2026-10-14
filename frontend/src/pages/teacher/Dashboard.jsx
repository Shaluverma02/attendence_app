import { useContext } from 'react';
import { Routes,Route,useNavigate } from 'react-router-dom';
import { FiUsers,FiCalendar,FiClipboard } from 'react-icons/fi';
import { AuthContext } from '../../context/AuthContext';
import Sidebar from '../../components/Sidebar';
import AdminPage from '../admin/AdminPage';
import { AssignedClasses,AttendanceReports,BulkAttendance,Announcements } from '../admin/ManagementPages';
import '../admin/AdminDashboard.css';
import '../admin/AddStudent.css';
import '../student/PortalPages.css';
const navItems=[{path:'/teacher',icon:<FiUsers/>,label:'Assigned Classes'},{path:'/teacher/reports',icon:<FiCalendar/>,label:'Attendance & Reports'},{path:'/teacher/attendance',icon:<FiClipboard/>,label:'Mark / Correct Attendance'},{path:'/teacher/announcements',icon:<FiClipboard/>,label:'Announcements'}];
export default function TeacherDashboard(){const {user,logout}=useContext(AuthContext);const navigate=useNavigate();const leave=async()=>{await logout();navigate('/',{replace:true});};return <div className="dashboard-wrapper admin-shell"><Sidebar title="Attendly" subtitle="TEACHER WORKSPACE" user={user} navItems={navItems} onLogout={leave}/><div className="main-content"><Routes><Route path="/" element={<AdminPage title={`Hello, ${user?.name?.split(' ')[0]||'Teacher'}`} subtitle="Your assigned classes and sections." icon={FiUsers}><AssignedClasses/></AdminPage>}/><Route path="/reports" element={<AdminPage title="Class attendance" subtitle="Reports and trends for your assigned students only." icon={FiCalendar}><AttendanceReports/></AdminPage>}/><Route path="/attendance" element={<AdminPage title="Class attendance corrections" subtitle="Mark or correct assigned students with a reason." icon={FiClipboard}><BulkAttendance/></AdminPage>}/><Route path="/announcements" element={<AdminPage title="Class announcements" subtitle="Publish notices to your assigned classes." icon={FiClipboard}><Announcements/></AdminPage>}/></Routes></div></div>;}
