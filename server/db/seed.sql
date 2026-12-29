USE student_management;

INSERT INTO students (name, email, age, course) VALUES
  ('Aarav Sharma', 'aarav.sharma@university.edu', 22, 'Computer Science'),
  ('Diya Patel', 'diya.patel@university.edu', 21, 'Information Technology'),
  ('Rohan Mehta', 'rohan.mehta@university.edu', 23, 'Electronics'),
  ('Ananya Iyer', 'ananya.iyer@university.edu', 22, 'Computer Science'),
  ('Kabir Khan', 'kabir.khan@university.edu', 24, 'Mechanical Engineering'),
  ('Meera Nair', 'meera.nair@university.edu', 20, 'Business Administration'),
  ('Arjun Reddy', 'arjun.reddy@university.edu', 21, 'Computer Science'),
  ('Sana Sheikh', 'sana.sheikh@university.edu', 20, 'Information Technology'),
  ('Vikram Rao', 'vikram.rao@university.edu', 19, 'Electronics'),
  ('Ishita Gupta', 'ishita.gupta@university.edu', 19, 'Business Administration'),
  ('Dev Malhotra', 'dev.malhotra@university.edu', 18, 'Mechanical Engineering'),
  ('Priya Menon', 'priya.menon@university.edu', 24, 'Data Engineering')
ON DUPLICATE KEY UPDATE name = VALUES(name), age = VALUES(age), course = VALUES(course);
