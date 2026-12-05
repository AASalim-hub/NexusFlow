import 'dotenv/config';
import mongoose from 'mongoose';
import { User, UserCounter } from '../models/index.js';
import { nextAdminId, nextEmployeeId } from '../services/employeeId.js';

if (!process.env.MONGODB_URI) { console.error('Set MONGODB_URI in .env first.'); process.exit(1); }
try {
  await mongoose.connect(process.env.MONGODB_URI);
  const users = await User.find({}).sort({ createdAt: 1, _id: 1 }).select('roles employeeId registerStationAccount authorized').lean();
  const admins = users.filter(user => user.roles.includes('admin'));
  const registerUsers = users.filter(user => user.registerStationAccount || user.roles.includes('register'));
  if (admins.length > 10) throw new Error('More than 10 administrator accounts exist. Keep no more than 10 before migrating.');
  if (registerUsers.length > 1) throw new Error('More than one register display account exists. Remove extra Register roles before migrating.');
  await User.init();

  const groupPattern = /^NWS\/(INTERN|STAFF|REGISTER)\/(\d+)$/i;
  const adminPattern = /^NWS\/ADMIN\/(0[1-9]|10)$/i;
  const maxima = { intern: 0, staff: 0, register: 0 };
  const groupForPrefix = { INTERN: 'intern', STAFF: 'staff', REGISTER: 'register' };
  for (const user of users) {
    const match = groupPattern.exec(user.employeeId || '');
    if (match) {
      const group = groupForPrefix[match[1].toUpperCase()];
      maxima[group] = Math.max(maxima[group], Number(match[2]));
    }
  }
  for (const [group, sequence] of Object.entries(maxima)) {
    await UserCounter.updateOne({ _id: group }, { $max: { sequence } }, { upsert: true });
  }

  let changed = 0;
  for (const user of users) {
    const isRegister = user.roles.includes('register');
    const group = isRegister || user.registerStationAccount ? 'register' : user.roles.includes('intern') ? 'intern' : 'staff';
    const expectedId = null;
    const match = groupPattern.exec(user.employeeId || '');
    const validForGroup = match && groupForPrefix[match[1].toUpperCase()] === group;
    const validAdminId = adminPattern.test(user.employeeId || '');
    const employeeId = user.roles.includes('admin')
      ? (validAdminId ? user.employeeId.toUpperCase() : await nextAdminId(user._id))
      : (validForGroup ? user.employeeId : await nextEmployeeId(group));
    const update = {};
    if (user.employeeId !== employeeId) update.employeeId = employeeId;
    if (user.registerStationAccount !== isRegister) update.registerStationAccount = isRegister;
    if (typeof user.authorized !== 'boolean') update.authorized = user.roles.some(role => role !== 'intern');
    if (Object.keys(update).length) {
      await User.updateOne({ _id: user._id }, { $set: update });
      changed += 1;
    }
  }
  console.log(`Assigned or updated IDs for ${changed} existing account(s).`);
  const adminIds = await User.find({ roles: 'admin' }).sort({ employeeId: 1 }).select('employeeId').lean();
  console.log(`Administrator sign-in IDs: ${adminIds.map(user => user.employeeId).join(', ') || 'none found'}`);
} catch (error) {
  console.error(error.code === 11000 ? 'Duplicate NexusWork ID detected; resolve it and run the migration again.' : error.message);
  process.exitCode = 1;
} finally {
  if (mongoose.connection.readyState) await mongoose.disconnect();
}
