import axios from 'axios';
import { useEffect, useState } from 'react';
import { useAuth } from './AuthContext';
import './FeedbackForm.css';

const FeedbackForm = () => {
  const { user } = useAuth();
  const [reports, setReports] = useState([]);
  const [selectedReport, setSelectedReport] = useState('');
  const [rating, setRating] = useState('');
  const [comment, setComment] = useState('');
  const [message, setMessage] = useState('');
  const [userRatings, setUserRatings] = useState([]);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingRating, setEditingRating] = useState(null);
  const [editRating, setEditRating] = useState('');
  const [editComment, setEditComment] = useState('');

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

    const fetchUserRatings = async () => {
      try {
        const response = await axios.get('http://localhost:5000/api/ratings/user/' + user.id, {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
        });
        setUserRatings(response.data);
      } catch (error) {
        console.error('Failed to fetch user ratings:', error);
      }
    };

    if (user) {
      fetchReports();
      fetchUserRatings();
    }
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
      setMessage('Feedback submitted successfully!');
      setSelectedReport('');
      setRating('');
      setComment('');
      // Refresh user ratings
      const response = await axios.get('http://localhost:5000/api/ratings/user/' + user.id, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setUserRatings(response.data);
    } catch (error) {
      console.error('Failed to submit feedback:', error);
      setMessage('Failed to submit feedback. Please try again.');
    }
  };

  const handleEditRating = (rating) => {
    setEditingRating(rating);
    setEditRating(rating.rating);
    setEditComment(rating.comment || '');
    setShowEditModal(true);
  };

  const handleUpdateRating = async () => {
    try {
      await axios.put(`http://localhost:5000/api/ratings/${editingRating.id}`, {
        rating: parseInt(editRating),
        comment: editComment
      }, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setShowEditModal(false);
      setEditingRating(null);
      setEditRating('');
      setEditComment('');
      // Refresh user ratings
      const response = await axios.get('http://localhost:5000/api/ratings/user/' + user.id, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setUserRatings(response.data);
      setMessage('Rating updated successfully!');
    } catch (error) {
      console.error('Failed to update rating:', error);
      setMessage('Failed to update rating. Please try again.');
    }
  };

  const handleDeleteRating = async (ratingId) => {
    if (!window.confirm('Are you sure you want to delete this rating? This action cannot be undone.')) {
      return;
    }
    try {
      await axios.delete(`http://localhost:5000/api/ratings/${ratingId}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      // Refresh user ratings
      const response = await axios.get('http://localhost:5000/api/ratings/user/' + user.id, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setUserRatings(response.data);
      setMessage('Rating deleted successfully!');
    } catch (error) {
      console.error('Failed to delete rating:', error);
      setMessage('Failed to delete rating. Please try again.');
    }
  };

  return (
    <div className="feedback-form">
      <h3>Submit Feedback</h3>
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
        <button type="submit">Submit Feedback</button>
      </form>
      {message && <p className="message">{message}</p>}

      {/* User's Ratings Section */}
      {userRatings.length > 0 && (
        <div className="user-ratings-section">
          <h4>Your Ratings</h4>
          <div className="ratings-list">
            {userRatings.map(rating => (
              <div key={rating.id} className="rating-item">
                <div className="rating-info">
                  <p><strong>Report:</strong> {rating.course_name} - {rating.lecturer_name}</p>
                  <p><strong>Rating:</strong> {rating.rating}/5</p>
                  {rating.comment && <p><strong>Comment:</strong> {rating.comment}</p>}
                  <p><strong>Date:</strong> {new Date(rating.created_at).toLocaleDateString()}</p>
                </div>
                <div className="rating-actions">
                  <button
                    className="btn btn-warning btn-sm me-2"
                    onClick={() => handleEditRating(rating)}
                  >
                    Edit
                  </button>
                  <button
                    className="btn btn-danger btn-sm"
                    onClick={() => handleDeleteRating(rating.id)}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Edit Rating Modal */}
      {showEditModal && editingRating && (
        <div className="modal show d-block" tabIndex="-1">
          <div className="modal-dialog">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">Edit Rating</h5>
                <button type="button" className="btn-close" onClick={() => setShowEditModal(false)}></button>
              </div>
              <div className="modal-body">
                <div className="mb-3">
                  <label className="form-label">Rating (1-5)</label>
                  <input
                    type="number"
                    className="form-control"
                    min="1"
                    max="5"
                    value={editRating}
                    onChange={(e) => setEditRating(e.target.value)}
                    required
                  />
                </div>
                <div className="mb-3">
                  <label className="form-label">Comment (optional)</label>
                  <textarea
                    className="form-control"
                    rows="3"
                    value={editComment}
                    onChange={(e) => setEditComment(e.target.value)}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="button" className="btn btn-primary" onClick={handleUpdateRating}>
                  Update Rating
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Backdrop */}
      {showEditModal && (
        <div className="modal-backdrop show"></div>
      )}
    </div>
  );
};

export default FeedbackForm;
