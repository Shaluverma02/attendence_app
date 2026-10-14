function attendanceTarget(present, marked, target) {
  const percentage = marked ? present / marked * 100 : null;
  const daysNeeded = !marked ? null : percentage >= target ? 0 : target === 100 ? null : Math.max(0, Math.ceil((target * marked - 100 * present) / (100 - target) - 1e-10));
  return { present, marked, target, percentage: percentage === null ? null : Number(percentage.toFixed(1)), daysNeeded, achievable: !marked || target < 100 || present === marked };
}
module.exports = { attendanceTarget };
