export function getCurrentLocation(purpose = 'attendance') {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('This device cannot provide its location. Use a phone with location services enabled.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      position => resolve({ latitude: position.coords.latitude, longitude: position.coords.longitude, accuracy: position.coords.accuracy }),
      error => reject(new Error(error.code === 1
        ? `Allow location access on this ${purpose} device to continue.`
        : 'Could not verify this device location. Turn on precise location and try again.')),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
    );
  });
}
