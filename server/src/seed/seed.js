// Usage: npm run seed
// Removes ONLY demonstration rows (isDemo: true) and inserts fresh demo data.
// Genuine locations and genuine community reports are never touched.
import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import Location from '../models/Location.js';
import Report from '../models/Report.js';
import { demoLocations, demoScenarios } from './demoData.js';

if (!process.env.MONGODB_URI) {
  console.error('MONGODB_URI is missing. Add it to server/.env first.');
  process.exit(1);
}

await connectDB(process.env.MONGODB_URI);

await Report.deleteMany({ isDemo: true });
await Location.deleteMany({ isDemo: true });

const idByKey = {};
for (const d of demoLocations) {
  const { key, ...rest } = d;
  const loc = await Location.create({ ...rest, isDemo: true });
  idByKey[key] = loc._id;
}

let reportCount = 0;
for (const [key, rows] of Object.entries(demoScenarios)) {
  for (const [queueLevel, wait, minutesAgo, label] of rows) {
    await Report.create({
      location: idByKey[key],
      queueLevel,
      estimatedWaitMinutes: wait,
      isAnonymous: true,
      isDemo: true,
      contributorKey: `demo:${key}:${label}`,
      createdAt: new Date(Date.now() - minutesAgo * 60000)
    });
    reportCount++;
  }
}

console.log(`Seeded ${demoLocations.length} DEMO locations and ${reportCount} DEMO reports.`);
await mongoose.disconnect();
