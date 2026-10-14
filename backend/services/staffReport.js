const Student=require('../models/Student');const Attendance=require('../models/Attendance');const Holiday=require('../models/Holiday');
const {classFilter,fail}=require('./staffScope');const {attendanceDay}=require('../utils/attendanceTime');const {buildRangeAttendance}=require('../utils/monthlyAttendance');const {markAutomaticAbsences}=require('./autoAbsent');
const valid=value=>typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&!Number.isNaN(new Date(value).getTime())&&new Date(value).toISOString().slice(0,10)===value;
module.exports=async(user,query)=>{
  const today=attendanceDay().date;const from=query.startDate||`${today.slice(0,7)}-01`;const to=query.endDate||today;
  if(!valid(from)||!valid(to)||from>to||to>today||new Date(to)-new Date(from)>365*86400000)fail('Choose valid dates up to today, spanning at most 366 days.');
  const filter=await classFilter(user,query.classId);if(query.branch)filter.branch=query.branch;
  await markAutomaticAbsences();
  const students=await Student.find(filter).select('_id userId rollNumber branch classId').populate('userId','name').populate('classId','name section').lean();
  const [records,holidays]=await Promise.all([Attendance.find({studentId:{$in:students.map(item=>item._id)},date:{$gte:new Date(`${from}T00:00:00+05:30`),$lt:new Date(new Date(`${to}T00:00:00+05:30`).getTime()+86400000)}}).select('studentId date status updatedAt').lean(),Holiday.find({date:{$gte:from,$lte:to}}).lean()]);
  const report=buildRangeAttendance(from,to,students,records,holidays);
  const map=new Map(students.map(student=>[String(student._id),student]));report.rows=report.rows.map(row=>({...row,className:map.get(String(row.id)).classId?`${map.get(String(row.id)).classId.name} / ${map.get(String(row.id)).classId.section}`:'Unassigned'}));
  report.trends=report.dates.map((date,index)=>{const counts={P:0,A:0,L:0,H:0,'-':0};for(const row of report.rows)counts[row.attendance[index]]++;const marked=counts.P+counts.A+counts.L;return {date,present:counts.P,absent:counts.A,leave:counts.L,holiday:Boolean(report.holidayReasons[date]),unmarked:counts['-'],percentage:marked?Number((counts.P/marked*100).toFixed(1)):null};});
  return report;
};
