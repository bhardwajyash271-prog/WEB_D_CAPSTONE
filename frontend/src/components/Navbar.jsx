import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function Navbar() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  return (
    <header className="navbar">
      <Link to="/" className="brand">🩺 DocBook</Link>
      <nav>
        {user?.role === 'patient' && (
          <>
            <Link to="/doctors">Find Doctors</Link>
            <Link to="/appointments">My Appointments</Link>
          </>
        )}
        {user?.role === 'doctor' && (
          <>
            <Link to="/dashboard">Dashboard</Link>
            <Link to="/profile">My Profile</Link>
          </>
        )}
        {user?.role === 'admin' && <Link to="/admin">Monthly Report</Link>}
        {user ? (
          <>
            <span className="muted">{user.name} ({user.role})</span>
            <button className="btn small" onClick={() => { logout(); nav('/login'); }}>Logout</button>
          </>
        ) : (
          <>
            <Link to="/login">Login</Link>
            <Link to="/register">Register</Link>
          </>
        )}
      </nav>
    </header>
  );
}
