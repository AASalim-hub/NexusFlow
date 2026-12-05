import { User, UserCounter } from '../models/index.js';

const prefixes = { intern: 'INTERN', staff: 'STAFF', register: 'REGISTER' };
export async function nextEmployeeId(group) {
  const prefix = prefixes[group];
  if (!prefix) throw new Error('Unknown employee ID group.');
  for (let attempt = 0; attempt < 100; attempt += 1) {
    const counter = await UserCounter.findOneAndUpdate(
      { _id: group },
      { $inc: { sequence: 1 } },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
    const employeeId = `NWS/${prefix}/${String(counter.sequence).padStart(4, '0')}`;
    if (!await User.exists({ employeeId })) return employeeId;
  }
  throw new Error('Could not allocate an unused NexusWork ID.');
}

export async function nextAdminId(excludeUserId = null) {
  const filter = { roles: 'admin', ...(excludeUserId ? { _id: { $ne: excludeUserId } } : {}) };
  const admins = await User.find(filter).select('employeeId').lean();
  if (admins.length >= 10) throw new Error('The workspace has reached its limit of 10 administrator accounts.');
  const used = new Set(admins.map(user => user.employeeId).filter(Boolean));
  for (let number = 1; number <= 10; number += 1) {
    const employeeId = `NWS/ADMIN/${String(number).padStart(2, '0')}`;
    if (!used.has(employeeId) && !await User.exists({ employeeId })) return employeeId;
  }
  throw new Error('No administrator ID is available; the limit is 10 accounts.');
}
