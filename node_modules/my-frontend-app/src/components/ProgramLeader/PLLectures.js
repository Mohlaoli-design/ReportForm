import axios from 'axios';
import { useEffect, useState } from 'react';
import { useAuth } from '../AuthContext';

const PLLectures = () => {
  const { user } = useAuth();
  const [courses, setCourses] = useState([]);
  const [lecturers, setLecturers] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredCourses, setFilteredCourses] = useState([]);
  const [showAssignLecturerModal, setShowAssignLecturerModal] = useState(false);
  const [showAddModuleModal, setShowAddModuleModal] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState(null);

  useEffect(() => {
    const fetchCourses = async () => {
      try {
        const token = localStorage.getItem('token');
        const response = await axios.get('http://localhost:5000/api/courses', {
          headers: { Authorization: `Bearer ${token}` }
        });
        setCourses(response.data);
        setFilteredCourses(response.data);
      } catch (error) {
        console.error('Failed to fetch courses:', error);
      }
    };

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

    if (user && user.role === 'principal_lecturer') {
      fetchCourses();
      fetchLecturers();
    }
  }, [user]);

  useEffect(() => {
    if (searchQuery) {
      const filtered = courses.filter(course =>
        course.course_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        course.course_code.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (course.lecturer_name && course.lecturer_name.toLowerCase().includes(searchQuery.toLowerCase()))
      );
      setFilteredCourses(filtered);
    } else {
      setFilteredCourses(courses);
    }
  }, [searchQuery, courses]);

  const handleAssignLecturer = async () => {
    try {
      const token = localStorage.getItem('token');
      await axios.put(`http://localhost:5000/api/courses/${selectedCourse.id}/assign`, {
        lecturerId: selectedCourse.lecturerId
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      // Find the selected lecturer's name
      const selectedLecturer = lecturers.find(l => l.id == selectedCourse.lecturerId);
      const lecturerName = selectedLecturer ? selectedLecturer.username : 'Not assigned';

      // Update courses state locally
      setCourses(prevCourses =>
        prevCourses.map(course =>
          course.id === selectedCourse.id
            ? { ...course, lecturer_id: selectedCourse.lecturerId, lecturer_name: lecturerName }
            : course
        )
      );

      setShowAssignLecturerModal(false);
      setSelectedCourse(null);
    } catch (error) {
      console.error('Failed to assign lecturer to course:', error);
      alert('Failed to assign lecturer');
    }
  };

  const handleAddModule = async () => {
    try {
      const token = localStorage.getItem('token');
      await axios.post('http://localhost:5000/api/modules', {
        moduleName: selectedCourse.moduleName,
        moduleCode: selectedCourse.moduleCode,
        content: selectedCourse.content,
        courseId: selectedCourse.id,
        lecturerId: selectedCourse.lecturerId || null
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setShowAddModuleModal(false);
      setSelectedCourse(null);
      // Refresh modules if needed, but since this is PLLectures, maybe not necessary
      alert('Module added successfully');
    } catch (error) {
      console.error('Failed to add module:', error);
      alert('Failed to add module');
    }
  };

  if (!user || !['program_leader', 'principal_lecturer'].includes(user.role)) {
    return <div>Access denied</div>;
  }

  return (
    <div className="container mt-4">
      <div className="search-bar mb-3">
        <input
          type="text"
          placeholder="Search by course name, code, or lecturer..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="form-control"
        />
      </div>
      <h2>Courses Management</h2>
      <div className="row">
        {filteredCourses.map(course => (
          <div key={course.id} className="col-md-6 mb-3">
            <div className="card">
              <div className="card-body">
                <h5 className="card-title">{course.course_name}</h5>
                <p className="card-text">Code: {course.course_code}</p>
                <p className="card-text">Lecturer: {course.lecturer_name || 'Not assigned'}</p>
                <button
                  className="btn btn-primary"
                  onClick={() => {
                    setSelectedCourse({...course, lecturerId: course.lecturer_id});
                    setShowAssignLecturerModal(true);
                  }}
                >
                  Assign Lecturer
                </button>
                {user.role === 'program_leader' && (
                  <button
                    className="btn btn-secondary"
                    onClick={() => {
                      setSelectedCourse({...course, moduleName: '', moduleCode: '', content: '', lecturerId: ''});
                      setShowAddModuleModal(true);
                    }}
                  >
                    Add Module
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Assign Lecturer Modal */}
      {showAssignLecturerModal && selectedCourse && (
        <div className="modal show d-block" tabIndex="-1">
          <div className="modal-dialog">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">Assign Lecturer to {selectedCourse.course_name}</h5>
                <button type="button" className="btn-close" onClick={() => setShowAssignLecturerModal(false)}></button>
              </div>
              <div className="modal-body">
                <div className="mb-3">
                  <label className="form-label">Select Lecturer</label>
                  <select
                    className="form-control"
                    value={selectedCourse.lecturerId || ''}
                    onChange={(e) => setSelectedCourse({...selectedCourse, lecturerId: e.target.value})}
                  >
                    <option value="">Select Lecturer</option>
                    {lecturers.map(lecturer => (
                      <option key={lecturer.id} value={lecturer.id}>{lecturer.username}</option>
                    ))}
                  </select>
                  {selectedCourse.lecturer_name && (
                    <small className="text-muted">Currently assigned: {selectedCourse.lecturer_name}</small>
                  )}
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowAssignLecturerModal(false)}>
                  Cancel
                </button>
                <button type="button" className="btn btn-primary" onClick={handleAssignLecturer}>
                  Assign Lecturer
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add Module Modal */}
      {showAddModuleModal && selectedCourse && (
        <div className="modal show d-block" tabIndex="-1">
          <div className="modal-dialog">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">Add Module to {selectedCourse.course_name}</h5>
                <button type="button" className="btn-close" onClick={() => setShowAddModuleModal(false)}></button>
              </div>
              <div className="modal-body">
                <div className="mb-3">
                  <label className="form-label">Module Name</label>
                  <input
                    type="text"
                    className="form-control"
                    value={selectedCourse.moduleName}
                    onChange={(e) => setSelectedCourse({...selectedCourse, moduleName: e.target.value})}
                  />
                </div>
                <div className="mb-3">
                  <label className="form-label">Module Code</label>
                  <input
                    type="text"
                    className="form-control"
                    value={selectedCourse.moduleCode}
                    onChange={(e) => setSelectedCourse({...selectedCourse, moduleCode: e.target.value})}
                  />
                </div>
                <div className="mb-3">
                  <label className="form-label">Module Content</label>
                  <textarea
                    className="form-control"
                    rows="4"
                    value={selectedCourse.content}
                    onChange={(e) => setSelectedCourse({...selectedCourse, content: e.target.value})}
                    placeholder="Enter module content, syllabus, or description..."
                  />
                </div>
                <div className="mb-3">
                  <label className="form-label">Assign Lecturer (Optional)</label>
                  <select
                    className="form-control"
                    value={selectedCourse.lecturerId}
                    onChange={(e) => setSelectedCourse({...selectedCourse, lecturerId: e.target.value})}
                  >
                    <option value="">Select Lecturer</option>
                    {lecturers.map(lecturer => (
                      <option key={lecturer.id} value={lecturer.id}>{lecturer.username}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowAddModuleModal(false)}>
                  Cancel
                </button>
                <button type="button" className="btn btn-primary" onClick={handleAddModule}>
                  Add Module
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Backdrop */}
      {(showAssignLecturerModal || showAddModuleModal) && (
        <div className="modal-backdrop show"></div>
      )}
    </div>
  );
};

export default PLLectures;
