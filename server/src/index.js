import 'dotenv/config';
import mongoose from 'mongoose';
import { createApp } from './app.js';

for (const key of ['MONGODB_URI','SESSION_SECRET']) if (!process.env[key]) { console.error(`${key} must be set before NexusWork can start.`); process.exit(1); }
if (process.env.SESSION_SECRET.length < 32) { console.error('SESSION_SECRET must be at least 32 characters.'); process.exit(1); }
if (process.env.NODE_ENV === 'production') {
  const origins = (process.env.CLIENT_ORIGIN || '').split(',').map(value => value.trim()).filter(Boolean);
  const isHttpsOrigin = value => {
    try { const url = new URL(value); return url.protocol === 'https:' && url.origin === value; }
    catch { return false; }
  };
  if (!origins.length || !origins.every(isHttpsOrigin)) {
    console.error('Set CLIENT_ORIGIN to one or more exact HTTPS origins in production (for example, https://workspace.example.com).');
    process.exit(1);
  }
  if (!process.env.PUBLIC_APP_URL || !isHttpsOrigin(process.env.PUBLIC_APP_URL) || !origins.includes(process.env.PUBLIC_APP_URL)) {
    console.error('Set PUBLIC_APP_URL to an HTTPS origin listed in CLIENT_ORIGIN before starting in production.');
    process.exit(1);
  }
}
console.log('Connecting to MongoDB…');
try {
  await mongoose.connect(process.env.MONGODB_URI, { autoIndex: process.env.NODE_ENV !== 'production', serverSelectionTimeoutMS: 10000 });
} catch (error) {
  console.error('NexusWork API did not start because it could not connect to MongoDB. Check the database URI, Atlas network access, and database credentials.');
  console.error(`${error.name}: ${error.message}`);
  process.exit(1);
}
const app=createApp();
const server=app.listen(Number(process.env.PORT||4000),()=>console.log(`NexusWork is listening on port ${process.env.PORT||4000}`));
const stop=async()=>{server.close();await mongoose.disconnect();process.exit(0)};
process.on('SIGINT',stop);process.on('SIGTERM',stop);
