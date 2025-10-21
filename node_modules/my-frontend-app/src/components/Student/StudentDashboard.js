import { useState } from 'react';
import { Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import Sidebar from '../Sidebar';
import '../Sidebar.css';
import StudentMonitoring from './StudentMonitoring';
import StudentRateLectures from './StudentRateLectures';
import StudentRatingForm from './StudentRatingForm';
import StudentViewRatings from './StudentViewRatings';

function StudentDashboard() {
  const navigate = useNavigate();
  const location = useLocation();
  const [activeSection, setActiveSection] = useState(
    location.pathname.includes('rate-lectures') ? 'rate-lectures' :
    location.pathname.includes('view-ratings') ? 'view-ratings' :
    location.pathname.includes('monitoring') ? 'monitoring' : 'rating'
  );

  const handleSectionChange = (section) => {
    setActiveSection(section);
    navigate(section);
  };

  return (
    <div className="dashboard">
      <Sidebar activeSection={activeSection} onSectionChange={handleSectionChange} />
      <div className="main-content">
        <Routes>
          <Route path="rating" element={<StudentRatingForm />} />
          <Route path="rate-lectures" element={<StudentRateLectures />} />
          <Route path="view-ratings" element={<StudentViewRatings />} />
          <Route path="monitoring" element={<StudentMonitoring />} />
          <Route path="/" element={<StudentRatingForm />} />
        </Routes>
      </div>
    </div>
  );
}

export default StudentDashboard;
