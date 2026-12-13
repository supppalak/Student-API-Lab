import 'dotenv/config';
import { connectDatabase } from '../server/config/database.js';
import { Student } from '../server/models/Student.js';

const students = [
  ['Aarav Rao', '24IS001', 'aarav.rao@example.com', 'Data Structures', 91],
  ['Diya Sharma', '24IS002', 'diya.sharma@example.com', 'Web Technologies', 87],
  ['Ishaan Patel', '24IS003', 'ishaan.patel@example.com', 'Databases', 94],
  ['Meera Nair', '24IS004', 'meera.nair@example.com', 'Software Engineering', 89],
  ['Kabir Sen', '24IS005', 'kabir.sen@example.com', 'Computer Networks', 82],
  ['Ananya Iyer', '24IS006', 'ananya.iyer@example.com', 'Operating Systems', 96],
  ['Rohan Das', '24IS007', 'rohan.das@example.com', 'Discrete Mathematics', 78],
  ['Sara Khan', '24IS008', 'sara.khan@example.com', 'Cloud Computing', 92],
  ['Vivaan Joshi', '24IS009', 'vivaan.joshi@example.com', 'Cyber Security', 85],
  ['Tara Menon', '24IS010', 'tara.menon@example.com', 'Algorithms', 90],
  ['Aditya Bose', '24IS011', 'aditya.bose@example.com', 'Machine Learning', 88],
  ['Nisha Verma', '24IS012', 'nisha.verma@example.com', 'System Design', 93],
].map(([name, rollNumber, email, subject, score], index) => ({
  name,
  rollNumber,
  email,
  marks: [{ subject, score }],
  enrolledAt: new Date(2024, 7, index + 1),
}));

try {
  await connectDatabase();
  await Student.bulkWrite(
    students.map((student) => ({
      updateOne: { filter: { rollNumber: student.rollNumber }, update: { $setOnInsert: student }, upsert: true },
    })),
  );
  console.log(`Seeded ${students.length} sample students`);
} catch (error) {
  console.error(`Seed failed: ${error.message}`);
  process.exitCode = 1;
} finally {
  const mongoose = await import('mongoose');
  await mongoose.disconnect();
}
