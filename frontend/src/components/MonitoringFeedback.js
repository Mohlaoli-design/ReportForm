import axios from 'axios';
import { useEffect, useState } from 'react';
import { useAuth } from './AuthContext';

const MonitoringFeedback = () => {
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
    <div style={{ padding: '40px', maxWidth: '700px', margin: '0 auto', textAlign: 'center' }}>
      <h2>Dashboard</h2>
      <h3>Submit Monitoring Feedback</h3>

      <form onSubmit={handleSubmit} style={{ marginTop: '20px', textAlign: 'left' }}>
        <label><strong>Select Report:</strong></label>
        <select
          value={selectedReport}
          onChange={(e) => setSelectedReport(e.target.value)}
          required
          style={styles.input}
        >
          <option value="">Choose a report</option>
          {reports.map(report => (
            <option key={report.id} value={report.id}>
              {report.course_name} - {report.lecturer_name} ({new Date(report.date_of_lecture).toLocaleDateString()})
            </option>
          ))}
        </select>

        <label><strong>Rating (1-5):</strong></label>
        <input
          type="number"
          min="1"
          max="5"
          value={rating}
          onChange={(e) => setRating(e.target.value)}
          required
          style={styles.input}
        />

        <label><strong>Comment (optional):</strong></label>
        <textarea
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          style={styles.textarea}
        />

        <button type="submit" style={styles.button}>Submit Feedback</button>
      </form>
      {message && <p className="message">{message}</p>}
    </div>
  );
};

const styles = {
  input: {
    width: '100%',
    padding: '10px',
    margin: '10px 0',
    border: '1px solid #ccc',
    borderRadius: '4px',
  },
  textarea: {
    width: '100%',
    padding: '10px',
    margin: '10px 0',
    border: '1px solid #ccc',
    borderRadius: '4px',
    height: '100px',
  },
  button: {
    padding: '10px 20px',
    backgroundColor: '#007bff',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
  },
};

export default MonitoringFeedback;
