-- database_setup.sql
CREATE DATABASE IF NOT EXISTS luct_reporting_system;
USE luct_reporting_system;

-- Users table
CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(100) NOT NULL UNIQUE,
    email VARCHAR(255) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    role ENUM('student', 'lecturer', 'principal_lecturer', 'program_leader') NOT NULL,
    faculty VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Courses table
CREATE TABLE courses (
    id INT AUTO_INCREMENT PRIMARY KEY,
    course_name VARCHAR(255) NOT NULL,
    course_code VARCHAR(50) NOT NULL UNIQUE,
    faculty VARCHAR(100) NOT NULL,
    lecturer_id INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (lecturer_id) REFERENCES users(id) ON DELETE SET NULL
);

-- Modules table
CREATE TABLE modules (
    id INT AUTO_INCREMENT PRIMARY KEY,
    module_name VARCHAR(255) NOT NULL,
    module_code VARCHAR(50) NOT NULL UNIQUE,
    content TEXT,
    course_id INT NOT NULL,
    lecturer_id INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
    FOREIGN KEY (lecturer_id) REFERENCES users(id) ON DELETE SET NULL
);

-- Classes table
CREATE TABLE classes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    class_name VARCHAR(255) NOT NULL,
    faculty VARCHAR(100) NOT NULL,
    lecturer_id INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (lecturer_id) REFERENCES users(id) ON DELETE SET NULL
);

-- Reports table
CREATE TABLE reports (
    id INT AUTO_INCREMENT PRIMARY KEY,
    faculty_name VARCHAR(100) NOT NULL,
    class_name VARCHAR(100) NOT NULL,
    week_of_reporting VARCHAR(50) NOT NULL,
    date_of_lecture DATE NOT NULL,
    course_name VARCHAR(255) NOT NULL,
    course_code VARCHAR(50) NOT NULL,
    lecturer_name VARCHAR(100) NOT NULL,
    actual_students_present INT NOT NULL,
    total_registered_students INT NOT NULL,
    venue VARCHAR(100) NOT NULL,
    scheduled_lecture_time TIME NOT NULL,
    topic_taught TEXT NOT NULL,
    learning_outcomes TEXT NOT NULL,
    lecturer_recommendations TEXT,
    prl_feedback TEXT,
    feedback_date TIMESTAMP NULL,
    user_id INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Ratings table
CREATE TABLE ratings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    report_id INT NOT NULL,
    user_id INT NOT NULL,
    rating INT NOT NULL CHECK (rating >= 1 AND rating <= 5),
    comment TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (report_id) REFERENCES reports(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE KEY unique_rating (report_id, user_id)
);

-- Lecturer Ratings table (for Program Leader to rate lecturers)
CREATE TABLE lecturer_ratings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    lecturer_id INT NOT NULL,
    rater_id INT NOT NULL,
    rating INT NOT NULL CHECK (rating >= 1 AND rating <= 5),
    comment TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (lecturer_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (rater_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE KEY unique_lecturer_rating (lecturer_id, rater_id)
);

-- Insert sample data
INSERT INTO users (username, email, password, role, faculty) VALUES
('admin_pl', 'pl@luct.ac.ls', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'program_leader', 'ICT'),
('john_lecturer', 'john@luct.ac.ls', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'lecturer', 'ICT'),
('santi_prl', 'santi@luct.ac.ls', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'principal_lecturer', 'ICT'),
('student1', 'student1@luct.ac.ls', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'student', 'ICT');

INSERT INTO courses (course_name, course_code, faculty, lecturer_id) VALUES
('Web Application Development', 'DIWA2110', 'ICT', 2),
('Database Management', 'DBMS2101', 'ICT', 2),
('Business Information Systems', 'BIS2101', 'ICT', 2);

INSERT INTO classes (class_name, faculty, lecturer_id) VALUES
('DIT Semester 1', 'ICT', 2),
('DBIT Semester 2', 'ICT', 2),
('BBIT Semester 3', 'ICT', 2);

INSERT INTO modules (module_name, module_code, content, course_id, lecturer_id) VALUES
('React Fundamentals', 'REACT101', 'Introduction to React components, state, and props. Covers hooks and functional components.', 1, 2),
('Advanced JavaScript', 'JSADV201', 'Deep dive into ES6+ features, async programming, and DOM manipulation.', 1, 2),
('SQL Basics', 'SQL101', 'Fundamentals of SQL queries, joins, and database design.', 2, 2),
('NoSQL Databases', 'NOSQL201', 'Overview of MongoDB, Cassandra, and document-oriented databases.', 2, 2),
('ERP Systems', 'ERP301', 'Enterprise Resource Planning systems like SAP and Oracle.', 3, 2),
('Data Analytics', 'DA301', 'Introduction to data visualization and analysis tools.', 3, 2);

INSERT INTO reports (faculty_name, class_name, week_of_reporting, date_of_lecture, course_name, course_code, lecturer_name, actual_students_present, total_registered_students, venue, scheduled_lecture_time, topic_taught, learning_outcomes, lecturer_recommendations, prl_feedback, user_id) VALUES
('ICT', 'Year 2 Diploma', 'Week 5', '2024-02-15', 'Web Application Development', 'DIWA2110', 'John Lecturer', 25, 30, 'Room A101', '10:00:00', 'React Components and State', 'Students will understand React state management and component lifecycle.', 'More practice exercises needed.', 'Good coverage of fundamentals; encourage group projects.', 2),
('ICT', 'Year 2 Diploma', 'Week 6', '2024-02-22', 'Database Management', 'DBMS2101', 'John Lecturer', 28, 30, 'Room B202', '14:00:00', 'SQL Joins and Subqueries', 'Students will be able to write complex SQL queries.', 'Review normalization concepts.', 'Excellent explanation; add real-world examples.', 2),
('ICT', 'Year 3 Degree', 'Week 4', '2024-02-08', 'Business Information Systems', 'BIS2101', 'John Lecturer', 20, 25, 'Room C303', '09:00:00', 'ERP System Architecture', 'Students will grasp ERP integration and modules.', 'Slow pace; speed up for advanced topics.', NULL, 2);

-- Add feedback columns to users table for Program Leader feedback
ALTER TABLE users ADD COLUMN feedback TEXT;
ALTER TABLE users ADD COLUMN feedback_date TIMESTAMP NULL;
ALTER TABLE users ADD COLUMN feedback_by INT;
ALTER TABLE users ADD CONSTRAINT fk_feedback_by FOREIGN KEY (feedback_by) REFERENCES users(id) ON DELETE SET NULL;
