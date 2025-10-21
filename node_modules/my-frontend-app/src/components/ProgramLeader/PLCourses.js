// components/ProgramLeader/PLCourses.js
import axios from 'axios';
import { useEffect, useState } from 'react';
import { useAuth } from '../AuthContext';

function PLCourses() {
  const { user } = useAuth();
  const [courses, setCourses] = useState([]);
  const [lecturers, setLecturers] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [newCourse, setNewCourse] = useState({
    name: '',
    code: '',
    lecturerId: '',
    credits: '',
    semester: ''
  });

  useEffect(() => {
    // Simulate API call
    const mockCourses = [
      {
        id: 1,
        name: 'Web Development',
        code: 'ICT101',
        lecturer: 'Dr. Smith',
        credits: 3,
        semester: 1
      }
    ];
    setCourses(mockCourses);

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

  const handleAddCourse = (e) => {
    e.preventDefault();
    const selectedLecturer = lecturers.find(lect => lect.id === parseInt(newCourse.lecturerId));
    const course = {
      id: courses.length + 1,
      ...newCourse,
      lecturer: selectedLecturer ? selectedLecturer.username : ''
    };
    setCourses([...courses, course]);
    setNewCourse({ name: '', code: '', lecturerId: '', credits: '', semester: '' });
    setShowForm(false);
  };

  return (
    <div className="pl-courses">
      <div className="courses-header">
        <h2>Course Management</h2>
        <button
          onClick={() => setShowForm(true)}
          className="add-course-btn"
        >
          Add New Course
        </button>
      </div>

      <div className="courses-list">
        {courses.map(course => (
          <div key={course.id} className="course-card">
            <h3>{course.name} ({course.code})</h3>
            <p><strong>Lecturer:</strong> {course.lecturer}</p>
            <p><strong>Credits:</strong> {course.credits}</p>
            <p><strong>Semester:</strong> {course.semester}</p>
          </div>
        ))}
      </div>

      {showForm && (
        <div className="modal">
          <div className="modal-content">
            <h3>Add New Course</h3>
            <form onSubmit={handleAddCourse}>
              <div className="form-group">
                <label>Course Name:</label>
                <input
                  type="text"
                  value={newCourse.name}
                  onChange={(e) => setNewCourse({...newCourse, name: e.target.value})}
                  required
                />
              </div>
              <div className="form-group">
                <label>Course Code:</label>
                <input
                  type="text"
                  value={newCourse.code}
                  onChange={(e) => setNewCourse({...newCourse, code: e.target.value})}
                  required
                />
              </div>
              <div className="form-group">
                <label>Lecturer:</label>
                <select
                  value={newCourse.lecturerId}
                  onChange={(e) => setNewCourse({...newCourse, lecturerId: e.target.value})}
                  required
                >
                  <option value="">Select Lecturer</option>
                  {lecturers.map(lecturer => (
                    <option key={lecturer.id} value={lecturer.id}>{lecturer.username}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>Credits:</label>
                <input
                  type="number"
                  value={newCourse.credits}
                  onChange={(e) => setNewCourse({...newCourse, credits: e.target.value})}
                  required
                />
              </div>
              <div className="form-group">
                <label>Semester:</label>
                <select
                  value={newCourse.semester}
                  onChange={(e) => setNewCourse({...newCourse, semester: e.target.value})}
                  required
                >
                  <option value="">Select Semester</option>
                  <option value="1">Semester 1</option>
                  <option value="2">Semester 2</option>
                </select>
              </div>
              <div className="form-actions">
                <button type="submit">Add Course</button>
                <button type="button" onClick={() => setShowForm(false)}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default PLCourses;
