const express = require('express');
const Appointment = require('../models/Appointment');
const DoctorProfile = require('../models/DoctorProfile');
const User = require('../models/User');
const { protect, requireRole } = require('../middleware/auth');
const asyncHandler = require('../utils/asyncHandler');

const router = express.Router();
router.use(protect, requireRole('admin'));

// Monthly report: GET /api/admin/report?month=2026-11
router.get(
  '/report',
  asyncHandler(async (req, res) => {
    const now = new Date();
    const month = req.query.month || `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) return res.status(400).json({ message: 'month must be YYYY-MM' });
    const [y, m] = month.split('-').map(Number);
    const start = `${month}-01`;
    const next = m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, '0')}-01`;
    const count = (status) => ({ $sum: { $cond: [{ $eq: ['$status', status] }, 1, 0] } });

    const perDoctor = await Appointment.aggregate([
      { $match: { date: { $gte: start, $lt: next } } },
      { $group: { _id: '$doctor', total: { $sum: 1 }, booked: count('booked'), completed: count('completed'), cancelled: count('cancelled') } },
      { $lookup: { from: DoctorProfile.collection.name, localField: '_id', foreignField: '_id', as: 'profile' } },
      { $unwind: '$profile' },
      { $lookup: { from: User.collection.name, localField: 'profile.user', foreignField: '_id', as: 'user' } },
      { $unwind: '$user' },
      {
        $project: {
          _id: 0,
          doctorId: '$_id',
          doctorName: '$user.name',
          specialization: '$profile.specialization',
          total: 1,
          booked: 1,
          completed: 1,
          cancelled: 1,
          cancellationRate: { $round: [{ $multiply: [{ $divide: ['$cancelled', '$total'] }, 100] }, 1] },
        },
      },
      { $sort: { total: -1, doctorName: 1 } },
    ]);

    const total = perDoctor.reduce((s, d) => s + d.total, 0);
    const cancelled = perDoctor.reduce((s, d) => s + d.cancelled, 0);
    res.json({
      month,
      summary: { total, cancelled, cancellationRate: total ? Math.round((cancelled / total) * 1000) / 10 : 0 },
      perDoctor,
    });
  })
);

router.get(
  '/users',
  asyncHandler(async (req, res) => {
    res.json(await User.find().sort({ createdAt: -1 }));
  })
);

module.exports = router;
