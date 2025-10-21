import { useAuth } from './AuthContext';
import './Sidebar.css';

const Sidebar = ({ activeSection, onSectionChange }) => {
  const { user } = useAuth();

  const getSidebarLinks = () => {
    switch (user.role) {
      case 'student':
        return [
          { id: 'rating', label: 'Rating' },
          { id: 'rate-lectures', label: 'Rate Lectures' },
          { id: 'view-ratings', label: 'View Ratings' },
          { id: 'monitoring', label: 'Monitoring' }
        ];
      case 'lecturer':
        return [
          { id: 'classes', label: 'Classes' },
          { id: 'reports', label: 'Reports' },
          { id: 'monitoring', label: 'Monitoring' },
          { id: 'rating', label: 'Rating' }
        ];
      case 'principal_lecturer':
        return [
          { id: 'courses', label: 'Courses' },
          { id: 'reports', label: 'Reports' },
          { id: 'monitoring', label: 'Monitoring' },
          { id: 'rating', label: 'Rating' },
          { id: 'classes', label: 'Classes' }
        ];
      case 'program_leader':
        return [
          { id: 'overview', label: 'Overview' },
          { id: 'courses', label: 'Courses' },
          { id: 'lectures', label: 'Lectures' },
          { id: 'reports', label: 'Reports' },
          { id: 'monitoring', label: 'Monitoring' },
          { id: 'classes', label: 'Classes' },
          { id: 'rating', label: 'Rating' },
          { id: 'feedback', label: 'Feedback' }
        ];
      default:
        return [{ id: 'overview', label: 'Overview' }];
    }
  };

  return (
    <div className="sidebar">
      <h3>Navigation</h3>
      <ul>
        {getSidebarLinks().map(link => (
          <li key={link.id}>
            {link.hasDropdown ? (
              <div className="dropdown">
                <button
                  className={activeSection === link.id || link.dropdownItems.some(item => activeSection === item.id) ? 'active' : ''}
                  onClick={() => onSectionChange(link.id)}
                >
                  {link.label}
                </button>
                <ul className="dropdown-menu">
                  {link.dropdownItems.map(item => (
                    <li key={item.id}>
                      <button
                        className={activeSection === item.id ? 'active' : ''}
                        onClick={() => onSectionChange(item.id)}
                      >
                        {item.label}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <button
                className={activeSection === link.id ? 'active' : ''}
                onClick={() => onSectionChange(link.id)}
              >
                {link.label}
              </button>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
};

export default Sidebar;
