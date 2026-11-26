import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';

function Table({ rows, showDate, onComplete, onCancel }) {
  if (!rows.length) return <p className="muted">Nothing here.</p>;
  return (
    <table>
      <thead><tr>{showDate && <th>Date</th>}<th>Time</th><th>Patient</th><th>Status</th><th></th></tr></thead>
      <tbody>
        {rows.map((a) => (
          <tr key={a._id}>
            {showDate && <td>{a.date}</td>}
            <td>{a.startTime}</td>
            <td>{a.patient?.name} <span className="muted">{a.patient?.email}</span></td>
            <td><span className={`status ${a.status}`}>{a.status}</span></td>
            <td>
              {a.status === 'booked' && (
                <>
                  <button className="btn small" onClick={() => onComplete(a._id)}>Mark completed</button>{' '}
                  <button className="btn small danger" onClick={() => onCancel(a._id)}>Cancel</button>
                </>
              )}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default function DoctorDashboard() {
  const { call } = useAuth();
  const [data, setData] = useState({ today: [], upcoming: [] });
  const [error, setError] = useState('');

  const load = () => call('/appointments/doctor/dashboard').then(setData).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []); // eslint-disable-line

  const act = (action) => async (id) => {
    try { await call(`/appointments/${id}/${action}`, { method: 'PATCH' }); load(); } catch (e) { setError(e.message); }
  };

  return (
    <>
      <h2>Doctor dashboard</h2>
      {error && <p className="error">{error}</p>}
      <h3>Today ({data.date})</h3>
      <Table rows={data.today} onComplete={act('complete')} onCancel={act('cancel')} />
      <h3>Upcoming</h3>
      <Table rows={data.upcoming} showDate onComplete={act('complete')} onCancel={act('cancel')} />
    </>
  );
}
