
import 'dotenv/config';
import { createApp } from './app.js';
import { connectDB } from './config/db.js';

const PORT = process.env.PORT || 5000;

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 16) {
  console.error('JWT_SECRET is missing or too short (16+ characters). See server/.env.example.');
  process.exit(1);
}

if (!process.env.MONGODB_URI) {
  console.error('MONGODB_URI is missing. See server/.env.example.');
  process.exit(1);
}

await connectDB(process.env.MONGODB_URI);

createApp().listen(PORT, '0.0.0.0', () => {
  console.log(`QueFore API listening on port ${PORT}`);
});
