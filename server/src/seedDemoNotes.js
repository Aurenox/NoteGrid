import 'dotenv/config';
import mongoose from 'mongoose';
import Note from './models/Note.js';
import { connectDatabase, databaseErrorMessage } from './database.js';

const notes = [
  {
    title: 'Weekly Goals',
    category: 'Personal',
    tags: ['goals', 'planning'],
    content: 'Complete pending assignments, stay consistent with learning, and improve time management throughout the week.'
  },
  {
    title: 'Web Development Roadmap',
    category: 'Study',
    tags: ['coding', 'MERN'],
    content: 'Practice React components, build REST APIs using Express, and explore MongoDB database operations.'
  },
  {
    title: 'Project Launch Checklist',
    category: 'Work',
    tags: ['project', 'deployment'],
    content: '- Complete application testing.\n- Push source code to GitHub.\n- Deploy on Vercel.\n- Verify database connectivity.\n- Share the live project link.'
  }
];

try {
  await connectDatabase();
  for (const note of notes) {
    const existing = await Note.exists({ title: note.title, category: note.category });
    if (existing) {
      console.log('Already exists:', note.title);
    } else {
      await Note.create(note);
      console.log('Created:', note.title);
    }
  }
} catch (error) {
  console.error(databaseErrorMessage(error));
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
