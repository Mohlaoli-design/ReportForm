-- LUCT Reporting System Database Schema
-- Complete SQL script for creating all required tables

-- Create database
CREATE DATABASE IF NOT EXISTS luct_reporting;
USE luct_reporting;

-- Users table (core authentication and role management)
CREATE TABLE users (
    id INT PRIMARY KEY AUTO_INCREMENT,
    username VARCHAR(100) UNIQUE NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('student', 'lecturer', 'principal_lecturer', 'program_leader') NOT NULL,
    faculty VARCHAR(100),
    department VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    is_active BOOLEAN DEFAULT TRUE,
    INDEX idx_role (role),
    INDEX idx_email (email),
    INDEX idx_username (username)
);

-- Courses table (academic courses management)
CREATE TABLE courses (
    id INT PRIMARY KEY AUTO_INCREMENT,
    course_name VARCHAR(200) NOT NULL,
    course_code VARCHAR(20) UNIQUE NOT NULL,
    lecturer_id INT,
    program_leader_id INT,
    faculty VARCHAR(100),
    department VARCHAR(100),
    credits INT DEFAULT 3,
    semester VARCHAR(50),
    academic_year VARCHAR(20),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (lecturer_id) REFERENCES users(id) ON DELETE SET NULL,
    FOREIGN KEY (program_leader_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_course_code (course_code),
    INDEX idx_lecturer (lecturer_id),
    INDEX idx_program_leader (program_leader_id),
    INDEX idx_faculty (faculty),
    INDEX idx_department (department)
);

-- Modules table (course modules/units)
CREATE TABLE modules (
    id INT PRIMARY KEY AUTO_INCREMENT,
    module_name VARCHAR(200) NOT NULL,
    module_code VARCHAR(20) UNIQUE NOT NULL,
    course_id INT NOT NULL,
    lecturer_id INT,
    content TEXT,
    syllabus TEXT,
    credits INT DEFAULT 1,
    semester VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
    FOREIGN KEY (lecturer_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_module_code (module_code),
    INDEX idx_course (course_id),
    INDEX idx_lecturer (lecturer_id)
);

-- Classes table (class groups and scheduling)
CREATE TABLE classes (
    id INT PRIMARY KEY AUTO_INCREMENT,
    class_name VARCHAR(200) NOT NULL,
    course_id INT,
    lecturer_id INT,
    faculty VARCHAR(100),
    department VARCHAR(100),
    semester VARCHAR(50),
    academic_year VARCHAR(20),
    capacity INT DEFAULT 50,
    enrolled_students INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE SET NULL,
    FOREIGN KEY (lecturer_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_class_name (class_name),
    INDEX idx_course (course_id),
    INDEX idx_lecturer (lecturer_id),
    INDEX idx_faculty (faculty),
    INDEX idx_department (department)
);

-- Student enrollments table (student-class relationships)
CREATE TABLE student_enrollments (
    id INT PRIMARY KEY AUTO_INCREMENT,
    student_id INT NOT NULL,
    class_id INT NOT NULL,
    enrollment_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    status ENUM('active', 'completed', 'withdrawn') DEFAULT 'active',
    grade VARCHAR(5),
    attendance_percentage DECIMAL(5,2) DEFAULT 0.00,
    FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE CASCADE,
    UNIQUE KEY unique_enrollment (student_id, class_id),
    INDEX idx_student (student_id),
    INDEX idx_class (class_id),
    INDEX idx_status (status)
);

-- Reports table (performance and progress reports)
CREATE TABLE reports (
    id INT PRIMARY KEY AUTO_INCREMENT,
    title VARCHAR(200) NOT NULL,
    content TEXT,
    report_type ENUM('student_performance', 'class_performance', 'department_summary', 'system_overview') NOT NULL,
    submitted_by INT NOT NULL,
    reviewed_by INT,
    class_id INT,
    course_id INT,
    semester VARCHAR(50),
    academic_year VARCHAR(20),
    status ENUM('draft', 'submitted', 'reviewed', 'approved') DEFAULT 'draft',
    feedback TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (submitted_by) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (reviewed_by) REFERENCES users(id) ON DELETE SET NULL,
    FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE SET NULL,
    FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE SET NULL,
    INDEX idx_submitted_by (submitted_by),
    INDEX idx_reviewed_by (reviewed_by),
    INDEX idx_class (class_id),
    INDEX idx_course (course_id),
    INDEX idx_status (status),
    INDEX idx_report_type (report_type)
);

-- Ratings table (user ratings and feedback)
CREATE TABLE ratings (
    id INT PRIMARY KEY AUTO_INCREMENT,
    rater_id INT NOT NULL,
    rated_id INT NOT NULL,
    rating_type ENUM('lecturer_rating', 'course_rating', 'module_rating') NOT NULL,
    target_id INT NOT NULL, -- ID of lecturer, course, or module being rated
    rating_value INT NOT NULL CHECK (rating_value >= 1 AND rating_value <= 5),
    comments TEXT,
    semester VARCHAR(50),
    academic_year VARCHAR(20),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (rater_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (rated_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_rater (rater_id),
    INDEX idx_rated (rated_id),
    INDEX idx_target (target_id),
    INDEX idx_rating_type (rating_type),
    INDEX idx_rating_value (rating_value)
);

-- Monitoring data table (student progress tracking)
CREATE TABLE monitoring_data (
    id INT PRIMARY KEY AUTO_INCREMENT,
    student_id INT NOT NULL,
    class_id INT,
    module_id INT,
    monitoring_type ENUM('attendance', 'performance', 'engagement', 'assessment') NOT NULL,
    data_value DECIMAL(5,2),
    notes TEXT,
    monitored_by INT NOT NULL,
    monitoring_date DATE NOT NULL,
    semester VARCHAR(50),
    academic_year VARCHAR(20),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE SET NULL,
    FOREIGN KEY (module_id) REFERENCES modules(id) ON DELETE SET NULL,
    FOREIGN KEY (monitored_by) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_student (student_id),
    INDEX idx_class (class_id),
    INDEX idx_module (module_id),
    INDEX idx_monitored_by (monitored_by),
    INDEX idx_monitoring_type (monitoring_type),
    INDEX idx_monitoring_date (monitoring_date)
);

-- User sessions table (authentication tracking)
CREATE TABLE user_sessions (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    session_token VARCHAR(255) UNIQUE NOT NULL,
    ip_address VARCHAR(45),
    user_agent TEXT,
    login_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    logout_time TIMESTAMP NULL,
    is_active BOOLEAN DEFAULT TRUE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user (user_id),
    INDEX idx_session_token (session_token),
    INDEX idx_active (is_active)
);

-- System logs table (audit trail)
CREATE TABLE system_logs (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT,
    action VARCHAR(100) NOT NULL,
    resource_type VARCHAR(50),
    resource_id INT,
    description TEXT,
    ip_address VARCHAR(45),
    user_agent TEXT,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_user (user_id),
    INDEX idx_action (action),
    INDEX idx_resource_type (resource_type),
    INDEX idx_timestamp (timestamp)
);

-- Insert sample data for testing
INSERT INTO users (username, email, password_hash, role, faculty, department) VALUES
('admin', 'admin@luct.edu', '$2b$10$dummy.hash.for.demo', 'program_leader', 'ICT', 'Computer Science'),
('prl_john', 'john@luct.edu', '$2b$10$dummy.hash.for.demo', 'principal_lecturer', 'ICT', 'Information Technology'),
('lecturer_smith', 'smith@luct.edu', '$2b$10$dummy.hash.for.demo', 'lecturer', 'ICT', 'Information Technology'),
('student_alice', 'alice@luct.edu', '$2b$10$dummy.hash.for.demo', 'student', 'ICT', 'Information Technology'),
('student_bob', 'bob@luct.edu', '$2b$10$dummy.hash.for.demo', 'student', 'ICT', 'Information Technology');

INSERT INTO courses (course_name, course_code, lecturer_id, program_leader_id, faculty, department, credits, semester) VALUES
('Diploma in Information Technology', 'DIT', 3, 1, 'ICT', 'Information Technology', 3, 'Semester 1'),
('Diploma in Business Information Technology', 'DBIT', 3, 1, 'ICT', 'Information Technology', 3, 'Semester 2'),
('BSc Business Information Technology', 'BBIT', 3, 1, 'ICT', 'Information Technology', 3, 'Semester 3');

INSERT INTO modules (module_name, module_code, course_id, lecturer_id, content, credits) VALUES
('Introduction to Programming', 'IT101', 1, 3, 'Basic programming concepts using Python', 1),
('Database Systems', 'DB101', 1, 3, 'Relational database design and SQL', 1),
('Web Development', 'WD101', 2, 3, 'HTML, CSS, and JavaScript fundamentals', 1),
('Business Systems Analysis', 'BSA101', 2, 3, 'Systems analysis and design principles', 1),
('Advanced Programming', 'AP101', 3, 3, 'Object-oriented programming and design patterns', 1);

INSERT INTO classes (class_name, course_id, lecturer_id, faculty, department, semester, capacity) VALUES
('DIT Semester 1 2024', 1, 3, 'ICT', 'Information Technology', 'Semester 1', 50),
('DBIT Semester 2 2024', 2, 3, 'ICT', 'Information Technology', 'Semester 2', 45),
('BBIT Semester 3 2024', 3, 3, 'ICT', 'Information Technology', 'Semester 3', 40);

INSERT INTO student_enrollments (student_id, class_id, status) VALUES
(4, 1, 'active'),
(5, 1, 'active'),
(4, 2, 'active'),
(5, 3, 'active');

-- Create indexes for better performance
CREATE INDEX idx_users_role_active ON users(role, is_active);
CREATE INDEX idx_courses_faculty_dept ON courses(faculty, department);
CREATE INDEX idx_modules_course_lecturer ON modules(course_id, lecturer_id);
CREATE INDEX idx_classes_faculty_dept ON classes(faculty, department);
CREATE INDEX idx_reports_status_date ON reports(status, created_at);
CREATE INDEX idx_ratings_target_type ON ratings(target_id, rating_type);
CREATE INDEX idx_monitoring_student_date ON monitoring_data(student_id, monitoring_date);

-- Create views for common queries
CREATE VIEW user_details AS
SELECT
    u.id,
    u.username,
    u.email,
    u.role,
    u.faculty,
    u.department,
    u.created_at,
    u.is_active
FROM users u;

CREATE VIEW course_details AS
SELECT
    c.id,
    c.course_name,
    c.course_code,
    c.credits,
    c.semester,
    c.faculty,
    c.department,
    u.username as lecturer_name,
    pl.username as program_leader_name,
    c.created_at
FROM courses c
LEFT JOIN users u ON c.lecturer_id = u.id
LEFT JOIN users pl ON c.program_leader_id = pl.id;

CREATE VIEW module_details AS
SELECT
    m.id,
    m.module_name,
    m.module_code,
    m.credits,
    m.semester,
    m.content,
    c.course_name,
    c.course_code,
    u.username as lecturer_name,
    m.created_at
FROM modules m
JOIN courses c ON m.course_id = c.id
LEFT JOIN users u ON m.lecturer_id = u.id;

CREATE VIEW class_details AS
SELECT
    cl.id,
    cl.class_name,
    cl.semester,
    cl.academic_year,
    cl.capacity,
    cl.enrolled_students,
    c.course_name,
    c.course_code,
    u.username as lecturer_name,
    cl.faculty,
    cl.department,
    cl.created_at
FROM classes cl
LEFT JOIN courses c ON cl.course_id = c.id
LEFT JOIN users u ON cl.lecturer_id = u.id;

CREATE VIEW student_performance AS
SELECT
    se.student_id,
    u.username as student_name,
    u.email,
    cd.class_name,
    cd.course_name,
    cd.course_code,
    se.status,
    se.grade,
    se.attendance_percentage,
    se.enrollment_date
FROM student_enrollments se
JOIN users u ON se.student_id = u.id
JOIN class_details cd ON se.class_id = cd.id;

CREATE VIEW lecturer_ratings AS
SELECT
    r.target_id,
    u.username as lecturer_name,
    AVG(r.rating_value) as average_rating,
    COUNT(r.id) as total_ratings,
    MAX(r.created_at) as last_rating_date
FROM ratings r
JOIN users u ON r.target_id = u.id
WHERE r.rating_type = 'lecturer_rating'
GROUP BY r.target_id, u.username;

-- Create stored procedures for common operations
DELIMITER //

CREATE PROCEDURE enroll_student(IN p_student_id INT, IN p_class_id INT)
BEGIN
    DECLARE current_enrolled INT;
    DECLARE class_capacity INT;

    -- Check if student is already enrolled
    IF EXISTS (SELECT 1 FROM student_enrollments WHERE student_id = p_student_id AND class_id = p_class_id) THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Student is already enrolled in this class';
    END IF;

    -- Check class capacity
    SELECT enrolled_students, capacity INTO current_enrolled, class_capacity
    FROM classes WHERE id = p_class_id;

    IF current_enrolled >= class_capacity THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Class is at full capacity';
    END IF;

    -- Enroll student
    INSERT INTO student_enrollments (student_id, class_id) VALUES (p_student_id, p_class_id);

    -- Update enrolled count
    UPDATE classes SET enrolled_students = enrolled_students + 1 WHERE id = p_class_id;
END //

CREATE PROCEDURE submit_report(
    IN p_title VARCHAR(200),
    IN p_content TEXT,
    IN p_report_type VARCHAR(50),
    IN p_submitted_by INT,
    IN p_class_id INT,
    IN p_course_id INT,
    IN p_semester VARCHAR(50)
)
BEGIN
    INSERT INTO reports (title, content, report_type, submitted_by, class_id, course_id, semester, status)
    VALUES (p_title, p_content, p_report_type, p_submitted_by, p_class_id, p_course_id, p_semester, 'submitted');
END //

CREATE PROCEDURE add_rating(
    IN p_rater_id INT,
    IN p_rated_id INT,
    IN p_rating_type VARCHAR(50),
    IN p_target_id INT,
    IN p_rating_value INT,
    IN p_comments TEXT
)
BEGIN
    IF p_rating_value < 1 OR p_rating_value > 5 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Rating value must be between 1 and 5';
    END IF;

    INSERT INTO ratings (rater_id, rated_id, rating_type, target_id, rating_value, comments)
    VALUES (p_rater_id, p_rated_id, p_rating_type, p_target_id, p_rating_value, p_comments);
END //

DELIMITER ;

-- Create triggers for audit logging
DELIMITER //

CREATE TRIGGER audit_user_changes
AFTER UPDATE ON users
FOR EACH ROW
BEGIN
    INSERT INTO system_logs (user_id, action, resource_type, resource_id, description)
    VALUES (
        NEW.id,
        'UPDATE',
        'user',
        NEW.id,
        CONCAT('User profile updated: ', NEW.username)
    );
END //

CREATE TRIGGER audit_course_changes
AFTER INSERT ON courses
FOR EACH ROW
BEGIN
    INSERT INTO system_logs (user_id, action, resource_type, resource_id, description)
    VALUES (
        NEW.program_leader_id,
        'CREATE',
        'course',
        NEW.id,
        CONCAT('New course created: ', NEW.course_name, ' (', NEW.course_code, ')')
    );
END //

CREATE TRIGGER audit_rating_submitted
AFTER INSERT ON ratings
FOR EACH ROW
BEGIN
    INSERT INTO system_logs (user_id, action, resource_type, resource_id, description)
    VALUES (
        NEW.rater_id,
        'CREATE',
        'rating',
        NEW.id,
        CONCAT('New rating submitted for target ID: ', NEW.target_id, ' (', NEW.rating_type, ')')
    );
END //

DELIMITER ;

-- Grant permissions (adjust as needed for your environment)
-- GRANT ALL PRIVILEGES ON luct_reporting.* TO 'luct_user'@'localhost' IDENTIFIED BY 'secure_password';
-- FLUSH PRIVILEGES;
