import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function Doctors() {
  const { call } = useAuth();
  const [q, setQ] = useState('');
  const [specialization, setSpec] = useState('');
  const [doctors, setDoctors] = useState([]);
  const [error, setError] = useState('');

  const search = () => {
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (specialization) params.set('specialization', specialization);
    call(`/doctors?${params}`).then(setDoctors).catch((e) => setError(e.message));
  };
  useEffect(() => { search(); }, []); // eslint-disable-line

  return (
    <>
      <h2>Find a doctor</h2>
      <form className="row" onSubmit={(e) => { e.preventDefault(); search(); }}>
        <input placeholder="Doctor name" value={q} onChange={(e) => setQ(e.target.value)} />
        <input placeholder="Specialisation (e.g. cardiology)" value={specialization} onChange={(e) => setSpec(e.target.value)} />
        <button className="btn">Search</button>
      </form>
      {error && <p className="error">{error}</p>}
      <div className="grid">
        {doctors.map((d) => (
          <div className="card" key={d._id}>
            <h3>Dr. {d.user?.name}</h3>
            <p className="tag">{d.specialization}</p>
            <p className="muted">{d.bio || 'No bio provided.'}</p>
            {d.fee > 0 && <p>Fee: ₹{d.fee}</p>}
            <Link className="btn" to={`/doctors/${d._id}`}>View slots</Link>
          </div>
        ))}
        {!doctors.length && <p className="muted">No doctors found.</p>}
      </div>
    </>
  );
}
