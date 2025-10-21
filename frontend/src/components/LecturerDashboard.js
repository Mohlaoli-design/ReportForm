import { useState } from 'react';
import Classes from './Classes';
import './Dashboard.css';
import FeedbackForm from './FeedbackForm';
import Monitoring from './Monitoring';
import ReportsList from './ReportsList';
import Sidebar from './Sidebar';

const LecturerDashboard = () => {
  const [activeSection, setActiveSection] = useState('overview');

  const renderContent = () => {
    switch (activeSection) {
      case 'classes':
        return <Classes />;
      case 'reports':
        return <ReportsList />;
      case 'monitoring':
        return <Monitoring />;
      case 'rating':
        return <FeedbackForm />;
      default:
        return (
          <div className="role-content">
            <h3>Lecturer Dashboard</h3>
            <p>Submit lecture reports and view your submissions.</p>
            <div className="stats">
              <div className="stat-card">
                <h4>Your Reports</h4>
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
        <h2>Lecturer Dashboard</h2>
        {renderContent()}
      </div>
    </div>
  );
};

export default LecturerDashboard;
