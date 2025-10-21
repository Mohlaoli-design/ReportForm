import axios from 'axios';
import { useEffect, useState } from 'react';
import { useAuth } from './AuthContext';
import PLMonitoring from './ProgramLeader/PLMonitoring';
import PLReports from './ProgramLeader/PLReports';

const Lectures = () => {
  const { user } = useAuth();
  const [modules, setModules] = useState([]);
  // const [courses, setCourses] = useState([]);
  const [lecturers, setLecturers] = useState([]);
  const [classes, setClasses] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredModules, setFilteredModules] = useState([]);
  const [filteredClasses, setFilteredClasses] = useState([]);
  const [showAssignLecturerModal, setShowAssignLecturerModal] = useState(false);
  const [showEditContentModal, setShowEditContentModal] = useState(false);
  const [showAddClassModal, setShowAddClassModal] = useState(false);
  const [showEditClassModal, setShowEditClassModal] = useState(false);
  const [selectedModule, setSelectedModule] = useState(null);
  const [selectedClass, setSelectedClass] = useState(null);
  const [activeView, setActiveView] = useState('modules'); // 'modules', 'classes', 'monitoring', 'reports'

  useEffect(() => {
    const fetchModules = async () => {
      try {
        const token = localStorage.getItem('token');
        // Fetch all courses first
        const coursesResponse = await axios.get('http://localhost:5000/api/courses', {
          headers: { Authorization: `Bearer ${token}` }
        });
        // setCourses(coursesResponse.data);

        // Fetch modules for each course
        const allModules = [];
        for (const course of coursesResponse.data) {
          try {
            const modulesResponse = await axios.get(`http://localhost:5000/api/courses/${course.id}/modules`, {
              headers: { Authorization: `Bearer ${token}` }
            });
            allModules.push(...modulesResponse.data);
          } catch (error) {
            console.error(`Failed to fetch modules for course ${course.id}:`, error);
          }
        }
        setModules(allModules);
        setFilteredModules(allModules);
      } catch (error) {
        console.error('Failed to fetch modules:', error);
        // Fallback to mock data if API fails
        const mockModules = [
          { id: 1, module_name: 'Introduction to IT', module_code: 'IT101', lecturer_name: 'Prof BOKANG', course_name: 'DIT' },
          { id: 2, module_name: 'Business Systems', module_code: 'BS101', lecturer_name: 'Dr SANTI', course_name: 'DBIT' },
          { id: 3, module_name: 'Advanced Programming', module_code: 'AP101', lecturer_name: 'Mr THABO', course_name: 'BBIT' }
        ];
        setModules(mockModules);
        setFilteredModules(mockModules);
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

    const fetchClasses = async () => {
      try {
        const token = localStorage.getItem('token');
        const response = await axios.get('http://localhost:5000/api/classes', {
          headers: { Authorization: `Bearer ${token}` }
        });
        setClasses(response.data);
        setFilteredClasses(response.data);
      } catch (error) {
        console.error('Failed to fetch classes:', error);
        // Fallback to mock data if API fails
        const mockClasses = [
          { id: 1, class_name: 'DIT Semester 1', lecturer_name: 'Prof BOKANG', faculty: 'ICT' },
          { id: 2, class_name: 'DBIT Semester 2', lecturer_name: 'KOLOI', faculty: 'ICT' },
          { id: 3, class_name: 'BBIT Semester 3', lecturer_name: 'THUSO', faculty: 'ICT' }
        ];
        setClasses(mockClasses);
        setFilteredClasses(mockClasses);
      }
    };

    if (user && (user.role === 'program_leader' || user.role === 'principal_lecturer')) {
      fetchModules();
      fetchClasses();
      if (user.role === 'program_leader') {
        fetchLecturers();
      }
    }
  }, [user]);

  useEffect(() => {
    if (searchQuery) {
      const filtered = modules.filter(module =>
        module.module_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        module.module_code.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (module.lecturer_name && module.lecturer_name.toLowerCase().includes(searchQuery.toLowerCase())) ||
        module.course_name.toLowerCase().includes(searchQuery.toLowerCase())
      );
      setFilteredModules(filtered);
    } else {
      setFilteredModules(modules);
    }
  }, [searchQuery, modules]);

  useEffect(() => {
    if (searchQuery) {
      const filtered = classes.filter(cls =>
        cls.class_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (cls.lecturer_name && cls.lecturer_name.toLowerCase().includes(searchQuery.toLowerCase())) ||
        cls.faculty.toLowerCase().includes(searchQuery.toLowerCase())
      );
      setFilteredClasses(filtered);
    } else {
      setFilteredClasses(classes);
    }
  }, [searchQuery, classes]);

  const handleAssignLecturer = async () => {
    try {
      const token = localStorage.getItem('token');
      await axios.put(`http://localhost:5000/api/modules/${selectedModule.id}/assign`, {
        lecturerId: selectedModule.lecturerId
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      // Find the selected lecturer's name
      const selectedLecturer = lecturers.find(l => l.id == selectedModule.lecturerId);
      const lecturerName = selectedLecturer ? selectedLecturer.username : 'Not assigned';

      // Update modules state locally
      setModules(prevModules =>
        prevModules.map(module =>
          module.id === selectedModule.id
            ? { ...module, lecturer_id: selectedModule.lecturerId, lecturer_name: lecturerName }
            : module
        )
      );

      setShowAssignLecturerModal(false);
      setSelectedModule(null);
    } catch (error) {
      console.error('Failed to assign lecturer to module:', error);
      alert('Failed to assign lecturer');
    }
  };

  const handleEditContent = async () => {
    try {
      const token = localStorage.getItem('token');
      const updateData = {};

      if (selectedModule.content !== undefined) {
        updateData.content = selectedModule.content;
      }
      if (selectedModule.lecturerId !== undefined) {
        updateData.lecturerId = selectedModule.lecturerId;
      }

      await axios.put(`http://localhost:5000/api/modules/${selectedModule.id}`, updateData, {
        headers: { Authorization: `Bearer ${token}` }
      });

      // Update local state instead of reloading
      setModules(prevModules =>
        prevModules.map(module =>
          module.id === selectedModule.id
            ? {
                ...module,
                content: selectedModule.content || module.content,
                lecturer_id: selectedModule.lecturerId || module.lecturer_id,
                lecturer_name: selectedModule.lecturerId
                  ? lecturers.find(l => l.id == selectedModule.lecturerId)?.username || module.lecturer_name
                  : module.lecturer_name
              }
            : module
        )
      );

      setShowEditContentModal(false);
      setSelectedModule(null);
    } catch (error) {
      console.error('Failed to update module:', error);
      alert('Failed to update module');
    }
  };

  const handleDeleteModule = async (moduleId) => {
    try {
      const token = localStorage.getItem('token');
      await axios.delete(`http://localhost:5000/api/modules/${moduleId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      // Refresh modules
      window.location.reload();
    } catch (error) {
      console.error('Failed to delete module:', error);
      alert('Failed to delete module');
    }
  };

  const handleAddClass = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.post('http://localhost:5000/api/classes', {
        className: selectedClass.className,
        lecturerId: selectedClass.lecturerId
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      // Add new class to state
      const newClass = {
        id: response.data.classId,
        class_name: selectedClass.className,
        lecturer_id: selectedClass.lecturerId,
        lecturer_name: lecturers.find(l => l.id == selectedClass.lecturerId)?.username || 'Not assigned',
        faculty: user.faculty
      };
      setClasses(prevClasses => [...prevClasses, newClass]);

      setShowAddClassModal(false);
      setSelectedClass(null);
    } catch (error) {
      console.error('Failed to add class:', error);
      alert('Failed to add class');
    }
  };

  const handleEditClass = async () => {
    try {
      const token = localStorage.getItem('token');
      const updateData = { className: selectedClass.className };
      if (selectedClass.lecturerId !== undefined) {
        updateData.lecturerId = selectedClass.lecturerId;
      }

      await axios.put(`http://localhost:5000/api/classes/${selectedClass.id}`, updateData, {
        headers: { Authorization: `Bearer ${token}` }
      });

      // Update local state
      setClasses(prevClasses =>
        prevClasses.map(cls =>
          cls.id === selectedClass.id
            ? {
                ...cls,
                class_name: selectedClass.className,
                lecturer_id: selectedClass.lecturerId || cls.lecturer_id,
                lecturer_name: selectedClass.lecturerId
                  ? lecturers.find(l => l.id == selectedClass.lecturerId)?.username || cls.lecturer_name
                  : cls.lecturer_name
              }
            : cls
        )
      );

      setShowEditClassModal(false);
      setSelectedClass(null);
    } catch (error) {
      console.error('Failed to update class:', error);
      alert('Failed to update class');
    }
  };

  const handleDeleteClass = async (classId) => {
    try {
      const token = localStorage.getItem('token');
      await axios.delete(`http://localhost:5000/api/classes/${classId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      // Remove from local state
      setClasses(prevClasses => prevClasses.filter(cls => cls.id !== classId));

    } catch (error) {
      console.error('Failed to delete class:', error);
      alert('Failed to delete class');
    }
  };

  const handleAssignLecturerToClass = async () => {
    try {
      const token = localStorage.getItem('token');
      await axios.put(`http://localhost:5000/api/classes/${selectedClass.id}/assign`, {
        lecturerId: selectedClass.lecturerId
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      // Update local state
      setClasses(prevClasses =>
        prevClasses.map(cls =>
          cls.id === selectedClass.id
            ? {
                ...cls,
                lecturer_id: selectedClass.lecturerId,
                lecturer_name: lecturers.find(l => l.id == selectedClass.lecturerId)?.username || 'Not assigned'
              }
            : cls
        )
      );

      setShowEditClassModal(false);
      setSelectedClass(null);
    } catch (error) {
      console.error('Failed to assign lecturer to class:', error);
      alert('Failed to assign lecturer');
    }
  };

  if (!user || !['program_leader', 'principal_lecturer'].includes(user.role)) {
    return <div>Access denied</div>;
  }

  return (
    <div className="container mt-4">
      {activeView === 'modules' && (
        <div className="search-bar mb-3">
          <input
            type="text"
            placeholder="Search by module name, code, lecturer, or course..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="form-control"
          />
        </div>
      )}
      <h2>Lectures Management</h2>

      {/* Navigation Tabs */}
      <div className="nav nav-tabs mb-4">
        <button
          className={`nav-link ${activeView === 'modules' ? 'active' : ''}`}
          onClick={() => setActiveView('modules')}
        >
          Modules
        </button>
        <button
          className={`nav-link ${activeView === 'classes' ? 'active' : ''}`}
          onClick={() => setActiveView('classes')}
        >
          Classes
        </button>
        <button
          className={`nav-link ${activeView === 'monitoring' ? 'active' : ''}`}
          onClick={() => setActiveView('monitoring')}
        >
          Monitoring
        </button>
        <button
          className={`nav-link ${activeView === 'reports' ? 'active' : ''}`}
          onClick={() => setActiveView('reports')}
        >
          View Reports
        </button>
      </div>

      {/* Modules View */}
      {activeView === 'modules' && (
        <>
          <h3>Modules</h3>
          <div className="row">
        {filteredModules.map(module => (
          <div key={module.id} className="col-md-6 mb-3">
            <div className="card">
              <div className="card-body">
                <h5 className="card-title">{module.module_name}</h5>
                <p className="card-text">Code: {module.module_code}</p>
                <p className="card-text">Course: {module.course_name}</p>
                <p className="card-text">Lecturer: {module.lecturer_name || 'Not assigned'}</p>
                {module.content && <p className="card-text"><strong>Content:</strong> {module.content}</p>}
                <div className="d-flex gap-2">
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={() => {
                      setSelectedModule({...module});
                      setShowAssignLecturerModal(true);
                    }}
                  >
                    Assign Lecturer
                  </button>
                  <button
                    className="btn btn-info btn-sm"
                    onClick={() => {
                      setSelectedModule({...module});
                      setShowEditContentModal(true);
                    }}
                  >
                    Edit Content
                  </button>
                  <button
                    className="btn btn-danger btn-sm"
                    onClick={() => {
                      if (window.confirm(`Are you sure you want to delete the module "${module.module_name}"?`)) {
                        handleDeleteModule(module.id);
                      }
                    }}
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}
          </div>
        </>
      )}

      {/* Classes View */}
      {activeView === 'classes' && (
        <>
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h3>Classes</h3>
            <button
              className="btn btn-primary"
              onClick={() => {
                setSelectedClass({ className: '', lecturerId: '' });
                setShowAddClassModal(true);
              }}
            >
              Add Class
            </button>
          </div>
          <div className="row">
            {filteredClasses.map(cls => (
              <div key={cls.id} className="col-md-6 mb-3">
                <div className="card">
                  <div className="card-body">
                    <h5 className="card-title">{cls.class_name}</h5>
                    <p className="card-text">Lecturer: {cls.lecturer_name || 'Not assigned'}</p>
                    <p className="card-text">Faculty: {cls.faculty}</p>
                    <div className="d-flex gap-2">
                      <button
                        className="btn btn-info btn-sm"
                        onClick={() => {
                          setSelectedClass({...cls});
                          setShowEditClassModal(true);
                        }}
                      >
                        Edit
                      </button>
                      <button
                        className="btn btn-danger btn-sm"
                        onClick={() => {
                          if (window.confirm(`Are you sure you want to delete the class "${cls.class_name}"?`)) {
                            handleDeleteClass(cls.id);
                          }
                        }}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Monitoring View */}
      {activeView === 'monitoring' && (
        <PLMonitoring />
      )}

      {/* Reports View */}
      {activeView === 'reports' && (
        <PLReports />
      )}

      {/* Assign Lecturer Modal */}
      {showAssignLecturerModal && selectedModule && (
        <div className="modal show d-block" tabIndex="-1">
          <div className="modal-dialog">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">Assign Lecturer to {selectedModule.module_name}</h5>
                <button type="button" className="btn-close" onClick={() => setShowAssignLecturerModal(false)}></button>
              </div>
              <div className="modal-body">
                <div className="mb-3">
                  <label className="form-label">Select Lecturer</label>
                  <select
                    className="form-control"
                    value={selectedModule.lecturerId || ''}
                    onChange={(e) => setSelectedModule({...selectedModule, lecturerId: e.target.value})}
                  >
                    <option value="">Select Lecturer</option>
                    {lecturers.map(lecturer => (
                      <option key={lecturer.id} value={lecturer.id}>{lecturer.username}</option>
                    ))}
                  </select>
                  {selectedModule.lecturer_name && (
                    <small className="text-muted">Currently assigned: {selectedModule.lecturer_name}</small>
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

      {/* Edit Content Modal */}
      {showEditContentModal && selectedModule && (
        <div className="modal show d-block" tabIndex="-1">
          <div className="modal-dialog">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">Edit Content for {selectedModule.module_name}</h5>
                <button type="button" className="btn-close" onClick={() => setShowEditContentModal(false)}></button>
              </div>
              <div className="modal-body">
                <div className="mb-3">
                  <label className="form-label">Module Content</label>
                  <textarea
                    className="form-control"
                    rows="6"
                    value={selectedModule.content || ''}
                    onChange={(e) => setSelectedModule({...selectedModule, content: e.target.value})}
                    placeholder="Enter module content, syllabus, or description..."
                  />
                </div>
                <div className="mb-3">
                  <label className="form-label">Assign Lecturer (Optional)</label>
                  <select
                    className="form-control"
                    value={selectedModule.lecturerId || ''}
                    onChange={(e) => setSelectedModule({...selectedModule, lecturerId: e.target.value})}
                  >
                    <option value="">Select Lecturer</option>
                    {lecturers.map(lecturer => (
                      <option key={lecturer.id} value={lecturer.id}>{lecturer.username}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditContentModal(false)}>
                  Cancel
                </button>
                <button type="button" className="btn btn-primary" onClick={handleEditContent}>
                  Save Changes
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add Class Modal */}
      {showAddClassModal && selectedClass && (
        <div className="modal show d-block" tabIndex="-1">
          <div className="modal-dialog">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">Add New Class</h5>
                <button type="button" className="btn-close" onClick={() => setShowAddClassModal(false)}></button>
              </div>
              <div className="modal-body">
                <div className="mb-3">
                  <label className="form-label">Class Name</label>
                  <input
                    type="text"
                    className="form-control"
                    value={selectedClass.className}
                    onChange={(e) => setSelectedClass({...selectedClass, className: e.target.value})}
                    placeholder="Enter class name..."
                    required
                  />
                </div>
                <div className="mb-3">
                  <label className="form-label">Assign Lecturer (Optional)</label>
                  <select
                    className="form-control"
                    value={selectedClass.lecturerId || ''}
                    onChange={(e) => setSelectedClass({...selectedClass, lecturerId: e.target.value})}
                  >
                    <option value="">Select Lecturer</option>
                    {lecturers.map(lecturer => (
                      <option key={lecturer.id} value={lecturer.id}>{lecturer.username}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowAddClassModal(false)}>
                  Cancel
                </button>
                <button type="button" className="btn btn-primary" onClick={handleAddClass}>
                  Add Class
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Class Modal */}
      {showEditClassModal && selectedClass && (
        <div className="modal show d-block" tabIndex="-1">
          <div className="modal-dialog">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">Edit Class: {selectedClass.class_name}</h5>
                <button type="button" className="btn-close" onClick={() => setShowEditClassModal(false)}></button>
              </div>
              <div className="modal-body">
                <div className="mb-3">
                  <label className="form-label">Class Name</label>
                  <input
                    type="text"
                    className="form-control"
                    value={selectedClass.className || selectedClass.class_name}
                    onChange={(e) => setSelectedClass({...selectedClass, className: e.target.value})}
                    placeholder="Enter class name..."
                    required
                  />
                </div>
                <div className="mb-3">
                  <label className="form-label">Assign Lecturer</label>
                  <select
                    className="form-control"
                    value={selectedClass.lecturerId || selectedClass.lecturer_id || ''}
                    onChange={(e) => setSelectedClass({...selectedClass, lecturerId: e.target.value})}
                  >
                    <option value="">Select Lecturer</option>
                    {lecturers.map(lecturer => (
                      <option key={lecturer.id} value={lecturer.id}>{lecturer.username}</option>
                    ))}
                  </select>
                  {selectedClass.lecturer_name && (
                    <small className="text-muted">Currently assigned: {selectedClass.lecturer_name}</small>
                  )}
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditClassModal(false)}>
                  Cancel
                </button>
                <button type="button" className="btn btn-primary" onClick={handleEditClass}>
                  Save Changes
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Backdrop */}
      {(showAssignLecturerModal || showEditContentModal || showAddClassModal || showEditClassModal) && (
        <div className="modal-backdrop show"></div>
      )}
    </div>
  );
};

export default Lectures;
