import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export default function DoctorProfilePage() {
  const { call } = useAuth();
  const [form, setForm] = useState(null);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    call('/doctors/me')
      .then((p) => setForm({ specialization: p.specialization, bio: p.bio, fee: p.fee, availability: p.availability }))
      .catch((e) => setError(e.message));
  }, []); // eslint-disable-line

  if (!form) return <p>{error || 'Loading…'}</p>;
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const setAv = (i, k, v) => setForm({ ...form, availability: form.availability.map((a, idx) => (idx === i ? { ...a, [k]: v } : a)) });
  const addAv = () => setForm({ ...form, availability: [...form.availability, { dayOfWeek: 1, startTime: '09:00', endTime: '17:00', slotDuration: 30 }] });
  const rmAv = (i) => setForm({ ...form, availability: form.availability.filter((_, idx) => idx !== i) });

  const save = async (e) => {
    e.preventDefault(); setMsg(''); setError('');
    try {
      await call('/doctors/me', { method: 'PUT', body: { ...form, fee: Number(form.fee) || 0 } });
      setMsg('Profile saved');
    } catch (err) { setError(err.message); }
  };

  return (
    <form className="card" onSubmit={save}>
      <h2>My profile</h2>
      {msg && <p className="success">{msg}</p>}
      {error && <p className="error">{error}</p>}
      <label>Specialisation<input value={form.specialization} onChange={set('specialization')} required /></label>
      <label>Bio<textarea rows={3} value={form.bio} onChange={set('bio')} /></label>
      <label>Consultation fee (₹)<input type="number" min="0" value={form.fee} onChange={set('fee')} /></label>

      <h3>Weekly availability</h3>
      {form.availability.map((a, i) => (
        <div className="row" key={i}>
          <select value={a.dayOfWeek} onChange={(e) => setAv(i, 'dayOfWeek', Number(e.target.value))}>
            {DAYS.map((d, idx) => <option key={d} value={idx}>{d}</option>)}
          </select>
          <input type="time" value={a.startTime} onChange={(e) => setAv(i, 'startTime', e.target.value)} />
          <input type="time" value={a.endTime} onChange={(e) => setAv(i, 'endTime', e.target.value)} />
          <select value={a.slotDuration} onChange={(e) => setAv(i, 'slotDuration', Number(e.target.value))}>
            {[15, 20, 30, 45, 60].map((m) => <option key={m} value={m}>{m} min</option>)}
          </select>
          <button type="button" className="btn small danger" onClick={() => rmAv(i)}>✕</button>
        </div>
      ))}
      <p><button type="button" className="btn small" onClick={addAv}>+ Add time block</button></p>
      <button className="btn">Save profile</button>
    </form>
  );
}
