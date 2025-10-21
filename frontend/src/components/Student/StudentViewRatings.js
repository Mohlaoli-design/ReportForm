import axios from 'axios';
import { useEffect, useState } from 'react';
import { useAuth } from '../AuthContext';
import './StudentViewRatings.css';

const StudentViewRatings = () => {
  const { user } = useAuth();
  const [ratings, setRatings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchRatings = async () => {
      try {
        const response = await axios.get('http://localhost:5000/api/ratings', {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
        });
        setRatings(response.data);
      } catch (err) {
        setError('Failed to fetch ratings');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchRatings();
  }, []);

  if (loading) return <div>Loading ratings...</div>;
  if (error) return <div>{error}</div>;

  return (
    <div className="student-view-ratings">
      <h3>Your Ratings</h3>
      {ratings.length === 0 ? (
        <p>You have not submitted any ratings yet.</p>
      ) : (
        <ul>
          {ratings.map(rating => (
            <li key={rating.id}>
              <p><strong>Lecture:</strong> {rating.lecture_title}</p>
              <p><strong>Rating:</strong> {rating.rating}/5</p>
              <p><strong>Comment:</strong> {rating.comment}</p>
              <p><strong>Date:</strong> {new Date(rating.created_at).toLocaleDateString()}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default StudentViewRatings;
