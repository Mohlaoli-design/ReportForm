// server.js - Main backend server file
const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const ExcelJS = require('exceljs'); // For Excel export
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Database connection
const db = mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || 'itmohlaoli',
    database: process.env.DB_NAME || 'luct_reporting_system',
    connectionLimit: 10
});

db.connect((err) => {
    if (err) {
        console.error('Database connection failed: ' + err.stack);
        return;
    }
    console.log('Connected to MySQL database');
});

// JWT Authentication middleware
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ error: 'Access token required' });
    }

    jwt.verify(token, process.env.JWT_SECRET || 'luct-secret-key', (err, user) => {
        if (err) {
            return res.status(403).json({ error: 'Invalid token' });
        }
        req.user = user;
        next();
    });
};

// Role-based authorization middleware
const authorizeRoles = (...roles) => {
    return (req, res, next) => {
        if (!roles.includes(req.user.role)) {
            return res.status(403).json({ error: 'Access denied' });
        }
        next();
    };
};

// ========== AUTHENTICATION ROUTES ========== //

// User Registration
app.post('/api/register', async (req, res) => {
    const { username, email, password, role, faculty } = req.body;

    try {
        // Check if user already exists
        const checkQuery = 'SELECT * FROM users WHERE email = ? OR username = ?';
        db.execute(checkQuery, [email, username], async (err, results) => {
            if (err) {
                console.error('Database error during user existence check:', err);
                return res.status(500).json({ error: 'Database error during user existence check' });
            }
            
            if (results.length > 0) {
                return res.status(400).json({ error: 'User already exists' });
            }

            // Hash password and create user
            const hashedPassword = await bcrypt.hash(password, 10);
            const insertQuery = 'INSERT INTO users (username, email, password, role, faculty) VALUES (?, ?, ?, ?, ?)';
            
            db.execute(insertQuery, [username, email, hashedPassword, role, faculty], (err, result) => {
                if (err) {
                    console.error('Database error during user insertion:', err);
                    return res.status(500).json({ error: 'User registration failed: ' + err.message });
                }
                res.status(201).json({ 
                    message: 'User registered successfully',
                    userId: result.insertId 
                });
            });
        });
    } catch (error) {
        console.error('Unexpected server error during registration:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// User Login
app.post('/api/login', (req, res) => {
    const { email, password } = req.body;

    const query = 'SELECT * FROM users WHERE email = ?';
    db.execute(query, [email], async (err, results) => {
        if (err || results.length === 0) {
            return res.status(400).json({ error: 'Invalid credentials' });
        }

        const user = results[0];
        const validPassword = await bcrypt.compare(password, user.password);

        if (!validPassword) {
            return res.status(400).json({ error: 'Invalid credentials' });
        }

        const token = jwt.sign(
            { 
                id: user.id, 
                username: user.username,
                role: user.role, 
                faculty: user.faculty 
            },
            process.env.JWT_SECRET || 'luct-secret-key',
            { expiresIn: '24h' }
        );

        res.json({
            token,
            user: {
                id: user.id,
                username: user.username,
                email: user.email,
                role: user.role,
                faculty: user.faculty
            }
        });
    });
});

// ========== LECTURER REPORT ROUTES ========== //

// Submit Lecturer Report
app.post('/api/reports', authenticateToken, authorizeRoles('lecturer', 'student'), (req, res) => {
    const {
        facultyName,
        className,
        weekOfReporting,
        dateOfLecture,
        courseName,
        courseCode,
        lecturerName,
        actualStudentsPresent,
        totalRegisteredStudents,
        venue,
        scheduledLectureTime,
        topicTaught,
        learningOutcomes,
        lecturerRecommendations
    } = req.body;

    // Basic validation
    if (!facultyName || !className || !weekOfReporting || !dateOfLecture || !courseName || !courseCode ||
        !lecturerName || actualStudentsPresent == null || totalRegisteredStudents == null || !venue ||
        !scheduledLectureTime || !topicTaught || !learningOutcomes) {
        return res.status(400).json({ error: 'Missing required fields' });
    }

    if (actualStudentsPresent < 0 || totalRegisteredStudents < 0) {
        return res.status(400).json({ error: 'Student counts cannot be negative' });
    }

    const query = `
        INSERT INTO reports (
            faculty_name, class_name, week_of_reporting, date_of_lecture, course_name,
            course_code, lecturer_name, actual_students_present, total_registered_students,
            venue, scheduled_lecture_time, topic_taught, learning_outcomes, lecturer_recommendations, user_id
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const values = [
        facultyName,
        className,
        weekOfReporting,
        dateOfLecture,
        courseName,
        courseCode,
        lecturerName,
        actualStudentsPresent,
        totalRegisteredStudents,
        venue,
        scheduledLectureTime,
        topicTaught,
        learningOutcomes,
        lecturerRecommendations,
        req.user.id
    ];

    db.execute(query, values, (err, result) => {
        if (err) {
            console.error('Report submission error:', err);
            return res.status(500).json({ error: 'Failed to submit report' });
        }
        res.status(201).json({
            message: 'Report submitted successfully',
            reportId: result.insertId
        });
    });
});

// Get All Reports (with role-based filtering)
app.get('/api/reports', authenticateToken, (req, res) => {
    let query = `
        SELECT r.*, u.username, u.role 
        FROM reports r 
        JOIN users u ON r.user_id = u.id 
        WHERE 1=1
    `;
    const params = [];

    // Role-based filtering
    if (req.user.role === 'lecturer') {
        query += ' AND r.user_id = ?';
        params.push(req.user.id);
    } else if (req.user.role === 'principal_lecturer') {
        query += ' AND r.faculty_name = ?';
        params.push(req.user.faculty);
    } else if (req.user.role === 'student') {
        query += ' AND r.faculty_name = ?';
        params.push(req.user.faculty);
    }
    // Program Leader can see all reports

    query += ' ORDER BY r.created_at DESC';

    db.execute(query, params, (err, results) => {
        if (err) {
            console.error('Fetch reports error:', err);
            return res.status(500).json({ error: 'Failed to fetch reports' });
        }
        res.json(results);
    });
});

// Get Single Report
app.get('/api/reports/:id', authenticateToken, (req, res) => {
    const reportId = req.params.id;

    const query = `
        SELECT r.*, u.username, u.role
        FROM reports r
        JOIN users u ON r.user_id = u.id
        WHERE r.id = ?
    `;

    db.execute(query, [reportId], (err, results) => {
        if (err) {
            console.error('Fetch report error:', err);
            return res.status(500).json({ error: 'Failed to fetch report' });
        }

        if (results.length === 0) {
            return res.status(404).json({ error: 'Report not found' });
        }

        res.json(results[0]);
    });
});

// Update Report
app.put('/api/reports/:id', authenticateToken, (req, res) => {
    const reportId = req.params.id;
    const {
        facultyName,
        className,
        weekOfReporting,
        dateOfLecture,
        courseName,
        courseCode,
        lecturerName,
        actualStudentsPresent,
        totalRegisteredStudents,
        venue,
        scheduledLectureTime,
        topicTaught,
        learningOutcomes,
        lecturerRecommendations
    } = req.body;

    // Basic validation
    if (!facultyName || !className || !weekOfReporting || !dateOfLecture || !courseName || !courseCode ||
        !lecturerName || actualStudentsPresent == null || totalRegisteredStudents == null || !venue ||
        !scheduledLectureTime || !topicTaught || !learningOutcomes) {
        return res.status(400).json({ error: 'Missing required fields' });
    }

    if (actualStudentsPresent < 0 || totalRegisteredStudents < 0) {
        return res.status(400).json({ error: 'Student counts cannot be negative' });
    }

    // Check ownership or admin permissions
    const checkQuery = 'SELECT user_id FROM reports WHERE id = ?';
    db.execute(checkQuery, [reportId], (err, results) => {
        if (err) {
            console.error('Check ownership error:', err);
            return res.status(500).json({ error: 'Failed to check report ownership' });
        }

        if (results.length === 0) {
            return res.status(404).json({ error: 'Report not found' });
        }

        const reportUserId = results[0].user_id;
        if (req.user.id !== reportUserId && req.user.role !== 'program_leader' && req.user.role !== 'principal_lecturer' && req.user.role !== 'student') {
            return res.status(403).json({ error: 'Access denied' });
        }

        const updateQuery = `
            UPDATE reports SET
                faculty_name = ?, class_name = ?, week_of_reporting = ?, date_of_lecture = ?,
                course_name = ?, course_code = ?, lecturer_name = ?, actual_students_present = ?,
                total_registered_students = ?, venue = ?, scheduled_lecture_time = ?, topic_taught = ?,
                learning_outcomes = ?, lecturer_recommendations = ?
            WHERE id = ?
        `;

        const values = [
            facultyName, className, weekOfReporting, dateOfLecture, courseName, courseCode,
            lecturerName, actualStudentsPresent, totalRegisteredStudents, venue, scheduledLectureTime,
            topicTaught, learningOutcomes, lecturerRecommendations, reportId
        ];

        db.execute(updateQuery, values, (err, result) => {
            if (err) {
                console.error('Update report error:', err);
                return res.status(500).json({ error: 'Failed to update report' });
            }

            if (result.affectedRows === 0) {
                return res.status(404).json({ error: 'Report not found' });
            }

            res.json({ message: 'Report updated successfully' });
        });
    });
});

// Delete Report
app.delete('/api/reports/:id', authenticateToken, (req, res) => {
    const reportId = req.params.id;

    // Check ownership or admin permissions
    const checkQuery = 'SELECT user_id FROM reports WHERE id = ?';
    db.execute(checkQuery, [reportId], (err, results) => {
        if (err) {
            console.error('Check ownership error:', err);
            return res.status(500).json({ error: 'Failed to check report ownership' });
        }

        if (results.length === 0) {
            return res.status(404).json({ error: 'Report not found' });
        }

        const reportUserId = results[0].user_id;
        if (req.user.id !== reportUserId && req.user.role !== 'program_leader' && req.user.role !== 'principal_lecturer' && req.user.role !== 'student') {
            return res.status(403).json({ error: 'Access denied' });
        }

        const deleteQuery = 'DELETE FROM reports WHERE id = ?';
        db.execute(deleteQuery, [reportId], (err, result) => {
            if (err) {
                console.error('Delete report error:', err);
                return res.status(500).json({ error: 'Failed to delete report' });
            }

            if (result.affectedRows === 0) {
                return res.status(404).json({ error: 'Report not found' });
            }

            res.json({ message: 'Report deleted successfully' });
        });
    });
});

// ========== SEARCH FUNCTIONALITY ========== //

// Search Reports
app.get('/api/reports/search/:query', authenticateToken, (req, res) => {
    const searchQuery = req.params.query;
    
    let baseQuery = `
        SELECT r.*, u.username 
        FROM reports r 
        JOIN users u ON r.user_id = u.id 
        WHERE (r.course_name LIKE ? OR r.lecturer_name LIKE ? OR r.topic_taught LIKE ? OR r.class_name LIKE ?)
    `;
    const params = [
        `%${searchQuery}%`,
        `%${searchQuery}%`, 
        `%${searchQuery}%`,
        `%${searchQuery}%`
    ];

    // Role-based filtering for search
    if (req.user.role === 'lecturer') {
        baseQuery += ' AND r.user_id = ?';
        params.push(req.user.id);
    } else if (req.user.role === 'principal_lecturer') {
        baseQuery += ' AND r.faculty_name = ?';
        params.push(req.user.faculty);
    } else if (req.user.role === 'student') {
        baseQuery += ' AND r.faculty_name = ?';
        params.push(req.user.faculty);
    }

    baseQuery += ' ORDER BY r.date_of_lecture DESC';

    db.execute(baseQuery, params, (err, results) => {
        if (err) {
            console.error('Search error:', err);
            return res.status(500).json({ error: 'Search failed' });
        }
        res.json(results);
    });
});

// ========== PRINCIPAL LECTURER ROUTES ========== //

// Add Feedback to Report (Principal Lecturer only)
app.post('/api/reports/:id/feedback', authenticateToken, authorizeRoles('principal_lecturer'), (req, res) => {
    const { feedback } = req.body;
    const reportId = req.params.id;

    const query = 'UPDATE reports SET prl_feedback = ?, feedback_date = NOW() WHERE id = ?';
    db.execute(query, [feedback, reportId], (err, result) => {
        if (err) {
            console.error('Feedback error:', err);
            return res.status(500).json({ error: 'Failed to add feedback' });
        }
        
        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Report not found' });
        }

        res.json({ message: 'Feedback added successfully' });
    });
});

// ========== PROGRAM LEADER ROUTES ========== //

// Get All Courses (Program Leader and Principal Lecturer)
app.get('/api/courses', authenticateToken, authorizeRoles('program_leader', 'principal_lecturer'), (req, res) => {
    const query = `
        SELECT c.*, u.username as lecturer_name
        FROM courses c
        LEFT JOIN users u ON c.lecturer_id = u.id
        WHERE c.faculty = ?
    `;

    db.execute(query, [req.user.faculty], (err, results) => {
        if (err) {
            console.error('Fetch courses error:', err);
            return res.status(500).json({ error: 'Failed to fetch courses' });
        }
        res.json(results);
    });
});

// Get Assigned Lectures for Lecturer (modules assigned to them)
app.get('/api/lecturer/assigned-lectures', authenticateToken, authorizeRoles('lecturer'), (req, res) => {
    const query = `
        SELECT m.*, c.course_name, c.course_code
        FROM modules m
        JOIN courses c ON m.course_id = c.id
        WHERE m.lecturer_id = ?
        ORDER BY m.created_at DESC
    `;

    db.execute(query, [req.user.id], (err, results) => {
        if (err) {
            console.error('Fetch assigned lectures error:', err);
            return res.status(500).json({ error: 'Failed to fetch assigned lectures' });
        }
        res.json(results);
    });
});

// Get Lectures for Principal Lecturer (faculty-wide modules)
app.get('/api/principal/lectures', authenticateToken, authorizeRoles('principal_lecturer'), (req, res) => {
    const query = `
        SELECT m.*, c.course_name, c.course_code, u.username as lecturer_name
        FROM modules m
        JOIN courses c ON m.course_id = c.id
        LEFT JOIN users u ON m.lecturer_id = u.id
        WHERE c.faculty = ?
        ORDER BY m.created_at DESC
    `;

    db.execute(query, [req.user.faculty], (err, results) => {
        if (err) {
            console.error('Fetch faculty lectures error:', err);
            return res.status(500).json({ error: 'Failed to fetch faculty lectures' });
        }
        res.json(results);
    });
});

// Get Managed Courses for Program Leader (faculty courses with assigned lecturers)
app.get('/api/program-leader/managed-courses', authenticateToken, authorizeRoles('program_leader'), (req, res) => {
    const query = `
        SELECT c.*, u.username as lecturer_name
        FROM courses c
        LEFT JOIN users u ON c.lecturer_id = u.id
        WHERE c.faculty = ?
        ORDER BY c.created_at DESC
    `;

    db.execute(query, [req.user.faculty], (err, results) => {
        if (err) {
            console.error('Fetch managed courses error:', err);
            return res.status(500).json({ error: 'Failed to fetch managed courses' });
        }
        res.json(results);
    });
});

// Get Modules for a Course (Program Leader and Principal Lecturer)
app.get('/api/courses/:id/modules', authenticateToken, authorizeRoles('program_leader', 'principal_lecturer'), (req, res) => {
    const courseId = req.params.id;

    const query = `
        SELECT m.*, u.username as lecturer_name, c.course_name
        FROM modules m
        LEFT JOIN users u ON m.lecturer_id = u.id
        JOIN courses c ON m.course_id = c.id
        WHERE m.course_id = ? AND c.faculty = ?
    `;

    db.execute(query, [courseId, req.user.faculty], (err, results) => {
        if (err) {
            console.error('Fetch modules error:', err);
            return res.status(500).json({ error: 'Failed to fetch modules' });
        }
        res.json(results);
    });
});

// Add New Module (Program Leader only)
app.post('/api/modules', authenticateToken, authorizeRoles('program_leader'), (req, res) => {
    const { moduleName, moduleCode, content, courseId, lecturerId } = req.body;

    const query = 'INSERT INTO modules (module_name, module_code, content, course_id, lecturer_id) VALUES (?, ?, ?, ?, ?)';
    db.execute(query, [moduleName, moduleCode, content, courseId, lecturerId], (err, result) => {
        if (err) {
            console.error('Add module error:', err);
            return res.status(500).json({ error: 'Failed to add module' });
        }
        res.status(201).json({
            message: 'Module added successfully',
            moduleId: result.insertId
        });
    });
});

// Assign Lecturer to Module (Program Leader and Principal Lecturer)
app.put('/api/modules/:id/assign', authenticateToken, authorizeRoles('program_leader', 'principal_lecturer'), (req, res) => {
    const moduleId = req.params.id;
    const { lecturerId } = req.body;

    const query = `
        UPDATE modules m
        JOIN courses c ON m.course_id = c.id
        SET m.lecturer_id = ?
        WHERE m.id = ? AND c.faculty = ?
    `;
    db.execute(query, [lecturerId, moduleId, req.user.faculty], (err, result) => {
        if (err) {
            console.error('Assign lecturer to module error:', err);
            return res.status(500).json({ error: 'Failed to assign lecturer to module' });
        }

        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Module not found' });
        }

        res.json({ message: 'Lecturer assigned to module successfully' });
    });
});

// Update Module Content (Program Leader and Principal Lecturer)
app.put('/api/modules/:id', authenticateToken, authorizeRoles('program_leader', 'principal_lecturer'), (req, res) => {
    const moduleId = req.params.id;
    const { moduleName, moduleCode, content, lecturerId } = req.body;

    // Build dynamic query based on provided fields
    let setClause = [];
    let values = [];

    if (moduleName !== undefined) {
        setClause.push('m.module_name = ?');
        values.push(moduleName);
    }
    if (moduleCode !== undefined) {
        setClause.push('m.module_code = ?');
        values.push(moduleCode);
    }
    if (content !== undefined) {
        setClause.push('m.content = ?');
        values.push(content);
    }
    if (lecturerId !== undefined) {
        setClause.push('m.lecturer_id = ?');
        values.push(lecturerId);
    }

    if (setClause.length === 0) {
        return res.status(400).json({ error: 'No fields to update' });
    }

    const query = `
        UPDATE modules m
        JOIN courses c ON m.course_id = c.id
        SET ${setClause.join(', ')}
        WHERE m.id = ? AND c.faculty = ?
    `;

    values.push(moduleId, req.user.faculty);

    db.execute(query, values, (err, result) => {
        if (err) {
            console.error('Update module error:', err);
            return res.status(500).json({ error: 'Failed to update module' });
        }

        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Module not found' });
        }

        res.json({ message: 'Module updated successfully' });
    });
});

// Delete Module (Program Leader and Principal Lecturer)
app.delete('/api/modules/:id', authenticateToken, authorizeRoles('program_leader', 'principal_lecturer'), (req, res) => {
    const moduleId = req.params.id;

    const query = `
        DELETE m FROM modules m
        JOIN courses c ON m.course_id = c.id
        WHERE m.id = ? AND c.faculty = ?
    `;
    db.execute(query, [moduleId, req.user.faculty], (err, result) => {
        if (err) {
            console.error('Delete module error:', err);
            return res.status(500).json({ error: 'Failed to delete module' });
        }

        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Module not found' });
        }

        res.json({ message: 'Module deleted successfully' });
    });
});

// Add New Course (Program Leader only)
app.post('/api/courses', authenticateToken, authorizeRoles('program_leader'), (req, res) => {
    const { courseName, courseCode, lecturerId } = req.body;

    // Check if course_code already exists
    const checkQuery = 'SELECT id FROM courses WHERE course_code = ?';
    db.execute(checkQuery, [courseCode], (err, results) => {
        if (err) {
            console.error('Check course code error:', err);
            return res.status(500).json({ error: 'Failed to check course code' });
        }

        if (results.length > 0) {
            return res.status(400).json({ error: 'Course code already exists' });
        }

        const query = 'INSERT INTO courses (course_name, course_code, faculty, lecturer_id) VALUES (?, ?, ?, ?)';
        db.execute(query, [courseName, courseCode, req.user.faculty, lecturerId], (err, result) => {
            if (err) {
                console.error('Add course error:', err);
                return res.status(500).json({ error: 'Failed to add course' });
            }
            res.status(201).json({
                message: 'Course added successfully',
                courseId: result.insertId
            });
        });
    });
});

// Update Course (Program Leader only)
app.put('/api/courses/:id', authenticateToken, authorizeRoles('program_leader'), (req, res) => {
    const courseId = req.params.id;
    const { courseName, courseCode, lecturerId } = req.body;

    const query = 'UPDATE courses SET course_name = ?, course_code = ?, lecturer_id = ? WHERE id = ? AND faculty = ?';
    db.execute(query, [courseName, courseCode, lecturerId, courseId, req.user.faculty], (err, result) => {
        if (err) {
            console.error('Update course error:', err);
            return res.status(500).json({ error: 'Failed to update course' });
        }

        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Course not found' });
        }

        res.json({ message: 'Course updated successfully' });
    });
});

// Delete Course (Program Leader only)
app.delete('/api/courses/:id', authenticateToken, authorizeRoles('program_leader'), (req, res) => {
    const courseId = req.params.id;

    // First delete associated modules
    const deleteModulesQuery = 'DELETE FROM modules WHERE course_id = ?';
    db.execute(deleteModulesQuery, [courseId], (err, result) => {
        if (err) {
            console.error('Delete modules error:', err);
            return res.status(500).json({ error: 'Failed to delete associated modules' });
        }

        // Then delete the course
        const deleteCourseQuery = 'DELETE FROM courses WHERE id = ? AND faculty = ?';
        db.execute(deleteCourseQuery, [courseId, req.user.faculty], (err, result) => {
            if (err) {
                console.error('Delete course error:', err);
                return res.status(500).json({ error: 'Failed to delete course' });
            }

            if (result.affectedRows === 0) {
                return res.status(404).json({ error: 'Course not found' });
            }

            res.json({ message: 'Course and associated modules deleted successfully' });
        });
    });
});

// Assign Lecturer to Course (Program Leader and Principal Lecturer)
app.put('/api/courses/:id/assign', authenticateToken, authorizeRoles('program_leader', 'principal_lecturer'), (req, res) => {
    const courseId = req.params.id;
    const { lecturerId } = req.body;

    const query = 'UPDATE courses SET lecturer_id = ? WHERE id = ? AND faculty = ?';
    db.execute(query, [lecturerId, courseId, req.user.faculty], (err, result) => {
        if (err) {
            console.error('Assign lecturer error:', err);
            return res.status(500).json({ error: 'Failed to assign lecturer' });
        }
        
        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Course not found' });
        }

        res.json({ message: 'Lecturer assigned successfully' });
    });
});

// ========== RATING SYSTEM ========== //

// Submit Rating
app.post('/api/ratings', authenticateToken, (req, res) => {
    const { report_id, rating, comment } = req.body;

    // Validation
    if (!report_id || rating == null) {
        return res.status(400).json({ error: 'Report ID and rating are required' });
    }

    if (rating < 1 || rating > 5) {
        return res.status(400).json({ error: 'Rating must be between 1 and 5' });
    }

    // Check if report exists
    const checkReportQuery = 'SELECT id FROM reports WHERE id = ?';
    db.execute(checkReportQuery, [report_id], (err, results) => {
        if (err) {
            console.error('Check report error:', err);
            return res.status(500).json({ error: 'Failed to check report' });
        }

        if (results.length === 0) {
            return res.status(404).json({ error: 'Report not found' });
        }

        const query = `
            INSERT INTO ratings (report_id, user_id, rating, comment)
            VALUES (?, ?, ?, ?)
            ON DUPLICATE KEY UPDATE rating = ?, comment = ?
        `;

        db.execute(query, [report_id, req.user.id, rating, comment, rating, comment], (err, result) => {
            if (err) {
                console.error('Rating error:', err);
                return res.status(500).json({ error: 'Failed to submit rating' });
            }
            res.json({ message: 'Rating submitted successfully' });
        });
    });
});

// Get Ratings for Report
app.get('/api/reports/:id/ratings', authenticateToken, (req, res) => {
    const reportId = req.params.id;

    const query = `
        SELECT r.id, r.rating, r.comment, r.created_at, u.username, r.user_id
        FROM ratings r
        JOIN users u ON r.user_id = u.id
        WHERE r.report_id = ?
    `;

    db.execute(query, [reportId], (err, results) => {
        if (err) {
            console.error('Fetch ratings error:', err);
            return res.status(500).json({ error: 'Failed to fetch ratings' });
        }
        res.json(results);
    });
});

// Update Rating
app.put('/api/ratings/:id', authenticateToken, (req, res) => {
    const ratingId = req.params.id;
    const { rating, comment } = req.body;

    // Check ownership
    const checkQuery = 'SELECT user_id FROM ratings WHERE id = ?';
    db.execute(checkQuery, [ratingId], (err, results) => {
        if (err) {
            console.error('Check rating ownership error:', err);
            return res.status(500).json({ error: 'Failed to check rating ownership' });
        }

        if (results.length === 0) {
            return res.status(404).json({ error: 'Rating not found' });
        }

        if (req.user.id !== results[0].user_id) {
            return res.status(403).json({ error: 'Access denied' });
        }

        const updateQuery = 'UPDATE ratings SET rating = ?, comment = ? WHERE id = ?';
        db.execute(updateQuery, [rating, comment, ratingId], (err, result) => {
            if (err) {
                console.error('Update rating error:', err);
                return res.status(500).json({ error: 'Failed to update rating' });
            }

            if (result.affectedRows === 0) {
                return res.status(404).json({ error: 'Rating not found' });
            }

            res.json({ message: 'Rating updated successfully' });
        });
    });
});

// Delete Rating
app.delete('/api/ratings/:id', authenticateToken, (req, res) => {
    const ratingId = req.params.id;

    // Check ownership
    const checkQuery = 'SELECT user_id FROM ratings WHERE id = ?';
    db.execute(checkQuery, [ratingId], (err, results) => {
        if (err) {
            console.error('Check rating ownership error:', err);
            return res.status(500).json({ error: 'Failed to check rating ownership' });
        }

        if (results.length === 0) {
            return res.status(404).json({ error: 'Rating not found' });
        }

        if (req.user.id !== results[0].user_id) {
            return res.status(403).json({ error: 'Access denied' });
        }

        const deleteQuery = 'DELETE FROM ratings WHERE id = ?';
        db.execute(deleteQuery, [ratingId], (err, result) => {
            if (err) {
                console.error('Delete rating error:', err);
                return res.status(500).json({ error: 'Failed to delete rating' });
            }

            if (result.affectedRows === 0) {
                return res.status(404).json({ error: 'Rating not found' });
            }

            res.json({ message: 'Rating deleted successfully' });
        });
    });
});

// Get Ratings Given by User
app.get('/api/ratings/user/:userId', authenticateToken, (req, res) => {
    const userId = req.params.userId;

    if (req.user.id != userId && req.user.role !== 'program_leader') {
        return res.status(403).json({ error: 'Access denied' });
    }

    const query = `
        SELECT r.rating, r.comment, r.created_at, rep.course_name, rep.lecturer_name
        FROM ratings r
        JOIN reports rep ON r.report_id = rep.id
        WHERE r.user_id = ?
    `;

    db.execute(query, [userId], (err, results) => {
        if (err) {
            console.error('Fetch user ratings error:', err);
            return res.status(500).json({ error: 'Failed to fetch ratings' });
        }
        res.json(results);
    });
});

// Submit Lecturer Rating (Program Leader only)
app.post('/api/ratings/lecturer', authenticateToken, authorizeRoles('program_leader'), (req, res) => {
    const { lecturerId, rating, comment } = req.body;

    const query = `
        INSERT INTO lecturer_ratings (lecturer_id, rater_id, rating, comment)
        VALUES (?, ?, ?, ?)
    `;

    db.execute(query, [lecturerId, req.user.id, rating, comment], (err, result) => {
        if (err) {
            console.error('Lecturer rating error:', err);
            return res.status(500).json({ error: 'Failed to submit lecturer rating' });
        }
        res.json({ message: 'Lecturer rating submitted successfully' });
    });
});

// Get Ratings Received by Lecturer
app.get('/api/ratings/lecturer/:lecturerId', authenticateToken, (req, res) => {
    const lecturerId = req.params.lecturerId;

    if (req.user.id != lecturerId && !['principal_lecturer', 'program_leader'].includes(req.user.role)) {
        return res.status(403).json({ error: 'Access denied' });
    }

    const query = `
        SELECT r.rating, r.comment, r.created_at, rep.course_name, u.username as rater_name
        FROM ratings r
        JOIN reports rep ON r.report_id = rep.id
        JOIN users u ON r.user_id = u.id
        WHERE rep.user_id = ?
    `;

    db.execute(query, [lecturerId], (err, results) => {
        if (err) {
            console.error('Fetch lecturer ratings error:', err);
            return res.status(500).json({ error: 'Failed to fetch ratings' });
        }
        res.json(results);
    });
});

// Get Lecturer Ratings by Program Leader
app.get('/api/ratings/lecturer-ratings/:lecturerId', authenticateToken, authorizeRoles('program_leader'), (req, res) => {
    const lecturerId = req.params.lecturerId;

    const query = `
        SELECT lr.rating, lr.comment, lr.created_at, u.username as rater_name
        FROM lecturer_ratings lr
        JOIN users u ON lr.rater_id = u.id
        WHERE lr.lecturer_id = ?
        ORDER BY lr.created_at DESC
    `;

    db.execute(query, [lecturerId], (err, results) => {
        if (err) {
            console.error('Fetch lecturer ratings error:', err);
            return res.status(500).json({ error: 'Failed to fetch lecturer ratings' });
        }
        res.json(results);
    });
});

// ========== EXCEL REPORT GENERATION ========== //

// Generate Excel Report (Extra Credit)
app.get('/api/reports/export/excel', authenticateToken, async (req, res) => {
    try {
        let query = 'SELECT * FROM reports WHERE 1=1';
        const params = [];

        // Role-based filtering
        if (req.user.role === 'lecturer') {
            query += ' AND user_id = ?';
            params.push(req.user.id);
        } else if (req.user.role === 'principal_lecturer') {
            query += ' AND faculty_name = ?';
            params.push(req.user.faculty);
        } else if (req.user.role === 'student') {
            query += ' AND faculty_name = ?';
            params.push(req.user.faculty);
        }

        query += ' ORDER BY date_of_lecture DESC';

        db.execute(query, params, async (err, results) => {
            if (err) {
                console.error('Export error:', err);
                return res.status(500).json({ error: 'Failed to generate report' });
            }

            const workbook = new ExcelJS.Workbook();
            const worksheet = workbook.addWorksheet('Lecture Reports');

            // Add headers
            worksheet.columns = [
                { header: 'Faculty', key: 'faculty_name', width: 20 },
                { header: 'Class', key: 'class_name', width: 15 },
                { header: 'Week', key: 'week_of_reporting', width: 15 },
                { header: 'Date', key: 'date_of_lecture', width: 15 },
                { header: 'Course', key: 'course_name', width: 25 },
                { header: 'Course Code', key: 'course_code', width: 15 },
                { header: 'Lecturer', key: 'lecturer_name', width: 20 },
                { header: 'Students Present', key: 'actual_students_present', width: 15 },
                { header: 'Total Students', key: 'total_registered_students', width: 15 },
                { header: 'Venue', key: 'venue', width: 15 },
                { header: 'Topic', key: 'topic_taught', width: 30 }
            ];

            // Add data
            results.forEach(report => {
                worksheet.addRow(report);
            });

            // Set response headers
            res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
            res.setHeader('Content-Disposition', 'attachment; filename=lecture-reports.xlsx');

            // Write to response
            await workbook.xlsx.write(res);
            res.end();
        });
    } catch (error) {
        console.error('Excel generation error:', error);
        res.status(500).json({ error: 'Failed to generate Excel report' });
    }
});

// ========== USER MANAGEMENT ========== //

// Get Users by Role (for Program Leader and Principal Lecturer)
app.get('/api/users/:role', authenticateToken, authorizeRoles('program_leader', 'principal_lecturer'), (req, res) => {
    const role = req.params.role;

    const query = 'SELECT id, username, email, faculty FROM users WHERE role = ? AND faculty = ?';
    db.execute(query, [role, req.user.faculty], (err, results) => {
        if (err) {
            console.error('Fetch users error:', err);
            return res.status(500).json({ error: 'Failed to fetch users' });
        }
        res.json(results);
    });
});

// ========== PROGRAM LEADER USER FEEDBACK ========== //

// Get All Users with Feedback (Program Leader only)
app.get('/api/users/feedback', authenticateToken, authorizeRoles('program_leader'), (req, res) => {
    const query = `
        SELECT u.id, u.username, u.email, u.role, u.faculty, u.feedback, u.feedback_date,
               fb.username as feedback_by_name
        FROM users u
        LEFT JOIN users fb ON u.feedback_by = fb.id
        WHERE u.faculty = ? AND u.role IN ('student', 'lecturer', 'principal_lecturer')
        ORDER BY u.role, u.username
    `;

    db.execute(query, [req.user.faculty], (err, results) => {
        if (err) {
            console.error('Fetch users with feedback error:', err);
            return res.status(500).json({ error: 'Failed to fetch users with feedback' });
        }
        res.json(results);
    });
});

// Add/Edit Feedback for a User (Program Leader only)
app.post('/api/users/:id/feedback', authenticateToken, authorizeRoles('program_leader'), (req, res) => {
    const userId = req.params.id;
    const { feedback } = req.body;

    if (!feedback || feedback.trim() === '') {
        return res.status(400).json({ error: 'Feedback cannot be empty' });
    }

    // Check if user exists and is in the same faculty
    const checkQuery = 'SELECT id FROM users WHERE id = ? AND faculty = ? AND role IN (\'student\', \'lecturer\', \'principal_lecturer\')';
    db.execute(checkQuery, [userId, req.user.faculty], (err, results) => {
        if (err) {
            console.error('Check user error:', err);
            return res.status(500).json({ error: 'Failed to check user' });
        }

        if (results.length === 0) {
            return res.status(404).json({ error: 'User not found or not authorized' });
        }

        const updateQuery = 'UPDATE users SET feedback = ?, feedback_date = NOW(), feedback_by = ? WHERE id = ?';
        db.execute(updateQuery, [feedback.trim(), req.user.id, userId], (err, result) => {
            if (err) {
                console.error('Update feedback error:', err);
                return res.status(500).json({ error: 'Failed to update feedback' });
            }

            if (result.affectedRows === 0) {
                return res.status(404).json({ error: 'User not found' });
            }

            res.json({ message: 'Feedback updated successfully' });
        });
    });
});

// Delete Feedback for a User (Program Leader only)
app.delete('/api/users/:id/feedback', authenticateToken, authorizeRoles('program_leader'), (req, res) => {
    const userId = req.params.id;

    // Check if user exists and is in the same faculty
    const checkQuery = 'SELECT id FROM users WHERE id = ? AND faculty = ? AND role IN (\'student\', \'lecturer\', \'principal_lecturer\')';
    db.execute(checkQuery, [userId, req.user.faculty], (err, results) => {
        if (err) {
            console.error('Check user error:', err);
            return res.status(500).json({ error: 'Failed to check user' });
        }

        if (results.length === 0) {
            return res.status(404).json({ error: 'User not found or not authorized' });
        }

        const updateQuery = 'UPDATE users SET feedback = NULL, feedback_date = NULL, feedback_by = NULL WHERE id = ?';
        db.execute(updateQuery, [userId], (err, result) => {
            if (err) {
                console.error('Delete feedback error:', err);
                return res.status(500).json({ error: 'Failed to delete feedback' });
            }

            if (result.affectedRows === 0) {
                return res.status(404).json({ error: 'User not found' });
            }

            res.json({ message: 'Feedback deleted successfully' });
        });
    });
});

// ========== DASHBOARD STATISTICS ========== //

// Get Dashboard Stats
app.get('/api/dashboard/stats', authenticateToken, (req, res) => {
    let reportQuery = 'SELECT COUNT(*) as totalReports FROM reports';
    let courseQuery = 'SELECT COUNT(*) as totalCourses FROM courses WHERE faculty = ?';
    let classQuery = 'SELECT COUNT(*) as totalClasses FROM classes WHERE faculty = ?';
    const params = [req.user.faculty];

    if (req.user.role === 'lecturer') {
        reportQuery += ' WHERE user_id = ?';
        params.unshift(req.user.id);
    } else if (req.user.role === 'principal_lecturer') {
        reportQuery += ' WHERE faculty_name = ?';
        params.unshift(req.user.faculty);
    }

    // Execute queries
    db.execute(reportQuery, req.user.role !== 'program_leader' ? [params[0]] : [], (err, reportResults) => {
        if (err) {
            console.error('Stats error:', err);
            return res.status(500).json({ error: 'Failed to fetch statistics' });
        }

        db.execute(courseQuery, [req.user.faculty], (err, courseResults) => {
            if (err) {
                console.error('Stats error:', err);
                return res.status(500).json({ error: 'Failed to fetch statistics' });
            }

            db.execute(classQuery, [req.user.faculty], (err, classResults) => {
                if (err) {
                    console.error('Stats error:', err);
                    return res.status(500).json({ error: 'Failed to fetch statistics' });
                }

                res.json({
                    totalReports: reportResults[0].totalReports,
                    totalCourses: courseResults[0].totalCourses,
                    totalClasses: classResults[0].totalClasses
                });
            });
        });
    });
});

// ========== CLASSES MANAGEMENT ========== //

// Get All Classes (Program Leader and Principal Lecturer)
app.get('/api/classes', authenticateToken, authorizeRoles('program_leader', 'principal_lecturer'), (req, res) => {
    const query = `
        SELECT c.*, u.username as lecturer_name
        FROM classes c
        LEFT JOIN users u ON c.lecturer_id = u.id
        WHERE c.faculty = ?
        ORDER BY c.created_at DESC
    `;

    db.execute(query, [req.user.faculty], (err, results) => {
        if (err) {
            console.error('Fetch classes error:', err);
            return res.status(500).json({ error: 'Failed to fetch classes' });
        }
        res.json(results);
    });
});

// Add New Class (Program Leader only)
app.post('/api/classes', authenticateToken, authorizeRoles('program_leader'), (req, res) => {
    const { className, lecturerId } = req.body;

    if (!className || className.trim() === '') {
        return res.status(400).json({ error: 'Class name is required' });
    }

    const query = 'INSERT INTO classes (class_name, faculty, lecturer_id) VALUES (?, ?, ?)';
    db.execute(query, [className.trim(), req.user.faculty, lecturerId || null], (err, result) => {
        if (err) {
            console.error('Add class error:', err);
            return res.status(500).json({ error: 'Failed to add class' });
        }
        res.status(201).json({
            message: 'Class added successfully',
            classId: result.insertId
        });
    });
});

// Update Class (Program Leader only)
app.put('/api/classes/:id', authenticateToken, authorizeRoles('program_leader'), (req, res) => {
    const classId = req.params.id;
    const { className, lecturerId } = req.body;

    if (!className || className.trim() === '') {
        return res.status(400).json({ error: 'Class name is required' });
    }

    const query = 'UPDATE classes SET class_name = ?, lecturer_id = ? WHERE id = ? AND faculty = ?';
    db.execute(query, [className.trim(), lecturerId || null, classId, req.user.faculty], (err, result) => {
        if (err) {
            console.error('Update class error:', err);
            return res.status(500).json({ error: 'Failed to update class' });
        }

        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Class not found' });
        }

        res.json({ message: 'Class updated successfully' });
    });
});

// Delete Class (Program Leader only)
app.delete('/api/classes/:id', authenticateToken, authorizeRoles('program_leader'), (req, res) => {
    const classId = req.params.id;

    const query = 'DELETE FROM classes WHERE id = ? AND faculty = ?';
    db.execute(query, [classId, req.user.faculty], (err, result) => {
        if (err) {
            console.error('Delete class error:', err);
            return res.status(500).json({ error: 'Failed to delete class' });
        }

        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Class not found' });
        }

        res.json({ message: 'Class deleted successfully' });
    });
});

// Assign Lecturer to Class (Program Leader and Principal Lecturer)
app.put('/api/classes/:id/assign', authenticateToken, authorizeRoles('program_leader', 'principal_lecturer'), (req, res) => {
    const classId = req.params.id;
    const { lecturerId } = req.body;

    const query = 'UPDATE classes SET lecturer_id = ? WHERE id = ? AND faculty = ?';
    db.execute(query, [lecturerId, classId, req.user.faculty], (err, result) => {
        if (err) {
            console.error('Assign lecturer to class error:', err);
            return res.status(500).json({ error: 'Failed to assign lecturer to class' });
        }

        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Class not found' });
        }

        res.json({ message: 'Lecturer assigned to class successfully' });
    });
});

// Health check endpoint
app.get('/api/health', (req, res) => {
    res.json({ 
        status: 'OK', 
        message: 'LUCT Reporting System Backend is running',
        timestamp: new Date().toISOString()
    });
});

// Start server
app.listen(PORT, () => {
    console.log(`LUCT Reporting System Backend running on port ${PORT}`);
    console.log(`Health check: http://localhost:${PORT}/api/health`);
});