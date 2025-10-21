import axios from 'axios';
import { useEffect, useState } from 'react';
import { useAuth } from './AuthContext';

const Courses = () => {
  const { user } = useAuth();
  const [courses, setCourses] = useState([]);
  const [lecturers, setLecturers] = useState([]);
  // const [modules, setModules] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredCourses, setFilteredCourses] = useState([]);
  const [showAddCourseModal, setShowAddCourseModal] = useState(false);
  const [showAssignLecturerModal, setShowAssignLecturerModal] = useState(false);
  const [showAssignModuleModal, setShowAssignModuleModal] = useState(false);
  const [showEditCourseModal, setShowEditCourseModal] = useState(false);
  const [showEditModuleModal, setShowEditModuleModal] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [selectedModule, setSelectedModule] = useState(null);
  const [newCourse, setNewCourse] = useState({ courseName: '', courseCode: '', lecturerId: '' });
  const [newModule, setNewModule] = useState({ moduleName: '', moduleCode: '', content: '', lecturerId: '' });
  const [editCourse, setEditCourse] = useState({ courseName: '', courseCode: '', lecturerId: '' });
  const [editModule, setEditModule] = useState({ moduleName: '', moduleCode: '', content: '', lecturerId: '' });
  const [modules, setModules] = useState([]);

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
        // Fallback to mock data if API fails
        const mockCourses = [
          { id: 1, course_name: 'Diploma in Information Technology', course_code: 'DIT' },
          { id: 2, course_name: 'Diploma in Business Information Technology', course_code: 'DBIT' },
          { id: 3, course_name: 'Bsc Degree in Business Information Technology', course_code: 'BBIT' }
        ];
        setCourses(mockCourses);
        setFilteredCourses(mockCourses);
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

    const fetchModules = async () => {
      try {
        const token = localStorage.getItem('token');
        const response = await axios.get('http://localhost:5000/api/modules', {
          headers: { Authorization: `Bearer ${token}` }
        });
        setModules(response.data);
      } catch (error) {
        console.error('Failed to fetch modules:', error);
      }
    };

    if (user) {
      fetchCourses();
      fetchModules();
      if (user.role === 'program_leader' || user.role === 'principal_lecturer') {
        fetchLecturers();
      }
    }
  }, [user]);

  useEffect(() => {
    if (searchQuery) {
      const filtered = courses.filter(course =>
        course.course_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        course.course_code.toLowerCase().includes(searchQuery.toLowerCase())
      );
      setFilteredCourses(filtered);
    } else {
      setFilteredCourses(courses);
    }
  }, [searchQuery, courses]);

  // const handleSearch = async () => {
  //   if (searchQuery.trim()) {
  //     try {
  //       const token = localStorage.getItem('token');
  //       const response = await axios.get(`http://localhost:5000/api/courses/search/${searchQuery}`, {
  //         headers: { Authorization: `Bearer ${token}` }
  //       });
  //       setFilteredCourses(response.data);
  //     } catch (error) {
  //       console.error('Search failed:', error);
  //       // Fallback to local filtering
  //       const filtered = courses.filter(course =>
  //         course.course_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
  //         course.course_code.toLowerCase().includes(searchQuery.toLowerCase())
  //       );
  //       setFilteredCourses(filtered);
  //     }
  //   } else {
  //     setFilteredCourses(courses);
  //   }
  // };

  const handleAddCourse = async () => {
    try {
      const token = localStorage.getItem('token');
      await axios.post('http://localhost:5000/api/courses', {
        courseName: newCourse.courseName,
        courseCode: newCourse.courseCode,
        lecturerId: newCourse.lecturerId || null
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setShowAddCourseModal(false);
      setNewCourse({ courseName: '', courseCode: '', lecturerId: '' });
      // Refresh courses
      window.location.reload();
    } catch (error) {
      console.error('Failed to add course:', error);
      alert('Failed to add course');
    }
  };

  const handleAssignLecturer = async () => {
    try {
      const token = localStorage.getItem('token');
      await axios.put(`http://localhost:5000/api/courses/${selectedCourse.id}/assign`, {
        lecturerId: selectedCourse.lecturerId
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setShowAssignLecturerModal(false);
      setSelectedCourse(null);
      // Refresh courses
      window.location.reload();
    } catch (error) {
      console.error('Failed to assign lecturer:', error);
      alert('Failed to assign lecturer');
    }
  };

  const handleAddModule = async () => {
    try {
      const token = localStorage.getItem('token');
      await axios.post('http://localhost:5000/api/modules', {
        moduleName: newModule.moduleName,
        moduleCode: newModule.moduleCode,
        content: newModule.content,
        courseId: selectedCourse.id,
        lecturerId: newModule.lecturerId || null
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setShowAssignModuleModal(false);
      setSelectedCourse(null);
      setNewModule({ moduleName: '', moduleCode: '', content: '', lecturerId: '' });
      // Refresh modules
      const response = await axios.get('http://localhost:5000/api/modules', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setModules(response.data);
      alert('Module added successfully');
    } catch (error) {
      console.error('Failed to add module:', error);
      alert('Failed to add module');
    }
  };

  const handleEditCourse = (course) => {
    setSelectedCourse(course);
    setEditCourse({
      courseName: course.course_name,
      courseCode: course.course_code,
      lecturerId: course.lecturer_id || ''
    });
    setShowEditCourseModal(true);
  };

  const handleUpdateCourse = async () => {
    try {
      const token = localStorage.getItem('token');
      await axios.put(`http://localhost:5000/api/courses/${selectedCourse.id}`, {
        courseName: editCourse.courseName,
        courseCode: editCourse.courseCode,
        lecturerId: editCourse.lecturerId || null
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setShowEditCourseModal(false);
      setSelectedCourse(null);
      // Refresh courses
      const response = await axios.get('http://localhost:5000/api/courses', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setCourses(response.data);
      setFilteredCourses(response.data);
      alert('Course updated successfully');
    } catch (error) {
      console.error('Failed to update course:', error);
      alert('Failed to update course');
    }
  };

  const handleDeleteCourse = async (courseId) => {
    if (!window.confirm('Are you sure you want to delete this course? This will also delete all associated modules. This action cannot be undone.')) {
      return;
    }
    try {
      const token = localStorage.getItem('token');
      await axios.delete(`http://localhost:5000/api/courses/${courseId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      // Refresh courses and modules
      const coursesResponse = await axios.get('http://localhost:5000/api/courses', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setCourses(coursesResponse.data);
      setFilteredCourses(coursesResponse.data);
      const modulesResponse = await axios.get('http://localhost:5000/api/modules', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setModules(modulesResponse.data);
      alert('Course deleted successfully');
    } catch (error) {
      console.error('Failed to delete course:', error);
      alert('Failed to delete course');
    }
  };

  const handleEditModule = (module) => {
    setSelectedModule(module);
    setEditModule({
      moduleName: module.module_name,
      moduleCode: module.module_code,
      content: module.content,
      lecturerId: module.lecturer_id || ''
    });
    setShowEditModuleModal(true);
  };

  const handleUpdateModule = async () => {
    try {
      const token = localStorage.getItem('token');
      await axios.put(`http://localhost:5000/api/modules/${selectedModule.id}`, {
        moduleName: editModule.moduleName,
        moduleCode: editModule.moduleCode,
        content: editModule.content,
        lecturerId: editModule.lecturerId || null
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setShowEditModuleModal(false);
      setSelectedModule(null);
      // Refresh modules
      const response = await axios.get('http://localhost:5000/api/modules', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setModules(response.data);
      alert('Module updated successfully');
    } catch (error) {
      console.error('Failed to update module:', error);
      alert('Failed to update module');
    }
  };

  const handleDeleteModule = async (moduleId) => {
    if (!window.confirm('Are you sure you want to delete this module? This action cannot be undone.')) {
      return;
    }
    try {
      const token = localStorage.getItem('token');
      await axios.delete(`http://localhost:5000/api/modules/${moduleId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      // Refresh modules
      const response = await axios.get('http://localhost:5000/api/modules', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setModules(response.data);
      alert('Module deleted successfully');
    } catch (error) {
      console.error('Failed to delete module:', error);
      alert('Failed to delete module');
    }
  };

  if (!user) return <div>Please login</div>;

  return (
    <div className="container mt-4">
      <h2>Courses</h2>
      <div className="search-bar mb-3">
        <input
          type="text"
          placeholder="Search by course name or code..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="form-control"
        />
      </div>
      {user.role === 'program_leader' && (
        <button className="btn btn-primary mb-3" onClick={() => setShowAddCourseModal(true)}>
          Add Course
        </button>
      )}
      <div className="row">
        {filteredCourses.map(course => (
          <div key={course.id} className="col-md-4 mb-3">
            <div className="card">
              <div className="card-body">
                <h5 className="card-title">{course.course_name}</h5>
                <p className="card-text">Code: {course.course_code}</p>
                {course.lecturer_name && <p className="card-text">Lecturer: {course.lecturer_name}</p>}
                {user.role === 'program_leader' && (
                  <>
                    <button
                      className="btn btn-sm btn-warning me-2"
                      onClick={() => handleEditCourse(course)}
                    >
                      Edit
                    </button>
                    <button
                      className="btn btn-sm btn-danger me-2"
                      onClick={() => handleDeleteCourse(course.id)}
                    >
                      Delete
                    </button>
                  </>
                )}
                {(user.role === 'program_leader' || user.role === 'principal_lecturer') && (
                  <button
                    className="btn btn-sm btn-outline-primary me-2"
                    onClick={() => {
                      setSelectedCourse(course);
                      setShowAssignLecturerModal(true);
                    }}
                  >
                    Assign Lecturer
                  </button>
                )}
                {user.role === 'program_leader' && (
                  <button
                    className="btn btn-sm btn-outline-secondary"
                    onClick={() => {
                      setSelectedCourse(course);
                      setShowAssignModuleModal(true);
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

      {/* Modules Section */}
      {user.role === 'program_leader' && modules.length > 0 && (
        <div className="mt-5">
          <h3>Modules</h3>
          <div className="row">
            {modules.map(module => (
              <div key={module.id} className="col-md-6 mb-3">
                <div className="card">
                  <div className="card-body">
                    <h6 className="card-title">{module.module_name}</h6>
                    <p className="card-text">Code: {module.module_code}</p>
                    <p className="card-text">Course: {module.course_name}</p>
                    {module.lecturer_name && <p className="card-text">Lecturer: {module.lecturer_name}</p>}
                    <div className="d-flex gap-2">
                      <button
                        className="btn btn-sm btn-warning"
                        onClick={() => handleEditModule(module)}
                      >
                        Edit
                      </button>
                      <button
                        className="btn btn-sm btn-danger"
                        onClick={() => handleDeleteModule(module.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Add Course Modal */}
      {showAddCourseModal && (
        <div className="modal show d-block" tabIndex="-1">
          <div className="modal-dialog">
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h5 className="modal-title">Add New Course</h5>
                <button type="button" className="btn-close" onClick={() => setShowAddCourseModal(false)}></button>
              </div>
              <div className="modal-body">
                <div className="mb-3">
                  <label className="form-label">Course Name</label>
                  <input
                    type="text"
                    className="form-control"
                    value={newCourse.courseName}
                    onChange={(e) => setNewCourse({...newCourse, courseName: e.target.value})}
                  />
                </div>
                <div className="mb-3">
                  <label className="form-label">Course Code</label>
                  <input
                    type="text"
                    className="form-control"
                    value={newCourse.courseCode}
                    onChange={(e) => setNewCourse({...newCourse, courseCode: e.target.value})}
                  />
                </div>
                <div className="mb-3">
                  <label className="form-label">Assign Lecturer (Optional)</label>
                  <select
                    className="form-control"
                    value={newCourse.lecturerId}
                    onChange={(e) => setNewCourse({...newCourse, lecturerId: e.target.value})}
                  >
                    <option value="">Select Lecturer</option>
                    {lecturers.map(lecturer => (
                      <option key={lecturer.id} value={lecturer.id}>{lecturer.username}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowAddCourseModal(false)}>
                  Cancel
                </button>
                <button type="button" className="btn btn-primary" onClick={handleAddCourse}>
                  Add Course
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Assign Lecturer Modal */}
      {showAssignLecturerModal && selectedCourse && (
        <div className="modal show d-block" tabIndex="-1">
          <div className="modal-dialog">
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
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
      {showAssignModuleModal && selectedCourse && (
        <div className="modal show d-block" tabIndex="-1">
          <div className="modal-dialog">
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h5 className="modal-title">Add Module to {selectedCourse.course_name}</h5>
                <button type="button" className="btn-close" onClick={() => setShowAssignModuleModal(false)}></button>
              </div>
              <div className="modal-body">
                <div className="mb-3">
                  <label className="form-label">Module Name</label>
                  <input
                    type="text"
                    className="form-control"
                    value={newModule.moduleName}
                    onChange={(e) => setNewModule({...newModule, moduleName: e.target.value})}
                  />
                </div>
                <div className="mb-3">
                  <label className="form-label">Module Code</label>
                  <input
                    type="text"
                    className="form-control"
                    value={newModule.moduleCode}
                    onChange={(e) => setNewModule({...newModule, moduleCode: e.target.value})}
                  />
                </div>
                <div className="mb-3">
                  <label className="form-label">Module Content</label>
                  <textarea
                    className="form-control"
                    rows="4"
                    value={newModule.content}
                    onChange={(e) => setNewModule({...newModule, content: e.target.value})}
                    placeholder="Enter module content, syllabus, or description..."
                  />
                </div>
                <div className="mb-3">
                  <label className="form-label">Assign Lecturer (Optional)</label>
                  <select
                    className="form-control"
                    value={newModule.lecturerId}
                    onChange={(e) => setNewModule({...newModule, lecturerId: e.target.value})}
                  >
                    <option value="">Select Lecturer</option>
                    {lecturers.map(lecturer => (
                      <option key={lecturer.id} value={lecturer.id}>{lecturer.username}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowAssignModuleModal(false)}>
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

      {/* Edit Course Modal */}
      {showEditCourseModal && selectedCourse && (
        <div className="modal show d-block" tabIndex="-1">
          <div className="modal-dialog">
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h5 className="modal-title">Edit Course</h5>
                <button type="button" className="btn-close" onClick={() => setShowEditCourseModal(false)}></button>
              </div>
              <div className="modal-body">
                <div className="mb-3">
                  <label className="form-label">Course Name</label>
                  <input
                    type="text"
                    className="form-control"
                    value={editCourse.courseName}
                    onChange={(e) => setEditCourse({...editCourse, courseName: e.target.value})}
                    required
                  />
                </div>
                <div className="mb-3">
                  <label className="form-label">Course Code</label>
                  <input
                    type="text"
                    className="form-control"
                    value={editCourse.courseCode}
                    onChange={(e) => setEditCourse({...editCourse, courseCode: e.target.value})}
                    required
                  />
                </div>
                <div className="mb-3">
                  <label className="form-label">Assign Lecturer (Optional)</label>
                  <select
                    className="form-control"
                    value={editCourse.lecturerId}
                    onChange={(e) => setEditCourse({...editCourse, lecturerId: e.target.value})}
                  >
                    <option value="">Select Lecturer</option>
                    {lecturers.map(lecturer => (
                      <option key={lecturer.id} value={lecturer.id}>{lecturer.username}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditCourseModal(false)}>
                  Cancel
                </button>
                <button type="button" className="btn btn-primary" onClick={handleUpdateCourse}>
                  Update Course
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Module Modal */}
      {showEditModuleModal && selectedModule && (
        <div className="modal show d-block" tabIndex="-1">
          <div className="modal-dialog">
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h5 className="modal-title">Edit Module</h5>
                <button type="button" className="btn-close" onClick={() => setShowEditModuleModal(false)}></button>
              </div>
              <div className="modal-body">
                <div className="mb-3">
                  <label className="form-label">Module Name</label>
                  <input
                    type="text"
                    className="form-control"
                    value={editModule.moduleName}
                    onChange={(e) => setEditModule({...editModule, moduleName: e.target.value})}
                    required
                  />
                </div>
                <div className="mb-3">
                  <label className="form-label">Module Code</label>
                  <input
                    type="text"
                    className="form-control"
                    value={editModule.moduleCode}
                    onChange={(e) => setEditModule({...editModule, moduleCode: e.target.value})}
                    required
                  />
                </div>
                <div className="mb-3">
                  <label className="form-label">Module Content</label>
                  <textarea
                    className="form-control"
                    rows="4"
                    value={editModule.content}
                    onChange={(e) => setEditModule({...editModule, content: e.target.value})}
                    placeholder="Enter module content, syllabus, or description..."
                    required
                  />
                </div>
                <div className="mb-3">
                  <label className="form-label">Assign Lecturer (Optional)</label>
                  <select
                    className="form-control"
                    value={editModule.lecturerId}
                    onChange={(e) => setEditModule({...editModule, lecturerId: e.target.value})}
                  >
                    <option value="">Select Lecturer</option>
                    {lecturers.map(lecturer => (
                      <option key={lecturer.id} value={lecturer.id}>{lecturer.username}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModuleModal(false)}>
                  Cancel
                </button>
                <button type="button" className="btn btn-primary" onClick={handleUpdateModule}>
                  Update Module
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Backdrop */}
      {(showAddCourseModal || showAssignLecturerModal || showAssignModuleModal || showEditCourseModal || showEditModuleModal) && (
        <div
          className="modal-backdrop show"
          onClick={() => {
            setShowAddCourseModal(false);
            setShowAssignLecturerModal(false);
            setShowAssignModuleModal(false);
            setShowEditCourseModal(false);
            setShowEditModuleModal(false);
          }}
        ></div>
      )}
    </div>
  );
};

export default Courses;
