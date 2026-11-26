const express = require('express');
const DoctorProfile = require('../models/DoctorProfile');
const Appointment = require('../models/Appointment');
const User = require('../models/User');
const { protect, requireRole } = require('../middleware/auth');
const { generateSlots, isPast, isValidDate, isValidTime } = require('../utils/slots');
const asyncHandler = require('../utils/asyncHandler');

const router = express.Router();
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Search doctors: ?q=name&specialization=cardio
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { q, specialization } = req.query;
    const filter = {};
    if (specialization) filter.specialization = new RegExp(escapeRegex(specialization), 'i');
    if (q) {
      const users = await User.find({ role: 'doctor', name: new RegExp(escapeRegex(q), 'i') }).select('_id');
      filter.user = { $in: users.map((u) => u._id) };
    }
    const doctors = await DoctorProfile.find(filter).populate('user', 'name email');
    res.json(doctors);
  })
);

// Doctor: own profile
router.get(
  '/me',
  protect,
  requireRole('doctor'),
  asyncHandler(async (req, res) => {
    const profile = await DoctorProfile.findOne({ user: req.user._id }).populate('user', 'name email');
    res.json(profile);
  })
);

router.put(
  '/me',
  protect,
  requireRole('doctor'),
  asyncHandler(async (req, res) => {
    const { specialization, bio, fee, availability } = req.body;
    if (availability) {
      for (const a of availability) {
        if (!(a.dayOfWeek >= 0 && a.dayOfWeek <= 6) || !isValidTime(a.startTime) || !isValidTime(a.endTime) || a.startTime >= a.endTime)
          return res.status(400).json({ message: 'Invalid availability entry' });
      }
    }
    const profile = await DoctorProfile.findOneAndUpdate(
      { user: req.user._id },
      { $set: { ...(specialization && { specialization }), ...(bio !== undefined && { bio }), ...(fee !== undefined && { fee }), ...(availability && { availability }) } },
      { new: true, upsert: true, runValidators: true }
    ).populate('user', 'name email');
    res.json(profile);
  })
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const profile = await DoctorProfile.findById(req.params.id).populate('user', 'name email');
    if (!profile) return res.status(404).json({ message: 'Doctor not found' });
    res.json(profile);
  })
);

// Slots for a date: [{ time, available }]
router.get(
  '/:id/slots',
  asyncHandler(async (req, res) => {
    const { date } = req.query;
    if (!isValidDate(date)) return res.status(400).json({ message: 'date must be YYYY-MM-DD' });
    const profile = await DoctorProfile.findById(req.params.id);
    if (!profile) return res.status(404).json({ message: 'Doctor not found' });
    const booked = await Appointment.find({ doctor: profile._id, date, status: 'booked' }).select('startTime');
    const taken = new Set(booked.map((b) => b.startTime));
    const slots = generateSlots(profile, date).map((time) => ({ time, available: !taken.has(time) && !isPast(date, time) }));
    res.json({ date, slots });
  })
);

module.exports = router;
