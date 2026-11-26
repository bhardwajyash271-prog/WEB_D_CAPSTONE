import { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { todayStr } from '../api.js';

export default function DoctorDetail() {
  const { id } = useParams();
  const [sp] = useSearchParams();
  const rescheduleId = sp.get('reschedule');
  const { call } = useAuth();
  const nav = useNavigate();
  const [doc, setDoc] = useState(null);
  const [date, setDate] = useState(todayStr());
  const [slots, setSlots] = useState([]);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    call(`/doctors/${id}`).then(setDoc).catch((e) => setError(e.message));
  }, [id]); // eslint-disable-line

  const loadSlots = () =>
    call(`/doctors/${id}/slots?date=${date}`).then((d) => setSlots(d.slots)).catch((e) => setError(e.message));
  useEffect(() => { loadSlots(); }, [id, date]); // eslint-disable-line

  const choose = async (time) => {
    setError(''); setMsg('');
    try {
      if (rescheduleId) {
        await call(`/appointments/${rescheduleId}/reschedule`, { method: 'PATCH', body: { date, startTime: time } });
        nav('/appointments');
      } else {
        await call('/appointments', { method: 'POST', body: { doctorId: id, date, startTime: time } });
        setMsg(`Booked for ${date} at ${time}`);
        loadSlots();
      }
    } catch (e) {
      setError(e.message);
      loadSlots();
    }
  };

  if (!doc) return <p>{error || 'Loading…'}</p>;
  return (
    <>
      <div className="card">
        <h2>Dr. {doc.user?.name}</h2>
        <p className="tag">{doc.specialization}</p>
        <p className="muted">{doc.bio}</p>
        {doc.fee > 0 && <p>Fee: ₹{doc.fee}</p>}
      </div>
      <h3>{rescheduleId ? 'Pick a new slot' : 'Book a slot'}</h3>
      <label>Date<input type="date" min={todayStr()} value={date} onChange={(e) => setDate(e.target.value)} /></label>
      {msg && <p className="success">{msg}</p>}
      {error && <p className="error">{error}</p>}
      <div className="slots">
        {slots.map((s) => (
          <button key={s.time} className="slot" disabled={!s.available} onClick={() => choose(s.time)}>{s.time}</button>
        ))}
        {!slots.length && <p className="muted">Doctor is not available on this day.</p>}
      </div>
    </>
  );
}
