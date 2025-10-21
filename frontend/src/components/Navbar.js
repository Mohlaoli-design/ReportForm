import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from './AuthContext';
import './Navbar.css';

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="navbar">
      <div className="navbar-brand">
        <Link to="/">LUCT Reporting</Link>
      </div>
      <div className="navbar-links">
        {user ? (
          <>
            <Link to="/dashboard">Dashboard</Link>
            {(user.role === 'lecturer' || user.role === 'student') && <Link to="/report">Submit Report</Link>}
            <Link to="/reports">View Reports</Link>
            <Link to="/monitoring">Monitoring</Link>
            {(user.role === 'program_leader' || user.role === 'principal_lecturer') && <Link to="/courses">Courses</Link>}
            {(user.role === 'program_leader' || user.role === 'principal_lecturer') && <Link to="/lectures">Lectures</Link>}
          </>
        ) : (
          <>
            <Link to="/login">Login</Link>
            <Link to="/register">Register</Link>
          </>
        )}
      </div>
      {user && (
        <div className="user-section">
          <span>Welcome, {user.username} ({user.role})</span>
          <button onClick={handleLogout} className="logout-btn">Logout</button>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
