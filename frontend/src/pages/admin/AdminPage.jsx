import { Link } from 'react-router-dom';
import { FiArrowLeft } from 'react-icons/fi';
import { useContext } from 'react';
import { AuthContext } from '../../context/AuthContext';
export default function AdminPage({ title, subtitle, icon: Icon, children }) {
  const { user } = useContext(AuthContext);
  const teacher = user?.role === 'teacher';
  return <div className="admin-management-page"><Link to={teacher ? '/teacher' : '/admin'} className="create-back"><FiArrowLeft /> Back to overview</Link><header className="overview-heading"><div><span className="overview-eyebrow">{teacher ? 'TEACHER WORKSPACE' : 'ADMIN WORKSPACE'}</span><h1>{title}<span className="greeting-dot">.</span></h1><p>{subtitle}</p></div>{Icon && <span className="create-heading-icon"><Icon /></span>}</header>{children}</div>;
}
