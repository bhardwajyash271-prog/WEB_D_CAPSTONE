const toMin = (t) => {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
};
const toStr = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

const isValidDate = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d || '') && !isNaN(new Date(d + 'T00:00:00Z'));
const isValidTime = (t) => /^([01]\d|2[0-3]):[0-5]\d$/.test(t || '');
const dayOfWeek = (date) => new Date(date + 'T00:00:00Z').getUTCDay(); // 0 = Sunday

// All slot start times a doctor offers on a given date (from weekly availability)
function generateSlots(profile, date) {
  const dow = dayOfWeek(date);
  const out = [];
  profile.availability
    .filter((a) => a.dayOfWeek === dow)
    .forEach((a) => {
      const step = a.slotDuration || 30;
      for (let s = toMin(a.startTime); s + step <= toMin(a.endTime); s += step) out.push(toStr(s));
    });
  return [...new Set(out)].sort();
}

const isPast = (date, time) => new Date(`${date}T${time}:00`) < new Date();

function todayString() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

module.exports = { generateSlots, isPast, isValidDate, isValidTime, todayString };
