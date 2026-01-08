import { connectDB } from '../src/db';
import Student from '../src/models/Student';
import Teacher from '../src/models/Teacher';
import Poll from '../src/models/Poll';

async function seed() {
  await connectDB();
  await Student.deleteMany({});
  await Teacher.deleteMany({});
  await Poll.deleteMany({});

  await Student.create({ studentId: 's1', name: 'Alice', socketId: 'demo1' });
  await Student.create({ studentId: 's2', name: 'Bob', socketId: 'demo2' });
  await Teacher.create({ teacherId: 't1', socketId: 'teacherdemo' });

  console.log('Seeding complete');
  process.exit(0);
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
