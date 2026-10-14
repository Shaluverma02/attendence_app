const { isSunday } = require('./holidays');
const indiaDate = (date) => new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit',
}).format(new Date(date));

function buildMonthlyAttendance(month, students, records) {
  const [year, monthNumber] = month.split('-').map(Number);
  const days = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
  return { month, ...buildRangeAttendance(`${month}-01`, `${month}-${days}`, students, records) };
}

function buildRangeAttendance(startDate, endDate, students, records, holidays = []) {
  const reasons = Object.fromEntries(holidays.map(holiday => [holiday.date, holiday.reason]));
  const dates = [];
  for (let day = new Date(`${startDate}T00:00:00Z`); day <= new Date(`${endDate}T00:00:00Z`); day = new Date(day.getTime() + 86400000)) dates.push(day.toISOString().slice(0, 10));
  const cells = new Map();
  // Most recently updated record wins if multiple records exist for one day.
  const sorted = [...records].sort((a, b) => new Date(a.updatedAt || a.date) - new Date(b.updatedAt || b.date));
  for (const record of sorted) {
    const date = indiaDate(record.date);
    if (date < startDate || date > endDate) continue;
    const status = { Present: 'P', Late: 'P', Absent: 'A', Leave: 'L' }[record.status];
    if (status) cells.set(`${record.studentId}:${date}`, status);
  }
  const rows = students.map(student => {
    const attendance = dates.map(date => isSunday(date) || reasons[date] ? 'H' : cells.get(`${student._id}:${date}`) || '-');
    const totalPresent = attendance.filter(value => value === 'P').length;
    const markedDays = attendance.filter(value => ['P', 'A', 'L'].includes(value)).length;
    return {
      id: student._id, name: student.userId?.name || 'Unknown', rollNumber: student.rollNumber,
      branch: student.branch, attendance,
      totalPresent,
      percentage: markedDays ? Number((totalPresent / markedDays * 100).toFixed(1)) : null,
      totalAbsent: attendance.filter(value => value === 'A').length,
      totalLeave: attendance.filter(value => value === 'L').length,
    };
  }).sort((a, b) => a.rollNumber.localeCompare(b.rollNumber, undefined, { numeric: true }));
  for (const date of dates) if (isSunday(date) && !reasons[date]) reasons[date] = 'Sunday holiday';
  return { startDate, endDate, dates, days: dates.length, rows, holidayReasons: reasons };
}

module.exports = { buildMonthlyAttendance, buildRangeAttendance };
