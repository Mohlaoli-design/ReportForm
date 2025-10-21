// components/ProgramLeader/ProgramLeaderDashboard.js
import { useState } from 'react';
import Sidebar from '../Sidebar';
import PLClasses from './PLClasses';
import PLCourses from './PLCourses';
import PLLectures from './PLLectures';
import PLMonitoring from './PLMonitoring';
import PLRating from './PLRating';
import PLReports from './PLReports';
import PLUserFeedback from './PLUserFeedback';
import './ProgramLeaderDashboard.css';

function ProgramLeaderDashboard() {
  const [activeSection, setActiveSection] = useState('overview');

  const renderContent = () => {
    switch (activeSection) {
      case 'overview':
        return (
          <div className="role-content">
            <h3>Program Leader Overview</h3>
            <p>Manage courses, assign lecturers, and oversee reports.</p>
            <div className="stats">
              <div className="stat-card">
                <h4>Total Courses</h4>
                <p>0</p>
              </div>
              <div className="stat-card">
                <h4>Total Reports</h4>
                <p>0</p>
              </div>
              <div className="stat-card">
                <h4>Total Classes</h4>
                <p>0</p>
              </div>
            </div>
          </div>
        );
      case 'courses':
        return <PLCourses />;
      case 'lectures':
        return <PLLectures />;
      case 'reports':
        return <PLReports />;
      case 'monitoring':
        return <PLMonitoring />;
      case 'classes':
        return <PLClasses />;
      case 'rating':
        return <PLRating />;
      case 'feedback':
        return <PLUserFeedback />;
      default:
        return <div className="role-content"><h3>Overview</h3><p>Program Leader Overview content.</p></div>;
    }
  };

  return (
    <div className="dashboard">
      <Sidebar activeSection={activeSection} onSectionChange={setActiveSection} />
      <div className="main-content">
        <h2>Program Leader Dashboard</h2>
        {renderContent()}
      </div>
    </div>
  );
}

export default ProgramLeaderDashboard;
