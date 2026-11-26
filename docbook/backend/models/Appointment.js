const mongoose = require('mongoose');

const appointmentSchema = new mongoose.Schema(
  {
    patient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    doctor: { type: mongoose.Schema.Types.ObjectId, ref: 'DoctorProfile', required: true },
    date: { type: String, required: true }, // YYYY-MM-DD
    startTime: { type: String, required: true }, // HH:mm
    status: { type: String, enum: ['booked', 'completed', 'cancelled'], default: 'booked' },
    notes: { type: String, default: '' },
  },
  { timestamps: true }
);

// Prevents double booking: only one *active* (booked) appointment per doctor/date/time.
// Cancelled slots become free again because the index only covers status "booked".
appointmentSchema.index(
  { doctor: 1, date: 1, startTime: 1 },
  { unique: true, partialFilterExpression: { status: 'booked' } }
);

module.exports = mongoose.model('Appointment', appointmentSchema);
