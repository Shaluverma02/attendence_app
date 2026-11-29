function studentAnnouncements(classId) {
  return { $and: [
    { $or: [{ audience: { $in: ['students', 'all'] } }, { audience: { $exists: false } }] },
    { $or: [{ classId: null }, ...(classId ? [{ classId }] : [])] },
  ] };
}
module.exports = { studentAnnouncements };
