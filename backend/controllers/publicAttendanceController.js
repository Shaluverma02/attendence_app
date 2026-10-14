const Student = require('../models/Student');
const Attendance = require('../models/Attendance');
const Holiday = require('../models/Holiday');
const { attendanceDay } = require('../utils/attendanceTime');
const { buildRangeAttendance } = require('../utils/monthlyAttendance');
const { markAutomaticAbsences } = require('../services/autoAbsent');

module.exports = async (req,res) => {
  res.set('Cache-Control','no-store');
  const { rollNumber } = req.body;
  const today = attendanceDay().date;
  const from = req.body.startDate || `${today.slice(0,7)}-01`;
  const to = req.body.endDate || today;
  const valid = date => typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date) && Number(date.slice(0,4)) >= 1900 && !Number.isNaN(new Date(date).getTime()) && new Date(date).toISOString().slice(0,10) === date;
  if (typeof rollNumber !== 'string' || !rollNumber.trim() || rollNumber.trim().length > 100 || !valid(from) || !valid(to) || from > to || to > today || new Date(to)-new Date(from)>365*86400000) {
    return res.status(400).json({message:'Enter a roll number and valid dates up to today (maximum 366 days).'});
  }
  try {
    const escaped = rollNumber.trim().replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
    const student = await Student.findOne({rollNumber:{$regex:`^${escaped}$`,$options:'i'}}).select('_id rollNumber').lean();
    if (!student) return res.status(404).json({message:'No student found with this roll number.'});
    await markAutomaticAbsences();
    const [records,holidays] = await Promise.all([
      Attendance.find({studentId:student._id,date:{$gte:new Date(`${from}T00:00:00+05:30`),$lt:new Date(new Date(`${to}T00:00:00+05:30`).getTime()+86400000)}}).select('studentId date status updatedAt').lean(),
      Holiday.find({date:{$gte:from,$lte:to}}).select('date reason').lean(),
    ]);
    const sheet=buildRangeAttendance(from,to,[student],records,holidays);const row=sheet.rows[0];
    // Explicit public response: no identities, personal reasons or verification data.
    res.json({rollNumber:student.rollNumber,startDate:from,endDate:to,totalPresent:row.totalPresent,totalAbsent:row.totalAbsent,totalLeave:row.totalLeave,percentage:row.percentage,days:sheet.dates.map((date,i)=>({date,status:row.attendance[i]}))});
  } catch(error) {console.error('Public attendance lookup:',error.message);res.status(500).json({message:'Attendance could not be loaded. Please retry.'});}
};
