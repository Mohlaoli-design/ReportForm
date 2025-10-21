import axios from 'axios';
import { useEffect, useState } from 'react';
import { useAuth } from './AuthContext';
import './ReportsList.css';

const ReportsList = ({ filterType = 'all', displayMode = 'percentage' }) => {
  const { user } = useAuth();
  const [reports, setReports] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredReports, setFilteredReports] = useState([]);
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [showRatingModal, setShowRatingModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedReport, setSelectedReport] = useState(null);
  const [feedback, setFeedback] = useState('');
  const [rating, setRating] = useState(0);
  const [ratingComment, setRatingComment] = useState('');
  const [editForm, setEditForm] = useState({
    facultyName: '',
    className: '',
    weekOfReporting: '',
    dateOfLecture: '',
    courseName: '',
    courseCode: '',
    lecturerName: '',
    actualStudentsPresent: '',
    totalRegisteredStudents: '',
    venue: '',
    scheduledLectureTime: '',
    topicTaught: '',
    learningOutcomes: '',
    lecturerRecommendations: ''
  });

  const getRatingText = (rating) => {
    switch (rating) {
      case 1: return 'Poor';
      case 2: return 'Fair';
      case 3: return 'Good';
      case 4: return 'Very Good';
      case 5: return 'Excellent';
      default: return '';
    }
  };

  useEffect(() => {
    const fetchReports = async () => {
      try {
        const response = await axios.get('http://localhost:5000/api/reports');
        let fetchedReports = response.data;
        if (filterType === 'prl-rated') {
          fetchedReports = fetchedReports.filter(report => report.prl_feedback && report.prl_feedback.trim() !== '');
        }
        setReports(fetchedReports);
        setFilteredReports(fetchedReports);
      } catch (error) {
        console.error('Failed to fetch reports:', error);
      }
    };
    fetchReports();
  }, [filterType]);

  useEffect(() => {
    let currentReports = reports;
    if (filterType === 'prl-rated') {
      currentReports = currentReports.filter(report => report.prl_feedback && report.prl_feedback.trim() !== '');
    }
    if (searchQuery) {
      currentReports = currentReports.filter(report =>
        report.course_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        report.lecturer_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        report.topic_taught.toLowerCase().includes(searchQuery.toLowerCase()) ||
        report.class_name.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }
    setFilteredReports(currentReports);
  }, [searchQuery, reports, filterType]);

  const handleSearch = async () => {
    if (searchQuery.trim()) {
      try {
        const response = await axios.get(`http://localhost:5000/api/reports/search/${searchQuery}`);
        let searchedReports = response.data;
        if (filterType === 'prl-rated') {
          searchedReports = searchedReports.filter(report => report.prl_feedback && report.prl_feedback.trim() !== '');
        }
        setFilteredReports(searchedReports);
      } catch (error) {
        console.error('Search failed:', error);
      }
    } else {
      let currentReports = reports;
      if (filterType === 'prl-rated') {
        currentReports = currentReports.filter(report => report.prl_feedback && report.prl_feedback.trim() !== '');
      }
      setFilteredReports(currentReports);
    }
  };

  const handleDownloadExcel = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get('http://localhost:5000/api/reports/export/excel', {
        responseType: 'blob',
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'lecture-reports.xlsx');
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Download failed:', error);
    }
  };

  const handleAddFeedback = async () => {
    try {
      const token = localStorage.getItem('token');
      await axios.post(`http://localhost:5000/api/reports/${selectedReport.id}/feedback`, {
        feedback
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setShowFeedbackModal(false);
      setSelectedReport(null);
      setFeedback('');
      // Refresh reports
      const response = await axios.get('http://localhost:5000/api/reports', {
        headers: { Authorization: `Bearer ${token}` }
      });
      let refreshedReports = response.data;
      if (filterType === 'prl-rated') {
        refreshedReports = refreshedReports.filter(report => report.prl_feedback && report.prl_feedback.trim() !== '');
      }
      setReports(refreshedReports);
      setFilteredReports(refreshedReports);
    } catch (error) {
      console.error('Failed to add feedback:', error);
      alert('Failed to add feedback');
    }
  };

  const handleAddRating = async () => {
    try {
      const token = localStorage.getItem('token');
      await axios.post('http://localhost:5000/api/ratings', {
        report_id: selectedReport.id,
        rating,
        comment: ratingComment
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setShowRatingModal(false);
      setSelectedReport(null);
      setRating(0);
      setRatingComment('');
      alert('Rating submitted successfully');
    } catch (error) {
      console.error('Failed to submit rating:', error);
      alert('Failed to submit rating');
    }
  };

  const handleEditReport = (report) => {
    setSelectedReport(report);
    setEditForm({
      facultyName: report.faculty_name,
      className: report.class_name,
      weekOfReporting: report.week_of_reporting,
      dateOfLecture: report.date_of_lecture ? report.date_of_lecture.split('T')[0] : '',
      courseName: report.course_name,
      courseCode: report.course_code,
      lecturerName: report.lecturer_name,
      actualStudentsPresent: report.actual_students_present,
      totalRegisteredStudents: report.total_registered_students,
      venue: report.venue,
      scheduledLectureTime: report.scheduled_lecture_time,
      topicTaught: report.topic_taught,
      learningOutcomes: report.learning_outcomes,
      lecturerRecommendations: report.lecturer_recommendations || ''
    });
    setShowEditModal(true);
  };

  const handleUpdateReport = async () => {
    try {
      const token = localStorage.getItem('token');
      await axios.put(`http://localhost:5000/api/reports/${selectedReport.id}`, editForm, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setShowEditModal(false);
      setSelectedReport(null);
      // Refresh reports
      const response = await axios.get('http://localhost:5000/api/reports', {
        headers: { Authorization: `Bearer ${token}` }
      });
      let refreshedReports = response.data;
      if (filterType === 'prl-rated') {
        refreshedReports = refreshedReports.filter(report => report.prl_feedback && report.prl_feedback.trim() !== '');
      }
      setReports(refreshedReports);
      setFilteredReports(refreshedReports);
      alert('Report updated successfully');
    } catch (error) {
      console.error('Failed to update report:', error);
      alert('Failed to update report');
    }
  };

  const handleDeleteReport = async (reportId) => {
    if (!window.confirm('Are you sure you want to delete this report? This action cannot be undone.')) {
      return;
    }
    try {
      const token = localStorage.getItem('token');
      await axios.delete(`http://localhost:5000/api/reports/${reportId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      // Refresh reports
      const response = await axios.get('http://localhost:5000/api/reports', {
        headers: { Authorization: `Bearer ${token}` }
      });
      let refreshedReports = response.data;
      if (filterType === 'prl-rated') {
        refreshedReports = refreshedReports.filter(report => report.prl_feedback && report.prl_feedback.trim() !== '');
      }
      setReports(refreshedReports);
      setFilteredReports(refreshedReports);
      alert('Report deleted successfully');
    } catch (error) {
      console.error('Failed to delete report:', error);
      alert('Failed to delete report');
    }
  };

  return (
    <div className="reports-list">
      <h2>Lecture Reports</h2>
      <div className="search-bar">
        <input
          type="text"
          placeholder="Search by course, lecturer, topic, or class..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
        />
        <button onClick={handleSearch}>Search</button>
        <button onClick={handleDownloadExcel}>Download Excel</button>
      </div>
      <div className="table-responsive">
        <table className="reports-table">
          <thead>
            <tr>
              <th>Course</th>
              <th>Lecturer</th>
              <th>Class</th>
              <th>Date</th>
              <th>Topic</th>
              <th>Students Present</th>
              <th>Venue</th>
              <th>Learning Outcomes</th>
              <th>Recommendations</th>
              <th>PRL Feedback</th>
              <th>Rating</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredReports.map(report => (
              <tr key={report.id}>
                <td>{report.course_name} ({report.course_code})</td>
                <td>{report.lecturer_name}</td>
                <td>{report.class_name}</td>
                <td>{new Date(report.date_of_lecture).toLocaleDateString()}</td>
                <td>{report.topic_taught}</td>
                <td>{report.actual_students_present} / {report.total_registered_students}</td>
                <td>{report.venue}</td>
                <td title={report.learning_outcomes}>{report.learning_outcomes}</td>
                <td title={report.lecturer_recommendations || '-'}>{report.lecturer_recommendations || '-'}</td>
                <td title={report.prl_feedback || '-'}>{report.prl_feedback || '-'}</td>
                <td>
                  {report.rating ? (() => {
                    const percentage = ((report.rating / 5) * 100).toFixed(0);
                    const text = getRatingText(report.rating);
                    return `${percentage}% - ${text}`;
                  })() : '-'}
                </td>
                <td>
                  <div className="action-buttons">
                    {(user.role === 'lecturer' && report.user_id === user.id) || user.role === 'program_leader' || user.role === 'principal_lecturer' || (user.role === 'student' && report.user_id === user.id) ? (
                      <>
                        <button
                          className="btn btn-warning btn-sm me-1"
                          onClick={() => handleEditReport(report)}
                        >
                          Edit
                        </button>
                        <button
                          className="btn btn-danger btn-sm me-1"
                          onClick={() => handleDeleteReport(report.id)}
                        >
                          Delete
                        </button>
                      </>
                    ) : null}
                    {user.role === 'principal_lecturer' && (
                      <button
                        className="btn btn-primary btn-sm me-1"
                        onClick={() => {
                          setSelectedReport(report);
                          setFeedback(report.prl_feedback || '');
                          setShowFeedbackModal(true);
                        }}
                      >
                        {report.prl_feedback ? 'Edit Feedback' : 'Add Feedback'}
                      </button>
                    )}
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => {
                        setSelectedReport(report);
                        setRating(0);
                        setRatingComment('');
                        setShowRatingModal(true);
                      }}
                    >
                      Rate Report
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Feedback Modal */}
      {showFeedbackModal && selectedReport && (
        <div className="modal show d-block" tabIndex="-1">
          <div className="modal-dialog">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">Add Feedback for {selectedReport.course_name}</h5>
                <button type="button" className="btn-close" onClick={() => setShowFeedbackModal(false)}></button>
              </div>
              <div className="modal-body">
                <div className="mb-3">
                  <label className="form-label">Feedback</label>
                  <textarea
                    className="form-control"
                    rows="4"
                    value={feedback}
                    onChange={(e) => setFeedback(e.target.value)}
                    placeholder="Enter your feedback..."
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowFeedbackModal(false)}>
                  Cancel
                </button>
                <button type="button" className="btn btn-primary" onClick={handleAddFeedback}>
                  Submit Feedback
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Rating Modal */}
      {showRatingModal && selectedReport && (
        <div className="modal show d-block" tabIndex="-1">
          <div className="modal-dialog">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">Rate Report for {selectedReport.course_name}</h5>
                <button type="button" className="btn-close" onClick={() => setShowRatingModal(false)}></button>
              </div>
              <div className="modal-body">
                <div className="mb-3">
                  <label className="form-label">Rating (1-5)</label>
                  <select
                    className="form-control"
                    value={rating}
                    onChange={(e) => setRating(Number(e.target.value))}
                  >
                    <option value={0}>Select Rating</option>
                    <option value={1}>1 - Poor</option>
                    <option value={2}>2 - Fair</option>
                    <option value={3}>3 - Good</option>
                    <option value={4}>4 - Very Good</option>
                    <option value={5}>5 - Excellent</option>
                  </select>
                </div>
                <div className="mb-3">
                  <label className="form-label">Comment (Optional)</label>
                  <textarea
                    className="form-control"
                    rows="3"
                    value={ratingComment}
                    onChange={(e) => setRatingComment(e.target.value)}
                    placeholder="Enter your comment..."
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowRatingModal(false)}>
                  Cancel
                </button>
                <button type="button" className="btn btn-primary" onClick={handleAddRating}>
                  Submit Rating
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Report Modal */}
      {showEditModal && selectedReport && (
        <div className="modal show d-block" tabIndex="-1">
          <div className="modal-dialog modal-lg">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">Edit Report</h5>
                <button type="button" className="btn-close" onClick={() => setShowEditModal(false)}></button>
              </div>
              <div className="modal-body">
                <form>
                  <div className="row">
                    <div className="col-md-6 mb-3">
                      <label className="form-label">Faculty Name</label>
                      <input
                        type="text"
                        className="form-control"
                        value={editForm.facultyName}
                        onChange={(e) => setEditForm({...editForm, facultyName: e.target.value})}
                        required
                      />
                    </div>
                    <div className="col-md-6 mb-3">
                      <label className="form-label">Class Name</label>
                      <input
                        type="text"
                        className="form-control"
                        value={editForm.className}
                        onChange={(e) => setEditForm({...editForm, className: e.target.value})}
                        required
                      />
                    </div>
                  </div>
                  <div className="row">
                    <div className="col-md-6 mb-3">
                      <label className="form-label">Week of Reporting</label>
                      <input
                        type="text"
                        className="form-control"
                        value={editForm.weekOfReporting}
                        onChange={(e) => setEditForm({...editForm, weekOfReporting: e.target.value})}
                        required
                      />
                    </div>
                    <div className="col-md-6 mb-3">
                      <label className="form-label">Date of Lecture</label>
                      <input
                        type="date"
                        className="form-control"
                        value={editForm.dateOfLecture}
                        onChange={(e) => setEditForm({...editForm, dateOfLecture: e.target.value})}
                        required
                      />
                    </div>
                  </div>
                  <div className="row">
                    <div className="col-md-6 mb-3">
                      <label className="form-label">Course Name</label>
                      <input
                        type="text"
                        className="form-control"
                        value={editForm.courseName}
                        onChange={(e) => setEditForm({...editForm, courseName: e.target.value})}
                        required
                      />
                    </div>
                    <div className="col-md-6 mb-3">
                      <label className="form-label">Course Code</label>
                      <input
                        type="text"
                        className="form-control"
                        value={editForm.courseCode}
                        onChange={(e) => setEditForm({...editForm, courseCode: e.target.value})}
                        required
                      />
                    </div>
                  </div>
                  <div className="row">
                    <div className="col-md-6 mb-3">
                      <label className="form-label">Lecturer Name</label>
                      <input
                        type="text"
                        className="form-control"
                        value={editForm.lecturerName}
                        onChange={(e) => setEditForm({...editForm, lecturerName: e.target.value})}
                        required
                      />
                    </div>
                    <div className="col-md-6 mb-3">
                      <label className="form-label">Venue</label>
                      <input
                        type="text"
                        className="form-control"
                        value={editForm.venue}
                        onChange={(e) => setEditForm({...editForm, venue: e.target.value})}
                        required
                      />
                    </div>
                  </div>
                  <div className="row">
                    <div className="col-md-6 mb-3">
                      <label className="form-label">Actual Students Present</label>
                      <input
                        type="number"
                        className="form-control"
                        value={editForm.actualStudentsPresent}
                        onChange={(e) => setEditForm({...editForm, actualStudentsPresent: e.target.value})}
                        min="0"
                        required
                      />
                    </div>
                    <div className="col-md-6 mb-3">
                      <label className="form-label">Total Registered Students</label>
                      <input
                        type="number"
                        className="form-control"
                        value={editForm.totalRegisteredStudents}
                        onChange={(e) => setEditForm({...editForm, totalRegisteredStudents: e.target.value})}
                        min="0"
                        required
                      />
                    </div>
                  </div>
                  <div className="mb-3">
                    <label className="form-label">Scheduled Lecture Time</label>
                    <input
                      type="text"
                      className="form-control"
                      value={editForm.scheduledLectureTime}
                      onChange={(e) => setEditForm({...editForm, scheduledLectureTime: e.target.value})}
                      required
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label">Topic Taught</label>
                    <input
                      type="text"
                      className="form-control"
                      value={editForm.topicTaught}
                      onChange={(e) => setEditForm({...editForm, topicTaught: e.target.value})}
                      required
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label">Learning Outcomes</label>
                    <textarea
                      className="form-control"
                      rows="3"
                      value={editForm.learningOutcomes}
                      onChange={(e) => setEditForm({...editForm, learningOutcomes: e.target.value})}
                      required
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label">Lecturer Recommendations</label>
                    <textarea
                      className="form-control"
                      rows="3"
                      value={editForm.lecturerRecommendations}
                      onChange={(e) => setEditForm({...editForm, lecturerRecommendations: e.target.value})}
                    />
                  </div>
                </form>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="button" className="btn btn-primary" onClick={handleUpdateReport}>
                  Update Report
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Backdrop */}
      {(showFeedbackModal || showRatingModal || showEditModal) && (
        <div className="modal-backdrop show"></div>
      )}
    </div>
  );
};

export default ReportsList;
