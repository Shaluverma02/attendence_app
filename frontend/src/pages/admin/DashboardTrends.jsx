import { useEffect,useState } from 'react';
import { Link } from 'react-router-dom';
import { FiArrowUpRight } from 'react-icons/fi';
import api from '../../services/api';
import './ManagementPages.css';
export default function DashboardTrends(){
  const [data,setData]=useState([]),[error,setError]=useState(''),[loading,setLoading]=useState(true);
  useEffect(()=>{const controller=new AbortController();const endDate=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());const startDate=new Date(new Date(`${endDate}T00:00:00Z`).getTime()-6*86400000).toISOString().slice(0,10);api.get('/manage/reports',{params:{startDate,endDate},signal:controller.signal}).then(res=>setData(res.data.trends)).catch(()=>{if(!controller.signal.aborted)setError('Attendance trends could not be loaded. Open Reports & Trends to retry.');}).finally(()=>{if(!controller.signal.aborted)setLoading(false);});return()=>controller.abort();},[]);
  return <section className="overview-panel mb-4"><div className="panel-heading"><div><h3>Attendance this week</h3><p>Last 7 days · Percentage of marked attendance</p></div><Link to="/admin/reports" className="overview-text-link">Reports & trends <FiArrowUpRight /></Link></div>{loading?<div className="overview-loading" role="status">Loading weekly trends…</div>:error?<div className="overview-empty" role="alert">{error}</div>:<div className="dashboard-trend-grid">{data.map(point=><div key={point.date}><span>{new Date(`${point.date}T00:00:00Z`).toLocaleDateString('en-IN',{weekday:'short',day:'numeric',timeZone:'UTC'})}</span><div className="dashboard-trend-track"><div style={{height:`${point.percentage||2}%`,background:point.holiday?'#ddd6fe':point.percentage===null?'#e5e7eb':'#818cf8'}}/></div><strong>{point.holiday?'Holiday':point.percentage===null?'—':`${point.percentage}%`}</strong><small>{point.present} P · {point.absent} A · {point.leave} L</small></div>)}</div>}</section>;
}
