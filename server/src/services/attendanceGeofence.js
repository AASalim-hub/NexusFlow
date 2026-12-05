export function validateStationLocation(location) {
  const radius = Number(process.env.ATTENDANCE_GEOFENCE_RADIUS_METERS || 150);
  const maxAccuracy = Number(process.env.ATTENDANCE_MAX_LOCATION_ACCURACY_METERS || 100);
  if (!Number.isFinite(radius) || radius < 25 || radius > 1000 || !Number.isFinite(maxAccuracy) || maxAccuracy < 10 || maxAccuracy > 500) return { ok: false, status: 503, message: 'Attendance location settings are invalid. Ask the administrator to check the server configuration.' };
  if (location.accuracy > maxAccuracy) return { ok: false, status: 400, message: 'The register device location is not accurate enough. Turn on precise location and try again.' };
  return { ok: true };
}

export function verifyAttendanceLocation(location, stationLocation) {
  const radius = Number(process.env.ATTENDANCE_GEOFENCE_RADIUS_METERS || 150);
  const maxAccuracy = Number(process.env.ATTENDANCE_MAX_LOCATION_ACCURACY_METERS || 100);
  if (!stationLocation || !Number.isFinite(stationLocation.latitude) || !Number.isFinite(stationLocation.longitude)) return { ok: false, status: 503, message: 'The register device has no verified location. Ask the administrator to allow location access on the register device.' };
  if (!Number.isFinite(radius) || radius < 25 || radius > 1000 || !Number.isFinite(maxAccuracy) || maxAccuracy < 10 || maxAccuracy > 500) return { ok: false, status: 503, message: 'Attendance location settings are invalid. Ask the administrator to check the server configuration.' };
  if (location.accuracy > maxAccuracy || stationLocation.accuracy > maxAccuracy) return { ok: false, status: 400, message: 'Your phone or the register could not determine its location accurately enough. Turn on precise location and try again.' };
  const radians = degrees => degrees * Math.PI / 180;
  const earthRadius = 6_371_000;
  const dLat = radians(location.latitude - stationLocation.latitude);
  const dLon = radians(location.longitude - stationLocation.longitude);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(radians(stationLocation.latitude)) * Math.cos(radians(location.latitude)) * Math.sin(dLon / 2) ** 2;
  const distance = 2 * earthRadius * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  if (distance > radius) return { ok: false, status: 403, message: 'You appear to be outside the attendance area. Come to the workplace and scan the current register code.' };
  return { ok: true };
}
