const IST_OFFSET = 330 * 60 * 1000;

function attendanceDay(now = new Date()) {
  const local = new Date(now.getTime() + IST_OFFSET);
  const date = local.toISOString().slice(0, 10);
  const start = new Date(`${date}T00:00:00+05:30`);
  return { date, start, end: new Date(start.getTime() + 86400000), minutes: local.getUTCHours() * 60 + local.getUTCMinutes() };
}

function windowMinutes(window) {
  const valid = value => /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value || '');
  if (!valid(window?.startTime) || !valid(window?.endTime)) return null;
  const minutes = value => { const [h, m] = value.split(':').map(Number); return h * 60 + m; };
  const start = minutes(window.startTime);
  const end = minutes(window.endTime);
  return end > start ? { start, end } : null;
}

module.exports = { attendanceDay, windowMinutes };
