import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function MyAppointments() {
  const { call } = useAuth();
  const [list, setList] = useState([]);
  const [error, setError] = useState('');

  const load = () => call('/appointments/mine').then(setList).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []); // eslint-disable-line

  const cancel = async (id) => {
    if (!window.confirm('Cancel this appointment?')) return;
    try { await call(`/appointments/${id}/cancel`, { method: 'PATCH' }); load(); } catch (e) { setError(e.message); }
  };

  return (
    <>
      <h2>My appointments</h2>
      {error && <p className="error">{error}</p>}
      <table>
        <thead><tr><th>Doctor</th><th>Date</th><th>Time</th><th>Status</th><th></th></tr></thead>
        <tbody>
          {list.map((a) => (
            <tr key={a._id}>
              <td>Dr. {a.doctor?.user?.name} <span className="muted">({a.doctor?.specialization})</span></td>
              <td>{a.date}</td>
              <td>{a.startTime}</td>
              <td><span className={`status ${a.status}`}>{a.status}</span></td>
              <td>
                {a.status === 'booked' && (
                  <>
                    <Link className="btn small" to={`/doctors/${a.doctor._id}?reschedule=${a._id}`}>Reschedule</Link>{' '}
                    <button className="btn small danger" onClick={() => cancel(a._id)}>Cancel</button>
                  </>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {!list.length && <p className="muted">No appointments yet. <Link to="/doctors">Find a doctor</Link></p>}
    </>
  );
}
