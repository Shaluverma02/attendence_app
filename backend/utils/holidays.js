// Date-only input is an IST calendar date, independent of the server timezone.
const isSunday = date => new Date(`${date}T00:00:00Z`).getUTCDay() === 0;
module.exports = { isSunday };
