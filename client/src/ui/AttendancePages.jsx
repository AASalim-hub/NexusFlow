import React, { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { getCurrentLocation } from '../utils/location.js';
import { QrScanner } from './QrScanner.jsx';

const time = value => value ? new Date(value).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—';
const roleLabel = value => String(value || 'Member').replaceAll('_', ' ');
export function AttendancePage({ data, user, onScan }) {
  const [scannerOpen, setScannerOpen] = useState(false);
  const today = new Date().toISOString().slice(0, 10);
  const rows = (data.attendance || []).filter(row => row.workDate === today);
  const admin = user.roles?.includes('admin');
  return <div className="card full-card">
    <div className="attendance-title-row"><div><h2>Today’s attendance</h2><p>Attendance is recorded only when a team member scans the register screen.</p></div><button className="button primary" onClick={() => setScannerOpen(true)}>▣ Scan attendance QR</button></div>
    {admin && <p className="empty-inline">Open <b>Register station</b> on the device placed at the entrance. It changes from morning check-in to closing check-out automatically.</p>}
    <div className="table-wrap"><table><thead><tr><th>TEAM MEMBER</th><th>CHECK-IN</th><th>CHECK-OUT</th><th>DAY STATUS</th></tr></thead><tbody>
      {rows.map((row, i) => <tr key={row.id || row._id || i}><td><div className="person-cell"><span className="avatar small lilac">{String(row.name || '?').split(' ').map(x => x[0]).slice(0, 2).join('').toUpperCase()}</span><span><b>{row.name}</b><small>{roleLabel(row.role)}</small></span></div></td><td className="muted-cell">{time(row.checkInAt)}</td><td className="muted-cell">{time(row.checkOutAt)}</td><td>{row.checkOutAt ? `Complete · ${row.arrivalStatus === 'late' ? 'Late arrival' : 'On time'}` : row.checkInAt ? row.arrivalStatus === 'late' ? 'Late · checked in' : 'Checked in' : 'Pending'}</td></tr>)}
    </tbody></table>{rows.length === 0 && <div className="empty-inline">No attendance has been recorded today.</div>}</div>
    <div className="card-foot"><span>Server time is used for every attendance event.</span></div>
    {scannerOpen && <QrScanner onScan={payload => { setScannerOpen(false); onScan(payload); }} onClose={() => setScannerOpen(false)} />}
  </div>;
}

export function RegisterStationPage({ api, kiosk = false }) {
  const [state, setState] = useState({ direction: 'loading' });
  const [error, setError] = useState('');
  useEffect(() => {
    let alive = true, timer, stationLocation = null;
    const rotate = async () => {
      try {
        let next;
        if (stationLocation) {
          next = await api('/attendance/station/rotate', { method: 'POST', body: JSON.stringify({ location: stationLocation }) });
        } else {
          try {
            next = await api('/attendance/station/rotate', { method: 'POST', body: '{}' });
          } catch (e) {
            if (!e.message.startsWith('Allow location access')) throw e;
            stationLocation = await getCurrentLocation('register');
            next = await api('/attendance/station/rotate', { method: 'POST', body: JSON.stringify({ location: stationLocation }) });
          }
        }
        if (alive) { setState(next); setError(''); timer = setTimeout(rotate, Math.max(5, next.refreshSeconds || 30) * 1000); }
      } catch (e) {
        if (alive) { setError(e.message); timer = setTimeout(rotate, 10000); }
      }
    };
    rotate();
    return () => { alive = false; clearTimeout(timer); };
  }, [api]);
  const qrUrl = state.token ? `${window.location.origin}/?attendance=${encodeURIComponent(state.token)}&direction=${state.direction}` : '';
  if (kiosk) return <main className="register-kiosk" aria-label="Nexus Work Space attendance register"><div className="register-kiosk-mobile-brand"><span className="register-kiosk-mark" aria-hidden="true">n</span><span><strong>NexusWork</strong><small>Nexus Work Space</small></span></div><p className="register-kiosk-purpose">{state.direction === 'check_in' ? 'Morning check-in QR' : state.direction === 'check_out' ? 'Closing check-out QR' : state.direction === 'closed' ? 'Attendance register · currently closed' : 'Attendance register · connecting'}</p>{qrUrl && <QRCodeSVG value={qrUrl} size={640} level="H" includeMargin />}</main>;
  return <div className="card full-card" style={{ maxWidth: 760, margin: '0 auto', textAlign: 'center', padding: 32 }}> 
    <p className="eyebrow">NEXUSWORK · SHARED REGISTER</p>
    <h2 style={{ fontSize: 30, margin: '8px 0' }}>{state.direction === 'check_in' ? 'Morning check-in' : state.direction === 'check_out' ? 'Closing check-out' : state.direction === 'loading' ? 'Connecting to register…' : 'Register is closed'}</h2>
    <p>{state.direction === 'closed' ? `Next ${state.nextDirection === 'check_in' ? 'check-in' : 'check-out'} window: ${state.nextStart || 'see workspace schedule'} · ${state.timezone || ''}` : 'Scan this code with your phone while signed in to NexusWork.'}</p>
    {qrUrl && <div style={{ margin: '24px auto', padding: 18, background: 'white', width: 'fit-content', borderRadius: 16 }}><QRCodeSVG value={qrUrl} size={260} level="H" includeMargin /></div>}
    {state.direction === 'closed' && <div className="empty-inline">This screen will switch to the next attendance code automatically.</div>}
    {error && <div className="inline-error" role="alert">{error}</div>}
    <small>Register device location is checked for every rotating QR · scans must be within {state.radiusMeters || 150} metres</small>
  </div>;
}

export function ScanResultPage({ result, onReturn }) {
  return <div className="card full-card" style={{ maxWidth: 600, margin: '48px auto', textAlign: 'center', padding: 36 }}>
    <span className="note-illustration" aria-hidden="true">{result?.pending ? '…' : result?.ok ? '✓' : '!'}</span><h2>{result?.pending ? 'Verifying attendance…' : result?.ok ? 'Attendance recorded' : 'Scan could not be recorded'}</h2>
    <p role={result?.pending ? 'status' : 'alert'}>{result?.message || 'Please ask your administrator to show the current register code.'}</p>
    {result?.pending && <p className="muted-cell">If your phone asks, allow location access to verify you are at the register.</p>}
    <button className="button secondary" onClick={onReturn}>Return to workspace</button>
  </div>;
}
