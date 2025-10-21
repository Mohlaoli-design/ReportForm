import axios from 'axios';
import { useEffect, useState } from 'react';
import { useAuth } from '../AuthContext';
import './StudentLectures.css';

const StudentLectures = () => {
  const { user } = useAuth();
  const [modules, setModules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredModules, setFilteredModules] = useState([]);

  useEffect(() => {
    const fetchModules = async () => {
      try {
        const token = localStorage.getItem('token');
        // Fetch all courses first
        const coursesResponse = await axios.get('http://localhost:5000/api/courses', {
          headers: { Authorization: `Bearer ${token}` }
        });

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
        setError('Failed to load lectures');
        // Fallback to mock data if API fails
        const mockModules = [
          { id: 1, module_name: 'Introduction to IT', module_code: 'IT101', lecturer_name: 'Prof BOKANG', course_name: 'DIT', content: 'Basic IT concepts and fundamentals' },
          { id: 2, module_name: 'Business Systems', module_code: 'BS101', lecturer_name: 'Dr SANTI', course_name: 'DBIT', content: 'Business systems analysis and design' },
          { id: 3, module_name: 'Advanced Programming', module_code: 'AP101', lecturer_name: 'Mr THABO', course_name: 'BBIT', content: 'Advanced programming techniques' }
        ];
        setModules(mockModules);
        setFilteredModules(mockModules);
      } finally {
        setLoading(false);
      }
    };

    if (user) {
      fetchModules();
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

  if (loading) return <div>Loading lectures...</div>;
  if (error) return <div>{error}</div>;

  return (
    <div className="student-lectures">
      <h3>My Lectures</h3>
      <div className="search-bar mb-3">
        <input
          type="text"
          placeholder="Search by module name, code, lecturer, or course..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="form-control"
        />
      </div>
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
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default StudentLectures;
