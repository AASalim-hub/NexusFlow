const timezone = process.env.WORKSPACE_TIMEZONE || 'Africa/Lagos';
const readTime = (key, fallback) => {
  const value = process.env[key] || fallback;
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) throw new Error(`${key} must use 24-hour HH:mm format.`);
  return value;
};

export const attendanceSchedule = Object.freeze({
  timezone,
  checkInStart: readTime('ATTENDANCE_CHECK_IN_START', '07:00'),
  checkInEnd: readTime('ATTENDANCE_CHECK_IN_END', '11:00'),
  checkOutStart: readTime('ATTENDANCE_CHECK_OUT_START', '16:00'),
  checkOutEnd: readTime('ATTENDANCE_CHECK_OUT_END', '21:00'),
  refreshSeconds: Math.min(60, Math.max(15, Number.parseInt(process.env.ATTENDANCE_QR_REFRESH_SECONDS || '30', 10) || 30)),
});

for (const [start, end, name] of [
  [attendanceSchedule.checkInStart, attendanceSchedule.checkInEnd, 'morning check-in'],
  [attendanceSchedule.checkOutStart, attendanceSchedule.checkOutEnd, 'closing check-out'],
]) {
  if (start >= end) throw new Error(`The ${name} window must end later than it starts on the same day.`);
}

// Windows are evaluated using the configured workspace timezone, never the kiosk's clock.
export function getAttendanceWindow(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: attendanceSchedule.timezone,
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(now);
  const p = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  const current = `${p.hour}:${p.minute}`;
  const windows = [
    { direction: 'check_in', start: attendanceSchedule.checkInStart, end: attendanceSchedule.checkInEnd },
    { direction: 'check_out', start: attendanceSchedule.checkOutStart, end: attendanceSchedule.checkOutEnd },
  ];
  const active = windows.find(w => current >= w.start && current < w.end);
  if (active) {
    const [endHour, endMinute] = active.end.split(':').map(Number);
    const [nowHour, nowMinute] = [Number(p.hour), Number(p.minute)];
    const msToClose = Math.max(0, ((endHour * 60 + endMinute) - (nowHour * 60 + nowMinute)) * 60_000 - (now.getSeconds() * 1000 + now.getMilliseconds()));
    return { ...active, msToClose };
  }
  const next = windows.find(w => current < w.start) || windows[0];
  const label = current < next.start ? 'later today' : 'tomorrow';
  return { direction: 'closed', nextDirection: next.direction, nextStart: next.start, nextLabel: label, msToClose: 0 };
}