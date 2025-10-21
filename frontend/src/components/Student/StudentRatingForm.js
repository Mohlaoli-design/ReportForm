import axios from 'axios';
import { useEffect, useState } from 'react';
import { useAuth } from '../AuthContext';
import './StudentRatingForm.css';

const StudentRatingForm = () => {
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
        setReports(response.data);
      } catch (error) {
        console.error('Failed to fetch reports:', error);
      }
    };

    if (user) {
      fetchReports();
    }
  }, [user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedReport || !rating || !comment) {
      setMessage('Please select a report, provide a rating, and add a comment.');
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
      setMessage('Rating submitted successfully!');
      setSelectedReport('');
      setRating('');
      setComment('');
    } catch (error) {
      setMessage('Failed to submit rating.');
      console.error('Submit error:', error);
    }
  };

  return (
    <div className="student-rating-form">
      <h3>Rate Lecture Report</h3>
      <form onSubmit={handleSubmit}>
        <div className="mb-3">
          <label className="form-label">Select a Report:</label>
          <select
            className="form-control"
            value={selectedReport}
            onChange={(e) => setSelectedReport(e.target.value)}
            required
          >
            <option value="">Choose a report</option>
            {reports.map(report => (
              <option key={report.id} value={report.id}>
                {report.course_name} - {report.lecturer_name} ({report.date_of_lecture})
              </option>
            ))}
          </select>
        </div>
        <div className="mb-3">
          <label className="form-label">Rating (1-5):</label>
          <input
            type="number"
            className="form-control"
            min="1"
            max="5"
            value={rating}
            onChange={(e) => setRating(e.target.value)}
            required
          />
        </div>
        <div className="mb-3">
          <label className="form-label">Comment:</label>
          <textarea
            className="form-control"
            rows="3"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            required
          />
        </div>
        <button type="submit" className="btn btn-primary">Submit Rating</button>
      </form>
      {message && <p className="mt-3">{message}</p>}
    </div>
  );
};

export default StudentRatingForm;
