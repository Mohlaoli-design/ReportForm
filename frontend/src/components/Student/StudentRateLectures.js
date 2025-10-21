import axios from 'axios';
import { useEffect, useState } from 'react';
import { useAuth } from '../AuthContext';
import './StudentRateLectures.css';

const StudentRateLectures = () => {
  const { user } = useAuth();
  const [modules, setModules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [ratings, setRatings] = useState({});
  const [submitting, setSubmitting] = useState({});
  const [selectedModuleId, setSelectedModuleId] = useState('');

  useEffect(() => {
    const fetchModules = async () => {
      try {
        const response = await axios.get('http://localhost:5000/api/courses', {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
        });

        const allModules = [];
        for (const course of response.data) {
          try {
            const modulesResponse = await axios.get(`http://localhost:5000/api/courses/${course.id}/modules`, {
              headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
            });
            allModules.push(...modulesResponse.data.map(module => ({ ...module, courseName: course.course_name })));
          } catch (error) {
            console.error(`Failed to fetch modules for course ${course.id}:`, error);
          }
        }
        setModules(allModules);
      } catch (err) {
        console.error('Failed to fetch courses:', err);
        // Fallback mock data
        setModules([
          { id: 1, name: 'Introduction to Programming', code: 'CS101', lecturer: 'Dr. Smith', courseName: 'Computer Science', content: 'Basic programming concepts' },
          { id: 2, name: 'Data Structures', code: 'CS201', lecturer: 'Prof. Johnson', courseName: 'Computer Science', content: 'Arrays, linked lists, trees' },
          { id: 3, name: 'Database Systems', code: 'CS301', lecturer: 'Dr. Brown', courseName: 'Computer Science', content: 'SQL, normalization, transactions' }
        ]);
      } finally {
        setLoading(false);
      }
    };

    fetchModules();
  }, []);

  const handleRatingChange = (moduleId, value) => {
    setRatings(prev => ({ ...prev, [moduleId]: { ...prev[moduleId], rating: parseInt(value) } }));
  };

  const handleCommentChange = (moduleId, comment) => {
    setRatings(prev => ({ ...prev, [moduleId]: { ...prev[moduleId], comment } }));
  };

  const submitRating = async (moduleId) => {
    const ratingData = ratings[moduleId];
    if (!ratingData || !ratingData.rating) {
      alert('Please select a rating before submitting.');
      return;
    }

    setSubmitting(prev => ({ ...prev, [moduleId]: true }));

    try {
      await axios.post('http://localhost:5000/api/ratings', {
        report_id: moduleId,
        rating: ratingData.rating,
        comment: ratingData.comment || ''
      }, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });

      alert('Rating submitted successfully!');
      setRatings(prev => ({ ...prev, [moduleId]: {} }));
    } catch (err) {
      console.error('Failed to submit rating:', err);
      alert('Failed to submit rating. Please try again.');
    } finally {
      setSubmitting(prev => ({ ...prev, [moduleId]: false }));
    }
  };

  if (loading) return <div>Loading modules...</div>;
  if (error) return <div>{error}</div>;

  const selectedModule = modules.find(module => module.id === parseInt(selectedModuleId));

  return (
    <div className="student-rate-lectures">
      <h3>Rate Lectures</h3>
      {modules.length === 0 ? (
        <p>No modules available for rating.</p>
      ) : (
        <div className="rating-form">
          <div className="module-selector">
            <label>
              Select Lecture to Rate:
              <select
                value={selectedModuleId}
                onChange={(e) => setSelectedModuleId(e.target.value)}
              >
                <option value="">Choose a lecture...</option>
                {modules.map(module => (
                  <option key={module.id} value={module.id}>
                    {module.module_name} - {module.module_code} ({module.courseName})
                  </option>
                ))}
              </select>
            </label>
          </div>

          {selectedModule && (
            <div className="module-details">
              <h4>{selectedModule.module_name}</h4>
              <p><strong>Code:</strong> {selectedModule.module_code}</p>
              <p><strong>Course:</strong> {selectedModule.courseName}</p>
              <p><strong>Lecturer:</strong> {selectedModule.lecturer_name}</p>
              <p><strong>Content:</strong> {selectedModule.content}</p>

              <div className="rating-section">
                <label>
                  Rating (1-5):
                  <select
                    value={ratings[selectedModule.id]?.rating || ''}
                    onChange={(e) => handleRatingChange(selectedModule.id, e.target.value)}
                  >
                    <option value="">Select rating</option>
                    <option value="1">1 - Poor</option>
                    <option value="2">2 - Below Average</option>
                    <option value="3">3 - Average</option>
                    <option value="4">4 - Good</option>
                    <option value="5">5 - Excellent</option>
                  </select>
                </label>

                <label>
                  Comment:
                  <textarea
                    value={ratings[selectedModule.id]?.comment || ''}
                    onChange={(e) => handleCommentChange(selectedModule.id, e.target.value)}
                    placeholder="Optional comment..."
                    rows="3"
                  />
                </label>

                <button
                  onClick={() => submitRating(selectedModule.id)}
                  disabled={submitting[selectedModule.id]}
                  className="submit-rating-btn"
                >
                  {submitting[selectedModule.id] ? 'Submitting...' : 'Submit Rating'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default StudentRateLectures;
