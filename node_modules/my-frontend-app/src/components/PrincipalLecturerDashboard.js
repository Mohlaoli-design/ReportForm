import { useState } from 'react';
import Classes from './Classes';
import Courses from './Courses';
import './Dashboard.css';
import FeedbackForm from './FeedbackForm';
import Monitoring from './Monitoring';
import ReportsList from './ReportsList';
import Sidebar from './Sidebar';

const PrincipalLecturerDashboard = () => {
  const [activeSection, setActiveSection] = useState('overview');

  const renderContent = () => {
    switch (activeSection) {
      case 'courses':
        return <Courses />;
      case 'reports':
        return <ReportsList />;
      case 'monitoring':
        return <Monitoring />;
      case 'rating':
        return <FeedbackForm />;
      case 'classes':
        return <Classes />;
      default:
        return (
          <div className="role-content">
            <h3>Principal Lecturer Dashboard</h3>
            <p>Review reports from your faculty, provide feedback, and view courses and lectures under your stream.</p>
            <div className="stats">
              <div className="stat-card">
                <h4>Reports in Faculty</h4>
                <p>0</p>
              </div>
            </div>
          </div>
        );
    }
  };

  return (
    <div className="dashboard">
      <Sidebar activeSection={activeSection} onSectionChange={setActiveSection} />
      <div className="main-content">
        <h2>Principal Lecturer Dashboard</h2>
        {renderContent()}
      </div>
    </div>
  );
};

export default PrincipalLecturerDashboard;
