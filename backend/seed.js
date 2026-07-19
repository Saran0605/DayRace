import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import User from './models/User.js';
import Day from './models/Day.js';

dotenv.config();

const getLocalDateString = () => {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const seedDatabase = async () => {
  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) {
    console.error('Error: MONGODB_URI is not defined in .env');
    process.exit(1);
  }

  try {
    await mongoose.connect(mongoUri);
    console.log('Connected to database for seeding...');

    // 1. Clean existing demo data
    const demoEmails = ['demo_rocket@dayrace.com', 'demo_focus@dayrace.com', 'demo_dan@dayrace.com'];
    
    // Find these demo users
    const existingDemoUsers = await User.find({ email: { $in: demoEmails } });
    const userIds = existingDemoUsers.map(u => u._id);

    // Delete existing days for demo users
    const today = getLocalDateString();
    await Day.deleteMany({ userId: { $in: userIds } });
    await User.deleteMany({ email: { $in: demoEmails } });
    console.log('Cleaned up previous demo users and days.');

    // 2. Hash default password
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash('demo123', salt);

    // 3. Create demo users
    const rocketUser = new User({
      name: 'RocketRacer',
      email: 'demo_rocket@dayrace.com',
      passwordHash,
      streak: 7
    });

    const focusUser = new User({
      name: 'FocusMaster',
      email: 'demo_focus@dayrace.com',
      passwordHash,
      streak: 15
    });

    const danUser = new User({
      name: 'DistractedDan',
      email: 'demo_dan@dayrace.com',
      passwordHash,
      streak: 0
    });

    await rocketUser.save();
    await focusUser.save();
    await danUser.save();
    console.log('Created demo users.');

    // 4. Seed today's Day document for each demo user
    const rocketDay = new Day({
      userId: rocketUser._id,
      date: today,
      dayStatus: 'in-progress',
      tasks: [
        {
          taskId: `task_rocket_1`,
          taskName: 'Morning Cardio Workout',
          startTime: '07:00',
          duration: 30,
          status: 'done',
          links: [{ title: 'Workout Music Playlist', url: 'https://youtube.com' }]
        },
        {
          taskId: `task_rocket_2`,
          taskName: 'Code React components',
          startTime: '09:00',
          duration: 120,
          status: 'done',
          links: [
            { title: 'React Documentation', url: 'https://react.dev' },
            { title: 'Tailwind CSS Docs', url: 'https://tailwindcss.com' }
          ]
        },
        {
          taskId: `task_rocket_3`,
          taskName: 'Review pull requests',
          startTime: '13:00',
          duration: 60,
          status: 'pending',
          links: [{ title: 'GitHub PR Dashboard', url: 'https://github.com' }]
        },
        {
          taskId: `task_rocket_4`,
          taskName: 'Write documentation',
          startTime: '15:00',
          duration: 45,
          status: 'pending',
          links: [{ title: 'MDN Web Docs', url: 'https://developer.mozilla.org' }]
        }
      ]
    });

    const focusDay = new Day({
      userId: focusUser._id,
      date: today,
      dayStatus: 'in-progress',
      tasks: [
        {
          taskId: `task_focus_1`,
          taskName: 'Plan weekly roadmap',
          startTime: '08:00',
          duration: 60,
          status: 'done',
          links: [{ title: 'Google Docs', url: 'https://docs.google.com' }]
        },
        {
          taskId: `task_focus_2`,
          taskName: 'Database migration testing',
          startTime: '10:00',
          duration: 90,
          status: 'done',
          links: [{ title: 'MongoDB Documentation', url: 'https://www.mongodb.com/docs' }]
        },
        {
          taskId: `task_focus_3`,
          taskName: 'Design landing hero page',
          startTime: '13:00',
          duration: 120,
          status: 'done',
          links: [{ title: 'Figma', url: 'https://figma.com' }]
        },
        {
          taskId: `task_focus_4`,
          taskName: 'Deploy backend to production',
          startTime: '16:00',
          duration: 30,
          status: 'done',
          links: [{ title: 'AWS Management Console', url: 'https://aws.amazon.com' }]
        },
        {
          taskId: `task_focus_5`,
          taskName: 'EOD Team Sync',
          startTime: '17:30',
          duration: 30,
          status: 'pending',
          links: [{ title: 'Google Meet', url: 'https://meet.google.com' }]
        }
      ]
    });

    const danDay = new Day({
      userId: danUser._id,
      date: today,
      dayStatus: 'in-progress',
      tasks: [
        {
          taskId: `task_dan_1`,
          taskName: 'Learn Rust basics',
          startTime: '09:00',
          duration: 60,
          status: 'failed',
          distractionStrikes: 2,
          links: [{ title: 'Rust Programming Book', url: 'https://doc.rust-lang.org/book/' }]
        },
        {
          taskId: `task_dan_2`,
          taskName: 'Prepare presentation slides',
          startTime: '11:00',
          duration: 45,
          status: 'done',
          links: [{ title: 'Google Slides', url: 'https://slides.google.com' }]
        },
        {
          taskId: `task_dan_3`,
          taskName: 'Water office plants',
          startTime: '14:00',
          duration: 15,
          status: 'pending',
          links: [{ title: 'Plant Care Guide', url: 'https://wikipedia.org' }]
        }
      ]
    });

    await rocketDay.save();
    await focusDay.save();
    await danDay.save();
    console.log('Seeded demo users task completion days successfully.');

    await mongoose.disconnect();
    console.log('Seeding complete.');
    process.exit(0);
  } catch (error) {
    console.error('Seeding failed:', error);
    process.exit(1);
  }
};

seedDatabase();
