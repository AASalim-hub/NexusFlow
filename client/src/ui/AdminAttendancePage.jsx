import React, { useEffect, useState } from 'react';

const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Lagos' }).format(new Date());
const clock = value => value ? new Date(value).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—';

export function AdminAttendancePage({ api }) {
  const [group, setGroup] = useState('staff');
  const [view, setView] = useState('daily');
  const [date, setDate] = useState(today);
  const [userId, setUserId] = useState('');
  const [result, setResult] = useState({ people: [], records: [], total: 0, page: 1, pages: 0 });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true); setError('');
      const query = new URLSearchParams({ group, view, date, page: String(result.page || 1) });
      if (view === 'individual' && userId) query.set('userId', userId);
      try {
        const response = await api(`/admin/attendance?${query}`);
        if (active) setResult(response);
      } catch (e) { if (active) setError(e.message || 'Attendance records could not be loaded.'); }
      finally { if (active) setLoading(false); }
    };
    load();
    return () => { active = false; };
  }, [api, group, view, date, userId, result.page]);

  function changeGroup(next) { setGroup(next); setUserId(''); setResult(current => ({ ...current, page: 1 })); }
  function changeView(next) { setView(next); setUserId(''); setResult(current => ({ ...current, page: 1 })); }
  function changeDate(next) { setDate(next); setResult(current => ({ ...current, page: 1 })); }
  function pageTo(next) { setResult(current => ({ ...current, page: next })); }
  const period = view === 'daily' ? date : view === 'weekly' && result.startDate ? `${result.startDate} – ${result.endDate}` : 'All recorded dates';

  return <section className="card full-card admin-attendance-page">
    <div className="admin-attendance-heading"><div><h2>Attendance records</h2><p>Stored attendance, filtered by team and reporting period.</p></div><span className="badge neutral">{result.total} records</span></div>
    <div className="attendance-report-controls">
      <div className="attendance-group-tabs" role="tablist" aria-label="Attendance group">
        <button className={group === 'staff' ? 'active' : ''} onClick={() => changeGroup('staff')}>Staff</button>
        <button className={group === 'intern' ? 'active' : ''} onClick={() => changeGroup('intern')}>Interns</button>
      </div>
      <label>View<select value={view} onChange={e => changeView(e.target.value)}><option value="daily">Daily</option><option value="weekly">Weekly</option><option value="individual">Individual</option></select></label>
      {view !== 'individual' && <label>{view === 'weekly' ? 'Week containing' : 'Date'}<input type="date" value={date} onChange={e => changeDate(e.target.value)} /></label>}
      {view === 'individual' && <label>Team member<select value={userId} onChange={e => { setUserId(e.target.value); setResult(current => ({ ...current, page: 1 })); }}><option value="">Choose a {group === 'intern' ? 'intern' : 'staff member'}</option>{result.people.map(person => <option key={person._id} value={person._id}>{person.name} · {person.employeeId}{person.active ? '' : ' · deactivated'}</option>)}</select></label>}
    </div>
    <p className="attendance-report-period">Showing <b>{group === 'intern' ? 'intern' : 'staff'}</b> attendance · {period}</p>
    {error && <div className="inline-error" role="alert">{error}</div>}
    {loading && <div className="empty-inline" role="status">Loading attendance records…</div>}
    {!loading && !error && view === 'individual' && !userId && <div className="empty-inline">Choose a team member to see their attendance history.</div>}
    {!loading && !error && (!result.records?.length) && (view !== 'individual' || userId) && <div className="empty-inline">No {group} attendance records for this selection.</div>}
    {!loading && result.records?.length > 0 && <>
      <div className="table-wrap"><table><thead><tr><th>DATE</th><th>TEAM MEMBER</th><th>NEXUSWORK ID</th><th>CHECK-IN</th><th>CHECK-OUT</th><th>ARRIVAL</th><th>DAY STATUS</th></tr></thead><tbody>
        {result.records.map(record => <tr key={record.id}><td>{record.workDate}</td><td><b>{record.name}</b></td><td><code>{record.employeeId}</code></td><td>{clock(record.checkInAt)}</td><td>{clock(record.checkOutAt)}</td><td><span className={'attendance-arrival ' + (record.arrivalStatus === 'late' ? 'late' : record.arrivalStatus === 'on_time' ? 'on-time' : 'unknown')}>{record.arrivalStatus === 'late' ? 'Late arrival' : record.arrivalStatus === 'on_time' ? 'On time' : '—'}</span></td><td><span className={'attendance-day-status ' + (record.status === 'complete' ? 'complete' : record.status === 'late' ? 'late' : record.checkInAt ? 'checked-in' : 'incomplete')}>{record.status === 'complete' ? 'Complete' : record.status === 'late' ? 'Late · checked in' : record.checkInAt ? 'Checked in' : 'Incomplete'}</span></td></tr>)}
      </tbody></table></div>
      <div className="attendance-report-pagination"><span>Page {result.page} of {Math.max(result.pages, 1)} · {result.total} total</span><div><button className="button secondary" disabled={loading || result.page <= 1} onClick={() => pageTo(result.page - 1)}>Previous</button><button className="button secondary" disabled={loading || result.page >= result.pages} onClick={() => pageTo(result.page + 1)}>Next</button></div></div>
    </>}
  </section>;
}
