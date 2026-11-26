import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';

export default function AdminReport() {
  const { call } = useAuth();
  const now = new Date();
  const [month, setMonth] = useState(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`);
  const [report, setReport] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setError('');
    call(`/admin/report?month=${month}`).then(setReport).catch((e) => setError(e.message));
  }, [month]); // eslint-disable-line

  return (
    <>
      <h2>Monthly report</h2>
      <label>Month<input type="month" value={month} onChange={(e) => setMonth(e.target.value)} /></label>
      {error && <p className="error">{error}</p>}
      {report && (
        <>
          <div className="stats">
            <div className="card"><b>{report.summary.total}</b><span>Appointments</span></div>
            <div className="card"><b>{report.summary.cancelled}</b><span>Cancelled</span></div>
            <div className="card"><b>{report.summary.cancellationRate}%</b><span>Cancellation rate</span></div>
          </div>
          <table>
            <thead><tr><th>Doctor</th><th>Specialisation</th><th>Total</th><th>Booked</th><th>Completed</th><th>Cancelled</th><th>Cancel rate</th></tr></thead>
            <tbody>
              {report.perDoctor.map((d) => (
                <tr key={d.doctorId}>
                  <td>Dr. {d.doctorName}</td><td>{d.specialization}</td><td>{d.total}</td><td>{d.booked}</td><td>{d.completed}</td><td>{d.cancelled}</td><td>{d.cancellationRate}%</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!report.perDoctor.length && <p className="muted">No appointments in this month.</p>}
        </>
      )}
    </>
  );
}
