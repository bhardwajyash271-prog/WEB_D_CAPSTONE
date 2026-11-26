const express = require('express');
const Appointment = require('../models/Appointment');
const DoctorProfile = require('../models/DoctorProfile');
const { protect, requireRole } = require('../middleware/auth');
const { generateSlots, isPast, isValidDate, isValidTime, todayString } = require('../utils/slots');
const asyncHandler = require('../utils/asyncHandler');

const router = express.Router();
router.use(protect);

// Validates that the slot is offered by the doctor and is in the future (throws 4xx errors)
async function validateSlot(doctorId, date, startTime) {
  const fail = (status, message) => Object.assign(new Error(message), { status });
  if (!isValidDate(date) || !isValidTime(startTime)) throw fail(400, 'Valid date (YYYY-MM-DD) and startTime (HH:mm) required');
  const profile = await DoctorProfile.findById(doctorId);
  if (!profile) throw fail(404, 'Doctor not found');
  if (!generateSlots(profile, date).includes(startTime)) throw fail(400, 'This slot is not offered by the doctor');
  if (isPast(date, startTime)) throw fail(400, 'Cannot book a slot in the past');
}

const handleDuplicate = (err, res, next) => {
  if (err.code === 11000) return res.status(409).json({ message: 'This slot has just been booked. Please choose another.' });
  next(err);
};

// Book
router.post(
  '/',
  requireRole('patient'),
  asyncHandler(async (req, res, next) => {
    try {
      const { doctorId, date, startTime, notes } = req.body;
      await validateSlot(doctorId, date, startTime);
      const appt = await Appointment.create({ patient: req.user._id, doctor: doctorId, date, startTime, notes });
      res.status(201).json(appt);
    } catch (err) {
      handleDuplicate(err, res, next);
    }
  })
);

// Patient: my appointments
router.get(
  '/mine',
  requireRole('patient'),
  asyncHandler(async (req, res) => {
    const list = await Appointment.find({ patient: req.user._id })
      .populate({ path: 'doctor', populate: { path: 'user', select: 'name' } })
      .sort({ date: -1, startTime: -1 });
    res.json(list);
  })
);

// Doctor dashboard: today's + upcoming
router.get(
  '/doctor/dashboard',
  requireRole('doctor'),
  asyncHandler(async (req, res) => {
    const profile = await DoctorProfile.findOne({ user: req.user._id });
    if (!profile) return res.json({ today: [], upcoming: [] });
    const today = todayString();
    const [todayList, upcoming] = await Promise.all([
      Appointment.find({ doctor: profile._id, date: today, status: { $ne: 'cancelled' } }).populate('patient', 'name email').sort({ startTime: 1 }),
      Appointment.find({ doctor: profile._id, date: { $gt: today }, status: 'booked' }).populate('patient', 'name email').sort({ date: 1, startTime: 1 }),
    ]);
    res.json({ date: today, today: todayList, upcoming });
  })
);

// Load an appointment the current user may act on (sends the error response itself and returns null if not allowed)
async function loadOwned(req, res) {
  const appt = await Appointment.findById(req.params.id).populate('doctor');
  if (!appt) {
    res.status(404).json({ message: 'Appointment not found' });
    return null;
  }
  const isPatient = String(appt.patient) === String(req.user._id);
  const isDoctor = appt.doctor && String(appt.doctor.user) === String(req.user._id);
  if (!isPatient && !isDoctor && req.user.role !== 'admin') {
    res.status(403).json({ message: 'Forbidden' });
    return null;
  }
  return { appt, isPatient, isDoctor };
}

// Cancel (patient, that doctor, or admin)
router.patch(
  '/:id/cancel',
  asyncHandler(async (req, res) => {
    const ctx = await loadOwned(req, res);
    if (!ctx) return;
    if (ctx.appt.status !== 'booked') return res.status(400).json({ message: `Cannot cancel a ${ctx.appt.status} appointment` });
    ctx.appt.status = 'cancelled';
    await ctx.appt.save();
    res.json(ctx.appt);
  })
);

// Complete (doctor only)
router.patch(
  '/:id/complete',
  requireRole('doctor'),
  asyncHandler(async (req, res) => {
    const ctx = await loadOwned(req, res);
    if (!ctx) return;
    if (!ctx.isDoctor) return res.status(403).json({ message: 'Forbidden' });
    if (ctx.appt.status !== 'booked') return res.status(400).json({ message: `Cannot complete a ${ctx.appt.status} appointment` });
    ctx.appt.status = 'completed';
    await ctx.appt.save();
    res.json(ctx.appt);
  })
);

// Reschedule (patient who owns it) -> same doctor, new slot
router.patch(
  '/:id/reschedule',
  requireRole('patient'),
  asyncHandler(async (req, res, next) => {
    try {
      const ctx = await loadOwned(req, res);
      if (!ctx) return;
      if (!ctx.isPatient) return res.status(403).json({ message: 'Forbidden' });
      if (ctx.appt.status !== 'booked') return res.status(400).json({ message: `Cannot reschedule a ${ctx.appt.status} appointment` });
      const { date, startTime } = req.body;
      await validateSlot(ctx.appt.doctor._id, date, startTime);
      ctx.appt.date = date;
      ctx.appt.startTime = startTime;
      await ctx.appt.save();
      res.json(ctx.appt);
    } catch (err) {
      handleDuplicate(err, res, next);
    }
  })
);

module.exports = router;
