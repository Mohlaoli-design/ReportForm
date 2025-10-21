import axios from 'axios';
import { useEffect, useState } from 'react';
import { useAuth } from './AuthContext';
import './Monitoring.css';

const Monitoring = () => {
  const { user } = useAuth();
  const [facultyReports, setFacultyReports] = useState([]);
  const [userRatings, setUserRatings] = useState([]);
  const [myReports, setMyReports] = useState([]);
  const [receivedRatings, setReceivedRatings] = useState([]);
  const [reportsToReview, setReportsToReview] = useState([]);
  const [facultyCourses, setFacultyCourses] = useState([]);
  const [allReports, setAllReports] = useState([]);
  const [managedCourses, setManagedCourses] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredData, setFilteredData] = useState([]);


  useEffect(() => {
    const token = localStorage.getItem('token');
    const config = { headers: { Authorization: `Bearer ${token}` } };

    if (user.role === 'student') {
      axios.get('http://localhost:5000/api/reports', config).then(res => {
        const filtered = res.data.filter(r => r.faculty_name === user.faculty);
        setFacultyReports(filtered);
        setFilteredData(filtered);
      }).catch(err => console.error('Failed to fetch faculty reports:', err));

      axios.get(`http://localhost:5000/api/ratings/user/${user.id}`, config).then(res => {
        setUserRatings(res.data);
      }).catch(err => console.error('Failed to fetch user ratings:', err));

    } else if (user.role === 'lecturer') {
      axios.get('http://localhost:5000/api/reports', config).then(res => {
        const filtered = res.data.filter(r => r.user_id === user.id);
        setMyReports(filtered);
        setFilteredData(filtered);
      }).catch(err => console.error('Failed to fetch my reports:', err));

      axios.get(`http://localhost:5000/api/ratings/lecturer/${user.id}`, config).then(res => {
        setReceivedRatings(res.data);
      }).catch(err => console.error('Failed to fetch received ratings:', err));

    } else if (user.role === 'principal_lecturer') {
      axios.get('http://localhost:5000/api/reports', config).then(res => {
        const filtered = res.data.filter(r => r.faculty_name === user.faculty && !r.prl_feedback);
        setReportsToReview(filtered);
        setFilteredData(filtered);
      }).catch(err => console.error('Failed to fetch reports to review:', err));

      axios.get('http://localhost:5000/api/courses', config).then(res => {
        setFacultyCourses(res.data);
      }).catch(err => console.error('Failed to fetch faculty courses:', err));

    } else if (user.role === 'program_leader') {
      axios.get('http://localhost:5000/api/reports', config).then(res => {
        setAllReports(res.data);
        setFilteredData(res.data);
      }).catch(err => console.error('Failed to fetch all reports:', err));

      axios.get('http://localhost:5000/api/courses', config).then(res => {
        setManagedCourses(res.data);
      }).catch(err => console.error('Failed to fetch managed courses:', err));
    }
  }, [user]);

  useEffect(() => {
    let dataToFilter = [];
    if (user.role === 'student') dataToFilter = facultyReports;
    else if (user.role === 'lecturer') dataToFilter = myReports;
    else if (user.role === 'principal_lecturer') dataToFilter = reportsToReview;
    else if (user.role === 'program_leader') dataToFilter = allReports;

    if (searchQuery) {
      const filtered = dataToFilter.filter(item =>
        `${item.course_name} - ${item.lecturer_name}`.toLowerCase().includes(searchQuery.toLowerCase())
      );
      setFilteredData(filtered);
    } else {
      setFilteredData(dataToFilter);
    }
  }, [searchQuery, facultyReports, myReports, reportsToReview, allReports, user.role]);

  if (!user) return <div>Please login</div>;

  const renderMonitoringContent = () => {
    switch (user.role) {
      case 'student':
        return (
          <div>
          <h3>Reports in Your Faculty</h3>
          <ul className="list-group mb-4">
            {filteredData.map(item => (
              <li key={item.id} className="list-group-item d-flex justify-content-between align-items-center">
                {item.course_name} - {item.lecturer_name} ({new Date(item.date_of_lecture).toLocaleDateString()})<br />
                <small>
                  Time: {new Date('1970-01-01T' + item.scheduled_lecture_time).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})} - {new Date(new Date('1970-01-01T' + item.scheduled_lecture_time).getTime() + 2 * 60 * 60 * 1000).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})} | Venue: {item.venue} | Students Attended: {item.actual_students_present}
                </small>
                <span className={`badge ${item.prl_feedback ? 'bg-success' : 'bg-warning'}`}>
                  {item.prl_feedback ? 'Reviewed' : 'Pending'}
                </span>
              </li>
            ))}
          </ul>
            <h3>Your Ratings Given</h3>
            <ul className="list-group">
              {userRatings.map(item => (
                <li key={item.id} className="list-group-item">
                  {item.course_name} - Rating: {item.rating} {item.comment && `(${item.comment})`}
                </li>
              ))}
            </ul>
          </div>
        );
      case 'lecturer':
        return (
          <div>
          <h3>Your Submitted Reports</h3>
          <ul className="list-group mb-4">
            {filteredData.map(item => (
              <li key={item.id} className="list-group-item d-flex justify-content-between align-items-center">
                {item.course_name} - {item.lecturer_name} ({new Date(item.date_of_lecture).toLocaleDateString()})<br />
                <small>
                  Time: {new Date('1970-01-01T' + item.scheduled_lecture_time).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})} - {new Date(new Date('1970-01-01T' + item.scheduled_lecture_time).getTime() + 2 * 60 * 60 * 1000).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})} | Venue: {item.venue} | Students Attended: {item.actual_students_present}
                </small>
                <span className={`badge ${item.prl_feedback ? 'bg-success' : 'bg-warning'}`}>
                  {item.prl_feedback ? 'Reviewed' : 'Pending'}
                </span>
              </li>
            ))}
          </ul>
            <h3>Ratings Received</h3>
            <ul className="list-group">
              {receivedRatings.map(item => (
                <li key={item.id} className="list-group-item">
                  {item.course_name} - Rating: {item.rating} by {item.rater_name} {item.comment && `(${item.comment})`}
                </li>
              ))}
            </ul>
          </div>
        );
      case 'principal_lecturer':
        return (
          <div>
            <h3>Reports to Review in Faculty</h3>
            <ul className="list-group mb-4">
              {filteredData.map(item => (
                <li key={item.id} className="list-group-item d-flex justify-content-between align-items-center">
                  {item.course_name} - {item.lecturer_name} ({new Date(item.date_of_lecture).toLocaleDateString()})<br />
                  <small>Time: {new Date('1970-01-01T' + item.scheduled_lecture_time).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})} | Venue: {item.venue}</small>
                  <span className="badge bg-warning">Pending</span>
                </li>
              ))}
            </ul>
            <h3>Courses in Faculty</h3>
            <ul className="list-group">
              {facultyCourses.map(item => (
                <li key={item.id} className="list-group-item">
                  {item.course_name} ({item.course_code}) - Lecturer: {item.lecturer_name || 'Not assigned'}
                </li>
              ))}
            </ul>
          </div>
        );
      case 'program_leader':
        return (
          <div>
            <h3>All Reports</h3>
            <ul className="list-group mb-4">
              {filteredData.map(item => (
                <li key={item.id} className="list-group-item d-flex justify-content-between align-items-center">
                  {item.course_name} - {item.lecturer_name} ({new Date(item.date_of_lecture).toLocaleDateString()})<br />
                  <small>Time: {new Date('1970-01-01T' + item.scheduled_lecture_time).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})} | Venue: {item.venue}</small>
                  <span className={`badge ${item.prl_feedback ? 'bg-success' : 'bg-warning'}`}>
                    {item.prl_feedback ? 'Reviewed' : 'Pending'}
                  </span>
                </li>
              ))}
            </ul>
            <h3>Courses Managed</h3>
            <ul className="list-group">
              {managedCourses.map(item => (
                <li key={item.id} className="list-group-item">
                  {item.course_name} ({item.course_code}) - Lecturer: {item.lecturer_name || 'Not assigned'}
                </li>
              ))}
            </ul>
          </div>
        );
      default:
        return <p>Unknown role</p>;
    }
  };



  return (
    <div className="container mt-4">
      <h2>Monitoring</h2>
      <div className="search-bar mb-3">
        <input
          type="text"
          placeholder="Search by course or lecturer..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="form-control"
        />
      </div>

      {renderMonitoringContent()}
    </div>
  );
};

export default Monitoring;
