import axios from 'axios';
import { useEffect, useState } from 'react';
import { useAuth } from '../AuthContext';

const PLUserFeedback = () => {
  const { user } = useAuth();
  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [feedback, setFeedback] = useState('');
  const [message, setMessage] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    const fetchUsersWithFeedback = async () => {
      try {
        const token = localStorage.getItem('token');
        const response = await axios.get('http://localhost:5000/api/users/feedback', {
          headers: { Authorization: `Bearer ${token}` }
        });
        setUsers(response.data);
      } catch (error) {
        console.error('Failed to fetch users with feedback:', error);
        setMessage('Failed to load users.');
      }
    };

    if (user && user.role === 'program_leader') {
      fetchUsersWithFeedback();
    }
  }, [user]);

  const handleAddEditFeedback = (user) => {
    setSelectedUser(user);
    setFeedback(user.feedback || '');
    setIsEditing(!!user.feedback);
    setShowModal(true);
  };

  const handleSubmitFeedback = async (e) => {
    e.preventDefault();
    if (!selectedUser || !feedback.trim()) {
      setMessage('Please provide feedback.');
      return;
    }

    try {
      const token = localStorage.getItem('token');
      await axios.post(`http://localhost:5000/api/users/${selectedUser.id}/feedback`, {
        feedback: feedback.trim()
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      setMessage('Feedback updated successfully!');
      setShowModal(false);
      setSelectedUser(null);
      setFeedback('');

      // Refresh the list
      const response = await axios.get('http://localhost:5000/api/users/feedback', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setUsers(response.data);
    } catch (error) {
      console.error('Failed to update feedback:', error);
      setMessage('Failed to update feedback. Please try again.');
    }
  };

  const handleDeleteFeedback = async (userId) => {
    if (!window.confirm('Are you sure you want to delete this feedback? This action cannot be undone.')) {
      return;
    }

    try {
      const token = localStorage.getItem('token');
      await axios.delete(`http://localhost:5000/api/users/${userId}/feedback`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      setMessage('Feedback deleted successfully!');

      // Refresh the list
      const response = await axios.get('http://localhost:5000/api/users/feedback', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setUsers(response.data);
    } catch (error) {
      console.error('Failed to delete feedback:', error);
      setMessage('Failed to delete feedback. Please try again.');
    }
  };

  const groupUsersByRole = () => {
    const grouped = {};
    users.forEach(user => {
      if (!grouped[user.role]) {
        grouped[user.role] = [];
      }
      grouped[user.role].push(user);
    });
    return grouped;
  };

  if (user?.role !== 'program_leader') {
    return <div>Access denied. Only Program Leaders can manage user feedback.</div>;
  }

  const groupedUsers = groupUsersByRole();

  return (
    <div className="user-feedback">
      <h3>Manage User Feedback</h3>
      <p>Provide, edit, or delete feedback for students, lecturers, and principal lecturers in your faculty.</p>

      {message && <p className="message">{message}</p>}

      {Object.keys(groupedUsers).map(role => (
        <div key={role} className="role-section">
          <h4>{role.charAt(0).toUpperCase() + role.slice(1).replace('_', ' ')}s</h4>
          <div className="users-list">
            {groupedUsers[role].map(user => (
              <div key={user.id} className="user-item">
                <div className="user-info">
                  <h5>{user.username}</h5>
                  <p>{user.email}</p>
                  {user.feedback ? (
                    <div className="feedback-display">
                      <p><strong>Feedback:</strong> {user.feedback}</p>
                      <p><small>Last updated: {new Date(user.feedback_date).toLocaleDateString()}</small></p>
                    </div>
                  ) : (
                    <p><em>No feedback provided yet.</em></p>
                  )}
                </div>
                <div className="user-actions">
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={() => handleAddEditFeedback(user)}
                  >
                    {user.feedback ? 'Edit Feedback' : 'Add Feedback'}
                  </button>
                  {user.feedback && (
                    <button
                      className="btn btn-danger btn-sm"
                      onClick={() => handleDeleteFeedback(user.id)}
                    >
                      Delete Feedback
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}

      {/* Feedback Modal */}
      {showModal && selectedUser && (
        <div className="modal show d-block" tabIndex="-1">
          <div className="modal-dialog">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">
                  {isEditing ? 'Edit' : 'Add'} Feedback for {selectedUser.username}
                </h5>
                <button type="button" className="btn-close" onClick={() => setShowModal(false)}></button>
              </div>
              <div className="modal-body">
                <form onSubmit={handleSubmitFeedback}>
                  <div className="mb-3">
                    <label className="form-label">Feedback</label>
                    <textarea
                      className="form-control"
                      rows="5"
                      value={feedback}
                      onChange={(e) => setFeedback(e.target.value)}
                      placeholder="Enter your feedback here..."
                      required
                    />
                  </div>
                  <div className="modal-footer">
                    <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                      Cancel
                    </button>
                    <button type="submit" className="btn btn-primary">
                      {isEditing ? 'Update' : 'Add'} Feedback
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Backdrop */}
      {showModal && (
        <div className="modal-backdrop show"></div>
      )}
    </div>
  );
};

export default PLUserFeedback;
