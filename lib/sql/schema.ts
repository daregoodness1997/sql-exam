export const SEED_SQL = `
CREATE TABLE departments (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  building TEXT,
  budget INTEGER,
  head TEXT
);

CREATE TABLE students (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT,
  department_id INTEGER,
  gpa REAL,
  enrollment_year INTEGER,
  FOREIGN KEY (department_id) REFERENCES departments(id)
);

CREATE TABLE courses (
  id INTEGER PRIMARY KEY,
  title TEXT NOT NULL,
  credits INTEGER,
  instructor TEXT,
  department_id INTEGER,
  FOREIGN KEY (department_id) REFERENCES departments(id)
);

CREATE TABLE enrollments (
  id INTEGER PRIMARY KEY,
  student_id INTEGER,
  course_id INTEGER,
  grade TEXT,
  score INTEGER,
  semester TEXT,
  FOREIGN KEY (student_id) REFERENCES students(id),
  FOREIGN KEY (course_id) REFERENCES courses(id)
);

INSERT INTO departments (id, name, building, budget, head) VALUES
  (1, 'Computer Science', 'Science Hall', 1200000, 'Dr. Ada Lovelace'),
  (2, 'Mathematics', 'Newton Building', 800000, 'Dr. Emmy Noether'),
  (3, 'Physics', 'Einstein Lab', 950000, 'Dr. Niels Bohr'),
  (4, 'Biology', 'Darwin Wing', 700000, 'Dr. Rosalind Franklin'),
  (5, 'Chemistry', 'Curie Center', 650000, 'Dr. Marie Curie'),
  (6, 'History', 'Humanities Block', NULL, 'Dr. Herodotus'),
  (7, 'Philosophy', 'Logic Annex', 500000, 'Dr. Socrates');

INSERT INTO students (id, name, email, department_id, gpa, enrollment_year) VALUES
  (1, 'Alice Johnson', 'alice.johnson@university.edu', 1, 3.9, 2022),
  (2, 'Bob Smith', 'bob.smith@university.edu', 1, 3.2, 2023),
  (3, 'Carol Williams', 'carol.williams@university.edu', 2, 3.7, 2023),
  (4, 'David Brown', 'david.brown@university.edu', 1, NULL, 2021),
  (5, 'Emma Davis', 'emma.davis@university.edu', 3, 3.5, 2022),
  (6, 'Frank Miller', 'frank.miller@university.edu', 2, 2.8, 2023),
  (7, 'Grace Lee', 'grace.lee@university.edu', 4, 3.95, 2020),
  (8, 'Henry Wilson', 'henry.wilson@university.edu', 1, 3.1, 2024),
  (9, 'Isabella Moore', 'isabella.moore@university.edu', 5, 3.6, 2022),
  (10, 'Jack Taylor', 'jack.taylor@university.edu', 3, NULL, 2023),
  (11, 'Karen Anderson', 'karen.anderson@university.edu', 1, 3.4, 2021),
  (12, 'Liam Thomas', 'liam.thomas@university.edu', 2, 3.0, 2024),
  (13, 'Mia Jackson', 'mia.jackson@university.edu', 6, 3.8, 2022),
  (14, 'Noah White', 'noah.white@university.edu', 1, 2.5, 2023),
  (15, 'Olivia Harris', 'olivia.harris@university.edu', 4, 3.75, 2021),
  (16, 'Peter Clark', 'peter.clark@university.edu', 3, 3.3, 2024);

INSERT INTO courses (id, title, credits, instructor, department_id) VALUES
  (1, 'Introduction to Programming', 4, 'Dr. Ada Lovelace', 1),
  (2, 'Data Structures', 4, 'Dr. Alan Turing', 1),
  (3, 'Database Systems', 3, 'Dr. Edgar Codd', 1),
  (4, 'Linear Algebra', 3, 'Dr. Emmy Noether', 2),
  (5, 'Calculus I', 4, 'Dr. Isaac Newton', 2),
  (6, 'Quantum Mechanics', 4, 'Dr. Niels Bohr', 3),
  (7, 'Organic Chemistry', 4, 'Dr. Marie Curie', 5),
  (8, 'Molecular Biology', 3, 'Dr. Rosalind Franklin', 4),
  (9, 'World History', 3, 'Dr. Herodotus', 6),
  (10, 'Operating Systems', 3, 'Dr. Grace Hopper', 1);

INSERT INTO enrollments (id, student_id, course_id, grade, score, semester) VALUES
  (1, 1, 1, 'A', 95, '2023-Fall'),
  (2, 1, 2, 'A', 92, '2024-Spring'),
  (3, 1, 3, 'A-', 90, '2024-Spring'),
  (4, 2, 1, 'B', 82, '2023-Fall'),
  (5, 2, 3, 'C', 70, '2024-Spring'),
  (6, 3, 4, 'A', 93, '2023-Fall'),
  (7, 3, 5, 'B+', 88, '2024-Spring'),
  (8, 4, 1, NULL, NULL, '2023-Fall'),
  (9, 4, 2, 'D', 60, '2024-Spring'),
  (10, 5, 6, 'A', 94, '2023-Fall'),
  (11, 5, 5, 'B', 84, '2024-Spring'),
  (12, 6, 4, 'C', 72, '2023-Fall'),
  (13, 6, 2, NULL, NULL, '2024-Spring'),
  (14, 7, 8, 'A', 96, '2023-Fall'),
  (15, 7, 6, 'A', 91, '2024-Spring'),
  (16, 8, 1, 'B-', 80, '2023-Fall'),
  (17, 8, 3, 'C+', 77, '2024-Spring'),
  (18, 9, 7, 'A', 95, '2023-Fall'),
  (19, 9, 5, 'B', 85, '2024-Spring'),
  (20, 10, 6, NULL, NULL, '2023-Fall'),
  (21, 10, 5, 'F', 45, '2024-Spring'),
  (22, 11, 1, 'A', 94, '2023-Fall'),
  (23, 11, 3, 'B+', 87, '2024-Spring'),
  (24, 11, 10, 'A', 92, '2024-Spring'),
  (25, 12, 4, 'C', 74, '2023-Fall'),
  (26, 13, 4, 'B', 83, '2024-Spring'),
  (27, 13, 8, 'A-', 90, '2024-Spring'),
  (28, 14, 1, 'D', 62, '2023-Fall'),
  (29, 14, 3, 'F', 40, '2024-Spring'),
  (30, 15, 8, 'A', 95, '2023-Fall'),
  (31, 15, 7, 'B+', 88, '2024-Spring'),
  (32, 7, 3, 'A', 89, '2024-Spring'),
  (33, 9, 8, 'B+', 86, '2024-Spring'),
  (34, 5, 3, 'B', 81, '2023-Fall');
`.trim();

export const SCHEMA_TABLES = ["departments", "students", "courses", "enrollments"] as const;
