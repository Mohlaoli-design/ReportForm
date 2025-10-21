import axios from 'axios';
import { useEffect, useState } from 'react';
import { useAuth } from './AuthContext';
import Classes from './Classes';
import Courses from './Courses';
import './Dashboard.css';
import FeedbackForm from './FeedbackForm';
import Lectures from './Lectures';
import Monitoring from './Monitoring';
import ReportsList from './ReportsList';
import Sidebar from './Sidebar';
import './Sidebar.css';

const Dashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState({ totalReports: 0, totalCourses: 0, totalClasses: 0 });
  const [activeSection, setActiveSection] = useState('overview');
  // const [assignedLectures, setAssignedLectures] = useState([]);
  // const [managedCourses, setManagedCourses] = useState([]);
  // const [principalCourses, setPrincipalCourses] = useState([]);
  // const [principalModules, setPrincipalModules] = useState([]);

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

    // const fetchRoleData = async () => {
    //   if (user.role === 'principal_lecturer') {
    //     try {
    //       const response = await axios.get('http://localhost:5000/api/principal/lectures', {
    //         headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
    //       });
    //       setAssignedLectures(response.data);
    //     } catch (error) {
    //       console.error('Failed to fetch assigned lectures:', error);
    //     }
    //     // Fetch courses and modules for principal lecturer
    //     try {
    //       const coursesResponse = await axios.get('http://localhost:5000/api/courses', {
    //         headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
    //       });
    //       setPrincipalCourses(coursesResponse.data);

    //       const allModules = [];
    //       for (const course of coursesResponse.data) {
    //         try {
    //           const modulesResponse = await axios.get(`http://localhost:5000/api/courses/${course.id}/modules`, {
    //             headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
    //           });
    //           allModules.push(...modulesResponse.data);
    //         } catch (error) {
    //           console.error(`Failed to fetch modules for course ${course.id}:`, error);
    //         }
    //       }
    //       setPrincipalModules(allModules);
    //     } catch (error) {
    //       console.error('Failed to fetch courses and modules for principal lecturer:', error);
    //     }
    //   } else if (user.role === 'program_leader') {
    //     try {
    //       const response = await axios.get('http://localhost:5000/api/program-leader/managed-courses', {
    //         headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
    //       });
    //       setManagedCourses(response.data);
    //     } catch (error) {
    //       console.error('Failed to fetch managed courses:', error);
    //     }
    //   }
    // };

    fetchStats();
    // if (user) fetchRoleData();
  }, [user]);


  const renderContent = () => {
    switch (activeSection) {
      case 'classes':
        if (user.role === 'lecturer') {
          return <Classes />;
        } else if (user.role === 'principal_lecturer') {
          return <Classes />;
        } else if (user.role === 'program_leader') {
          return <Classes />;
        }
        return <Classes />;
      case 'reports':
        if (user.role === 'lecturer') {
          return <ReportsList />;
        } else if (user.role === 'principal_lecturer') {
          return <ReportsList />;
        } else if (user.role === 'program_leader') {
          return <ReportsList />;
        }
        return <ReportsList />;
      case 'monitoring':
        if (user.role === 'student') {
          return <Monitoring />;
        } else if (user.role === 'lecturer') {
          return <Monitoring />;
        } else if (user.role === 'principal_lecturer') {
          return <Monitoring />;
        } else if (user.role === 'program_leader') {
          return <Monitoring />;
        }
        return <Monitoring />;
      case 'rating':
        if (user.role === 'student') {
          return <FeedbackForm />;
        } else if (user.role === 'lecturer') {
          return <FeedbackForm />;
        } else if (user.role === 'principal_lecturer') {
          return <FeedbackForm />;
        } else if (user.role === 'program_leader') {
          return <FeedbackForm />;
        }
        return <FeedbackForm />;
      case 'courses':
        if (user.role === 'principal_lecturer') {
          return <Courses />;
        } else if (user.role === 'program_leader') {
          return <Courses />;
        }
        return <Courses />;
      case 'lectures':
        return <div className="role-content"><h3>Lectures</h3><p>Select a lectures option from the sidebar.</p></div>;
      case 'view-lectures':
        if (user.role === 'student') {
          return <Lectures />;
        } else if (user.role === 'program_leader') {
          return <Lectures />;
        }
        return <Lectures />;
      case 'rate-lectures':
        if (user.role === 'student') {
          return <div className="role-content"><h3>Rate Lectures</h3><p>Rate lectures content.</p></div>;
        } else if (user.role === 'program_leader') {
          return <div className="role-content"><h3>Rate Lectures</h3><p>Rate lectures content.</p></div>;
        }
        return <div className="role-content"><h3>Rate Lectures</h3><p>Rate lectures content.</p></div>;
      default:
        return renderRoleSpecificContent();
    }
  };



  const renderRoleSpecificContent = () => {
    switch (user.role) {
      case 'student':
        return (
          <div className="role-content">
            <h3>Student Dashboard</h3>
            <p>Monitor your course reports and provide ratings.</p>
            <div className="stats">
              <div className="stat-card">
                <h4>Total Reports</h4>
                <p>{stats.totalReports}</p>
              </div>
            </div>
          </div>
        );
      case 'lecturer':
        return (
          <div className="role-content">
            <h3>Lecturer Dashboard</h3>
            <p>Submit lecture reports and view your submissions.</p>
            <div className="stats">
              <div className="stat-card">
                <h4>Your Reports</h4>
                <p>{stats.totalReports}</p>
              </div>
            </div>
          </div>
        );
      case 'principal_lecturer':
        return (
          <div className="role-content">
            <h3>Principal Lecturer Dashboard</h3>
            <p>Review reports from your faculty, provide feedback, and view courses and lectures under your stream.</p>
            <div className="stats">
              <div className="stat-card">
                <h4>Reports in Faculty</h4>
                <p>{stats.totalReports}</p>
              </div>
            </div>
          </div>
        );
      case 'program_leader':
        return (
          <div className="role-content">
            <h3>Program Leader Dashboard</h3>
            <p>Manage courses, assign lecturers, and oversee reports.</p>
            <div className="stats">
              <div className="stat-card">
                <h4>Total Reports</h4>
                <p>{stats.totalReports}</p>
              </div>
              <div className="stat-card">
                <h4>Total Courses</h4>
                <p>{stats.totalCourses}</p>
              </div>
              <div className="stat-card">
                <h4>Total Classes</h4>
                <p>{stats.totalClasses}</p>
              </div>
            </div>
          </div>
        );
      default:
        return <p>Unknown role</p>;
    }
  };

  return (
    <div className="dashboard">
      <Sidebar activeSection={activeSection} onSectionChange={setActiveSection} />
      <div className="main-content">
        <h2>Dashboard</h2>
        {renderContent()}
      </div>
    </div>
  );
};

export default Dashboard;
