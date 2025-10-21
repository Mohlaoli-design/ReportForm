import axios from 'axios';
import { useEffect, useState } from 'react';

function StudentOverview() {
  // const { user } = useAuth();
  const [stats, setStats] = useState({ totalReports: 0, totalCourses: 0, totalClasses: 0 });

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const response = await axios.get('http://localhost:5000/api/dashboard/stats', {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
        });
        setStats(response.data);
      } catch (error) {
        console.error('Failed to fetch stats:', error);
      }
    };

    fetchStats();
  }, []);

  return (
    <div className="role-content">
      <h3>Student Dashboard</h3>
      <p>Monitor your course reports and provide ratings.</p>
      <div className="stats">
        <div className="stat-card">
          <h4>Total Reports</h4>
          <p>{stats.totalReports}</p>
        </div>
        <div className="stat-card">
          <h4>Total Classes</h4>
          <p>{stats.totalClasses}</p>
        </div>
      </div>
    </div>
  );
}

export default StudentOverview;
