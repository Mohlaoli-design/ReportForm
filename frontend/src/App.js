import { Navigate, Route, BrowserRouter as Router, Routes } from 'react-router-dom';
import './App.css';
import { useAuth } from './components/AuthContext';
import LecturerDashboard from './components/LecturerDashboard';
import LoginForm from './components/LoginForm';
import Navbar from './components/Navbar';
import PrincipalLecturerDashboard from './components/PrincipalLecturerDashboard';
import ProgramLeaderDashboard from './components/ProgramLeader/ProgramLeaderDashboard';
import RegisterForm from './components/RegisterForm';
import StudentDashboard from './components/Student/StudentDashboard';

function App() {
  const { user, loading } = useAuth();

  if (loading) {
    return <div className="loading">Loading...</div>;
  }

  return (
    <Router>
      <div className="App">
        <Navbar />
        <main className="main-content">
          <Routes>
            <Route path="/login" element={!user ? <LoginForm /> : <Navigate to="/dashboard" />} />
            <Route path="/register" element={!user ? <RegisterForm /> : <Navigate to="/dashboard" />} />
            <Route path="/dashboard" element={
              user ? (
                user.role === 'program_leader' ? <ProgramLeaderDashboard /> :
                user.role === 'student' ? <StudentDashboard /> :
                user.role === 'lecturer' ? <LecturerDashboard /> :
                user.role === 'principal_lecturer' ? <PrincipalLecturerDashboard /> :
                <LecturerDashboard />
              ) : <Navigate to="/login" />
            } />
            <Route path="/" element={<Navigate to={user ? "/dashboard" : "/login"} />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

export default App;
