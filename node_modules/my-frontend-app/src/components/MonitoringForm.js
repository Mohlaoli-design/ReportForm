import axios from 'axios';
import { useEffect, useState } from 'react';
import { useAuth } from './AuthContext';
import './Monitoring.css';

const MonitoringForm = () => {
  const { user } = useAuth();
  const [reports, setReports] = useState([]);
  const [selectedReport, setSelectedReport] = useState('');
  const [rating, setRating] = useState('');
  const [comment, setComment] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    const fetchReports = async () => {
      try {
        const response = await axios.get('http://localhost:5000/api/reports', {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
        });
        let filtered;
        if (user.role === 'student') {
          // For students, filter by faculty
          filtered = response.data.filter(r => r.faculty_name === user.faculty);
        } else {
          // For other roles, show all reports or based on their access
          filtered = response.data;
        }
        setReports(filtered);
      } catch (error) {
        console.error('Failed to fetch reports:', error);
      }
    };

    if (user) fetchReports();
  }, [user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedReport || !rating) {
      setMessage('Please select a report and provide a rating.');
      return;
    }

    try {
      await axios.post('http://localhost:5000/api/ratings', {
        report_id: selectedReport,
        rating: parseInt(rating),
        comment
      }, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setMessage('Monitoring feedback submitted successfully!');
      setSelectedReport('');
      setRating('');
      setComment('');
    } catch (error) {
      console.error('Failed to submit monitoring feedback:', error);
      setMessage('Failed to submit monitoring feedback. Please try again.');
    }
  };

  return (
    <div className="monitoring-form">
      <h3>Submit Monitoring Feedback</h3>
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="report">Select Report:</label>
          <select
            id="report"
            value={selectedReport}
            onChange={(e) => setSelectedReport(e.target.value)}
            required
          >
            <option value="">Choose a report</option>
            {reports.map(report => (
              <option key={report.id} value={report.id}>
                {report.course_name} - {report.lecturer_name} ({new Date(report.date_of_lecture).toLocaleDateString()})
              </option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label htmlFor="rating">Rating (1-5):</label>
          <input
            type="number"
            id="rating"
            min="1"
            max="5"
            value={rating}
            onChange={(e) => setRating(e.target.value)}
            required
          />
        </div>
        <div className="form-group">
          <label htmlFor="comment">Comment (optional):</label>
          <textarea
            id="comment"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            rows="4"
          />
        </div>
        <button type="submit">Submit Monitoring Feedback</button>
      </form>
      {message && <p className="message">{message}</p>}
    </div>
  );
};

export default MonitoringForm;
