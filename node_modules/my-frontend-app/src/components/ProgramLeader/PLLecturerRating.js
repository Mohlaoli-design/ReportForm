import axios from 'axios';
import { useEffect, useState } from 'react';
import { useAuth } from '../AuthContext';

const PLLecturerRating = () => {
  const { user } = useAuth();
  const [lecturers, setLecturers] = useState([]);
  const [selectedLecturer, setSelectedLecturer] = useState('');
  const [rating, setRating] = useState('');
  const [comment, setComment] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    const fetchLecturers = async () => {
      try {
        const token = localStorage.getItem('token');
        const response = await axios.get('http://localhost:5000/api/users/lecturer', {
          headers: { Authorization: `Bearer ${token}` }
        });
        setLecturers(response.data);
      } catch (error) {
        console.error('Failed to fetch lecturers:', error);
      }
    };

    if (user && user.role === 'program_leader') {
      fetchLecturers();
    }
  }, [user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedLecturer || !rating) {
      setMessage('Please select a lecturer and provide a rating.');
      return;
    }

    try {
      const token = localStorage.getItem('token');
      await axios.post('http://localhost:5000/api/ratings/lecturer', {
        lecturerId: selectedLecturer,
        rating: parseInt(rating),
        comment
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setMessage('Lecturer rating submitted successfully!');
      setSelectedLecturer('');
      setRating('');
      setComment('');
    } catch (error) {
      console.error('Failed to submit lecturer rating:', error);
      setMessage('Failed to submit lecturer rating. Please try again.');
    }
  };

  if (user?.role !== 'program_leader') {
    return <div>Access denied. Only Program Leaders can rate lecturers.</div>;
  }

  return (
    <div className="lecturer-rating">
      <h3>Rate Lecturer Performance</h3>
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="lecturer">Select Lecturer:</label>
          <select
            id="lecturer"
            value={selectedLecturer}
            onChange={(e) => setSelectedLecturer(e.target.value)}
            required
          >
            <option value="">Choose a lecturer</option>
            {lecturers.map(lecturer => (
              <option key={lecturer.id} value={lecturer.id}>{lecturer.username}</option>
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
            placeholder="Provide feedback on the lecturer's performance..."
          />
        </div>
        <button type="submit">Submit Rating</button>
      </form>
      {message && <p className="message">{message}</p>}
    </div>
  );
};

export default PLLecturerRating;
