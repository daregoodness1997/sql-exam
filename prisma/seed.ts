import path from "node:path";
import { config as loadEnv } from "dotenv";
import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaClient } from "../lib/generated/prisma/client";
import { ExamStatus } from "../lib/generated/prisma/enums";

loadEnv({ path: path.resolve(process.cwd(), ".env.local") });
loadEnv();

const prisma = new PrismaClient({
  adapter: new PrismaNeon({ connectionString: process.env.DATABASE_URL }),
});

type QuestionSeed = {
  title: string;
  prompt: string;
  category: string;
  difficulty: "Beginner" | "Intermediate" | "Advanced";
  points: number;
  referenceSQL: string;
  hint: string;
  orderMatters?: boolean;
  checklist?: Array<{ label: string; pattern: string; negate?: boolean }>;
};

const exams: Array<{
  code: string;
  title: string;
  course: string;
  durationMinutes: number;
  passPercentage: number;
  status: ExamStatus;
  questions: QuestionSeed[];
}> = [
  {
    code: "SQL-QUIZ-101",
    title: "Quick Practice Quiz: SELECT & Aggregations",
    course: "CS-302 • Foundations",
    durationMinutes: 20,
    passPercentage: 70,
    status: ExamStatus.PUBLISHED,
    questions: [
      {
        title: "List all students",
        prompt: "Return the id, name, department_id and gpa of every student.",
        category: "1. Basic SELECT & Filtering",
        difficulty: "Beginner",
        points: 5,
        referenceSQL: "SELECT id, name, department_id, gpa FROM students",
        hint: "Use SELECT with the column list and the students table.",
      },
      {
        title: "Students above 3.5 GPA",
        prompt: "List the name and gpa of students whose GPA is greater than 3.5.",
        category: "1. Basic SELECT & Filtering",
        difficulty: "Beginner",
        points: 5,
        referenceSQL: "SELECT name, gpa FROM students WHERE gpa > 3.5",
        hint: "Add a WHERE clause comparing gpa to 3.5.",
      },
      {
        title: "Four-credit courses",
        prompt: "Show the title and credits of courses worth 4 credits.",
        category: "1. Basic SELECT & Filtering",
        difficulty: "Beginner",
        points: 5,
        referenceSQL: "SELECT title, credits FROM courses WHERE credits = 4",
        hint: "Filter the courses table where credits equals 4.",
      },
      {
        title: "Students starting with A",
        prompt: "Return the names of students whose name starts with the letter A.",
        category: "2. Pattern Matching, NULLs & Sorting",
        difficulty: "Beginner",
        points: 5,
        referenceSQL: "SELECT name FROM students WHERE name LIKE 'A%'",
        hint: "Use LIKE with the pattern 'A%'.",
      },
      {
        title: "Students with no GPA",
        prompt: "Find students whose gpa is NULL.",
        category: "2. Pattern Matching, NULLs & Sorting",
        difficulty: "Beginner",
        points: 5,
        referenceSQL: "SELECT name FROM students WHERE gpa IS NULL",
        hint: "NULL is compared with IS NULL, not =.",
      },
      {
        title: "GPA letter bands",
        prompt: "Show each student's name and a gpa_band using CASE: High for GPA >= 3.5, Medium for >= 3.0, otherwise Low.",
        category: "3. Scalar Functions & CASE",
        difficulty: "Beginner",
        points: 5,
        referenceSQL:
          "SELECT name, CASE WHEN gpa >= 3.5 THEN 'High' WHEN gpa >= 3.0 THEN 'Medium' ELSE 'Low' END AS gpa_band FROM students WHERE gpa IS NOT NULL",
        hint: "Use a CASE expression with two WHEN branches and an ELSE.",
      },
      {
        title: "Average GPA",
        prompt: "Return the average gpa across all students as avg_gpa.",
        category: "4. Aggregate Functions",
        difficulty: "Intermediate",
        points: 10,
        referenceSQL: "SELECT AVG(gpa) AS avg_gpa FROM students",
        hint: "Use the AVG aggregate function.",
      },
      {
        title: "Students per department",
        prompt: "Return department_id and the number of students (student_count) in each department.",
        category: "5. GROUP BY & HAVING",
        difficulty: "Intermediate",
        points: 10,
        referenceSQL:
          "SELECT department_id, COUNT(*) AS student_count FROM students GROUP BY department_id",
        hint: "Group by department_id and use COUNT(*).",
        checklist: [
          { label: "Uses GROUP BY", pattern: "\\bGROUP\\s+BY\\b" },
          { label: "Uses COUNT", pattern: "\\bCOUNT\\s*\\(" },
        ],
      },
      {
        title: "Students with department names",
        prompt: "List each student's name and their department name as department.",
        category: "6. INNER JOINs & Multi-Table",
        difficulty: "Intermediate",
        points: 10,
        referenceSQL:
          "SELECT s.name, d.name AS department FROM students s JOIN departments d ON s.department_id = d.id",
        hint: "Join students to departments on department_id = id.",
        checklist: [
          { label: "Joins the departments table", pattern: "\\bJOIN\\s+departments\\b" },
          { label: "Does not use SELECT *", pattern: "SELECT\\s+\\*", negate: true },
        ],
      },
      {
        title: "Students with no enrollments",
        prompt: "Return the names of students who are not enrolled in any course.",
        category: "7. LEFT JOINs, Self & Anti-Joins",
        difficulty: "Intermediate",
        points: 10,
        referenceSQL:
          "SELECT s.name FROM students s LEFT JOIN enrollments e ON s.id = e.student_id WHERE e.id IS NULL",
        hint: "LEFT JOIN and keep rows where the enrollment id is NULL.",
      },
    ],
  },
  {
    code: "SQL-MID-2026",
    title: "Midterm Exam: Core SQL, Grouping & Joins",
    course: "CS-302 • Database Systems",
    durationMinutes: 45,
    passPercentage: 70,
    status: ExamStatus.PUBLISHED,
    questions: [
      {
        title: "Students sorted by GPA",
        prompt: "List student name and gpa ordered from highest to lowest GPA.",
        category: "2. Pattern Matching, NULLs & Sorting",
        difficulty: "Beginner",
        points: 5,
        referenceSQL: "SELECT name, gpa FROM students WHERE gpa IS NOT NULL ORDER BY gpa DESC",
        hint: "Use ORDER BY gpa DESC.",
        orderMatters: true,
      },
      {
        title: "Courses with Data in the title",
        prompt: "Return the titles of courses whose title contains Data.",
        category: "2. Pattern Matching, NULLs & Sorting",
        difficulty: "Beginner",
        points: 5,
        referenceSQL: "SELECT title FROM courses WHERE title LIKE '%Data%'",
        hint: "Use LIKE with % on both sides.",
      },
      {
        title: "Uppercase student names",
        prompt: "Return every student name in uppercase as upper_name.",
        category: "3. Scalar Functions & CASE",
        difficulty: "Beginner",
        points: 5,
        referenceSQL: "SELECT UPPER(name) AS upper_name FROM students",
        hint: "Use the UPPER function.",
      },
      {
        title: "Pass or fail",
        prompt: "For enrollments with a non-null score, return student_id, course_id and result: Pass when score >= 60, otherwise Fail.",
        category: "3. Scalar Functions & CASE",
        difficulty: "Beginner",
        points: 5,
        referenceSQL:
          "SELECT student_id, course_id, CASE WHEN score >= 60 THEN 'Pass' ELSE 'Fail' END AS result FROM enrollments WHERE score IS NOT NULL",
        hint: "Use CASE WHEN score >= 60.",
      },
      {
        title: "Total department budget",
        prompt: "Return the sum of all department budgets as total_budget.",
        category: "4. Aggregate Functions",
        difficulty: "Intermediate",
        points: 10,
        referenceSQL: "SELECT SUM(budget) AS total_budget FROM departments",
        hint: "SUM ignores NULL values.",
      },
      {
        title: "Average score per course",
        prompt: "Return course_id and the average score (avg_score) for each course with scores.",
        category: "5. GROUP BY & HAVING",
        difficulty: "Intermediate",
        points: 10,
        referenceSQL:
          "SELECT course_id, AVG(score) AS avg_score FROM enrollments WHERE score IS NOT NULL GROUP BY course_id",
        hint: "Group enrollments by course_id and average score.",
      },
      {
        title: "Departments with more than 3 students",
        prompt: "Return department_id and student_count for departments with more than three students.",
        category: "5. GROUP BY & HAVING",
        difficulty: "Intermediate",
        points: 10,
        referenceSQL:
          "SELECT department_id, COUNT(*) AS student_count FROM students GROUP BY department_id HAVING COUNT(*) > 3",
        hint: "Use HAVING COUNT(*) > 3 after GROUP BY.",
      },
      {
        title: "Student course roster",
        prompt: "List student name, course title, grade and score for every enrollment.",
        category: "6. INNER JOINs & Multi-Table",
        difficulty: "Intermediate",
        points: 10,
        referenceSQL:
          "SELECT s.name, c.title, e.grade, e.score FROM enrollments e JOIN students s ON e.student_id = s.id JOIN courses c ON e.course_id = c.id",
        hint: "Join enrollments to students and courses.",
      },
      {
        title: "Course enrollment counts",
        prompt: "Return each course title and its enrollment count as enrollment_count, including courses with zero enrollments.",
        category: "7. LEFT JOINs, Self & Anti-Joins",
        difficulty: "Intermediate",
        points: 10,
        referenceSQL:
          "SELECT c.title, COUNT(e.id) AS enrollment_count FROM courses c LEFT JOIN enrollments e ON c.id = e.course_id GROUP BY c.id, c.title",
        hint: "LEFT JOIN courses to enrollments and count e.id.",
      },
      {
        title: "Students above average GPA",
        prompt: "Return name and gpa for students whose GPA is above the overall average GPA.",
        category: "8. Subqueries (IN, EXISTS, Scalar)",
        difficulty: "Advanced",
        points: 15,
        referenceSQL:
          "SELECT name, gpa FROM students WHERE gpa > (SELECT AVG(gpa) FROM students)",
        hint: "Use a scalar subquery that computes AVG(gpa).",
      },
      {
        title: "Top score per course",
        prompt: "Return course_id, student_id and score for the highest score in each course.",
        category: "10. Window Functions & Analytics",
        difficulty: "Advanced",
        points: 15,
        referenceSQL:
          "SELECT course_id, student_id, score FROM (SELECT course_id, student_id, score, ROW_NUMBER() OVER (PARTITION BY course_id ORDER BY score DESC) AS rn FROM enrollments WHERE score IS NOT NULL) ranked WHERE rn = 1",
        hint: "Use ROW_NUMBER() PARTITION BY course_id and filter rn = 1.",
      },
      {
        title: "Names of all people",
        prompt: "Return every student name and every instructor name as person, using UNION.",
        category: "9. Set Operations & CTEs",
        difficulty: "Advanced",
        points: 15,
        referenceSQL:
          "SELECT name AS person FROM students UNION SELECT instructor AS person FROM courses",
        hint: "UNION removes duplicates from the two SELECTs.",
      },
    ],
  },
  {
    code: "SQL-FIN-2026",
    title: "Comprehensive Final Exam: Full SQL Mastery",
    course: "CS-302 • Honors Track",
    durationMinutes: 75,
    passPercentage: 75,
    status: ExamStatus.PUBLISHED,
    questions: [
      {
        title: "All departments",
        prompt: "Return id, name and building for every department.",
        category: "1. Basic SELECT & Filtering",
        difficulty: "Beginner",
        points: 5,
        referenceSQL: "SELECT id, name, building FROM departments",
        hint: "Select the three columns from departments.",
      },
      {
        title: "Students from 2023",
        prompt: "Return the name and enrollment_year of students who enrolled in 2023.",
        category: "1. Basic SELECT & Filtering",
        difficulty: "Beginner",
        points: 5,
        referenceSQL: "SELECT name, enrollment_year FROM students WHERE enrollment_year = 2023",
        hint: "Filter enrollment_year = 2023.",
      },
      {
        title: "Null budget departments",
        prompt: "Return the names of departments whose budget is NULL.",
        category: "2. Pattern Matching, NULLs & Sorting",
        difficulty: "Beginner",
        points: 5,
        referenceSQL: "SELECT name FROM departments WHERE budget IS NULL",
        hint: "Use IS NULL.",
      },
      {
        title: "Email domains",
        prompt: "Return each student's email and the text after @ as domain.",
        category: "3. Scalar Functions & CASE",
        difficulty: "Intermediate",
        points: 10,
        referenceSQL:
          "SELECT email, SUBSTR(email, INSTR(email, '@') + 1) AS domain FROM students",
        hint: "Use INSTR to locate @ and SUBSTR to take the rest.",
      },
      {
        title: "Grade distribution",
        prompt: "Return each non-null grade and the number of enrollments (grade_count) with that grade, ordered by grade.",
        category: "5. GROUP BY & HAVING",
        difficulty: "Intermediate",
        points: 10,
        referenceSQL:
          "SELECT grade, COUNT(*) AS grade_count FROM enrollments WHERE grade IS NOT NULL GROUP BY grade ORDER BY grade",
        hint: "Group by grade and order by grade.",
        orderMatters: true,
      },
      {
        title: "Computer Science students",
        prompt: "Return the names of students in the Computer Science department.",
        category: "6. INNER JOINs & Multi-Table",
        difficulty: "Intermediate",
        points: 10,
        referenceSQL:
          "SELECT s.name FROM students s JOIN departments d ON s.department_id = d.id WHERE d.name = 'Computer Science'",
        hint: "Join students and departments, then filter by department name.",
      },
      {
        title: "Courses without enrollments",
        prompt: "Return the titles of courses that have no enrollments.",
        category: "7. LEFT JOINs, Self & Anti-Joins",
        difficulty: "Intermediate",
        points: 10,
        referenceSQL:
          "SELECT c.title FROM courses c LEFT JOIN enrollments e ON c.id = e.course_id WHERE e.id IS NULL",
        hint: "LEFT JOIN and filter on e.id IS NULL.",
      },
      {
        title: "Students with no enrollments (NOT IN)",
        prompt: "Return the names of students whose id is not present in enrollments, using NOT IN.",
        category: "8. Subqueries (IN, EXISTS, Scalar)",
        difficulty: "Advanced",
        points: 15,
        referenceSQL:
          "SELECT name FROM students WHERE id NOT IN (SELECT student_id FROM enrollments)",
        hint: "Use a NOT IN subquery over enrollments.student_id.",
      },
      {
        title: "Enrollment counts CTE",
        prompt: "Using a CTE named counts, return student name and enrollment count (cnt) for students with at least one enrollment.",
        category: "9. Set Operations & CTEs",
        difficulty: "Advanced",
        points: 15,
        referenceSQL:
          "WITH counts AS (SELECT student_id, COUNT(*) AS cnt FROM enrollments GROUP BY student_id) SELECT s.name, c.cnt FROM students s JOIN counts c ON s.id = c.student_id",
        hint: "Define WITH counts AS (...) and join it to students.",
      },
      {
        title: "GPA rank",
        prompt: "Return name, gpa and RANK() over GPA descending as gpa_rank for students with a GPA.",
        category: "10. Window Functions & Analytics",
        difficulty: "Advanced",
        points: 15,
        referenceSQL:
          "SELECT name, gpa, RANK() OVER (ORDER BY gpa DESC) AS gpa_rank FROM students WHERE gpa IS NOT NULL",
        hint: "Use RANK() OVER (ORDER BY gpa DESC).",
      },
      {
        title: "Department average GPA window",
        prompt: "Return name, department_id, gpa and the department's average GPA (dept_avg_gpa) using a window function.",
        category: "10. Window Functions & Analytics",
        difficulty: "Advanced",
        points: 15,
        referenceSQL:
          "SELECT name, department_id, gpa, AVG(gpa) OVER (PARTITION BY department_id) AS dept_avg_gpa FROM students WHERE gpa IS NOT NULL",
        hint: "Use AVG(gpa) OVER (PARTITION BY department_id).",
      },
      {
        title: "Running average score",
        prompt: "Return id, score and the running average of score ordered by id as running_avg.",
        category: "10. Window Functions & Analytics",
        difficulty: "Advanced",
        points: 15,
        referenceSQL:
          "SELECT id, score, AVG(score) OVER (ORDER BY id ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS running_avg FROM enrollments WHERE score IS NOT NULL",
        hint: "Use AVG(score) OVER (ORDER BY id ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW).",
      },
    ],
  },
];

async function main() {
  for (const examData of exams) {
    const exam = await prisma.exam.upsert({
      where: { code: examData.code },
      update: {
        title: examData.title,
        course: examData.course,
        durationMinutes: examData.durationMinutes,
        passPercentage: examData.passPercentage,
        status: examData.status,
      },
      create: {
        code: examData.code,
        title: examData.title,
        course: examData.course,
        durationMinutes: examData.durationMinutes,
        passPercentage: examData.passPercentage,
        status: examData.status,
      },
    });

    await prisma.question.deleteMany({ where: { examId: exam.id } });
    await prisma.question.createMany({
      data: examData.questions.map((question, index) => ({
        examId: exam.id,
        title: question.title,
        prompt: question.prompt,
        category: question.category,
        difficulty: question.difficulty,
        points: question.points,
        referenceSQL: question.referenceSQL,
        hint: question.hint,
        orderMatters: question.orderMatters ?? false,
        checklist: (question.checklist ?? []).map((item) => ({ ...item, negate: item.negate ?? false })),
      })),
    });

    console.log(`Seeded ${examData.code} with ${examData.questions.length} questions`);
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
