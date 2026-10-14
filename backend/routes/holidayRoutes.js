const router = require('express').Router();
const Holiday = require('../models/Holiday');
const audit = require('../services/audit');
const { protect, admin } = require('../middleware/authMiddleware');
router.use(protect, admin);
router.get('/', async (req, res) => {
  try { res.json(await Holiday.find().sort({ date: -1 }).lean()); }
  catch (error) { res.status(500).json({ message: error.message }); }
});
router.post('/', async (req, res) => {
  const { date, reason } = req.body;
  const parsed = typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date) ? new Date(`${date}T00:00:00Z`) : new Date(NaN);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date || Number(date.slice(0, 4)) < 1900 || typeof reason !== 'string' || !reason.trim() || reason.trim().length > 500) {
    return res.status(400).json({ message: 'A valid holiday date and reason (1–500 characters) are required.' });
  }
  try {
    const previous = await Holiday.findOne({ date }).lean();
    const holiday = await Holiday.findOneAndUpdate({ date }, { $set: { reason: reason.trim(), markedBy: req.user._id } }, { upsert: true, new: true, runValidators: true });
    await audit(req.user._id, previous ? 'HOLIDAY_UPDATED' : 'HOLIDAY_CREATED', 'Holiday', holiday._id, reason.trim(), previous, holiday.toObject());
    res.json(holiday);
  } catch (error) { res.status(500).json({ message: error.message }); }
});
router.delete('/:id', async (req, res) => {
  try {
    const holiday = await Holiday.findByIdAndDelete(req.params.id);
    if (!holiday) return res.status(404).json({ message: 'Holiday not found' });
    await audit(req.user._id, 'HOLIDAY_REMOVED', 'Holiday', holiday._id, 'Holiday removed', holiday.toObject(), null);
    res.json({ message: 'Holiday removed' });
  } catch (error) { res.status(400).json({ message: 'Could not remove holiday' }); }
});
module.exports = router;
