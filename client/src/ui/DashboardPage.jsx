import React from 'react';

const workspaceDate = value => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Lagos', year: 'numeric', month: '2-digit', day: '2-digit' }).format(value);
const shortDate = value => value ? new Date(value).toLocaleDateString('en-GB', { timeZone: 'Africa/Lagos', day: 'numeric', month: 'short' }) : 'No due date';
const shortTime = value => value ? new Date(value).toLocaleTimeString('en-GB', { timeZone: 'Africa/Lagos', hour: '2-digit', minute: '2-digit' }) : '';
const human = value => String(value || '').replaceAll('_', ' ').replace(/\b\w/g, char => char.toUpperCase());
const initials = value => String(value || '?').split(' ').map(part => part[0]).slice(0, 2).join('').toUpperCase();

export function DashboardPage({ data, user, onNavigate }) {
  const roles = user.roles || [];
  const isAdmin = roles.includes('admin');
  const isManager = roles.some(role => ['admin', 'supervisor'].includes(role));
  const now = new Date();
  const date = workspaceDate(now);
  const todayAttendance = (data.attendance || []).filter(row => row.workDate === date);
  const present = todayAttendance.filter(row => row.checkInAt).length;
  const personalAttendance = todayAttendance[0];
  const openTasks = (data.tasks || []).filter(task => task.status !== 'done').sort((a, b) => new Date(a.dueDate || 8640000000000000) - new Date(b.dueDate || 8640000000000000));
  const reports = data.reports || [];
  const pendingReports = reports.filter(report => (report.status || report.reviewStatus) === 'pending');
  const attendanceValue = isAdmin ? present : personalAttendance?.checkOutAt ? 'Complete' : personalAttendance?.checkInAt ? 'Checked in' : 'Not checked in';
  const attendanceNote = isAdmin ? 'check-ins recorded today' : personalAttendance?.checkInAt ? `Checked in at ${shortTime(personalAttendance.checkInAt)}${personalAttendance.arrivalStatus === 'late' ? ' · Late arrival' : ''}` : 'Open attendance to scan the register QR';
  const reviewValue = isManager ? pendingReports.length : reports.length;
  const reviewLabel = isManager ? 'Reports to review' : 'Reports submitted';

  return <div className="overview-page">
    <section className="overview-metrics" aria-label="Workspace summary">
      <SummaryCard icon="◷" label={isAdmin ? 'Team check-ins' : 'Your attendance'} value={attendanceValue} note={attendanceNote} tone="violet" onClick={() => onNavigate(isAdmin ? 'Attendance records' : 'Attendance')} />
      <SummaryCard icon="✓" label="Open tasks" value={openTasks.length} note={openTasks.length === 1 ? 'task in your current list' : 'tasks in your current list'} tone="blue" onClick={() => onNavigate(isManager ? 'Task board' : 'My tasks')} />
      <SummaryCard icon="▤" label={reviewLabel} value={reviewValue} note={isManager ? 'waiting for your review' : 'in your workspace history'} tone="green" onClick={() => onNavigate(isManager ? 'Review queue' : 'Daily reports')} />
    </section>

    <section className="overview-work-grid">
      <div className="card overview-list-card">
        <div className="overview-card-heading"><div><span className="overview-kicker">WORK IN MOTION</span><h3>{isManager ? 'Team task board' : 'Your next tasks'}</h3></div><button className="quiet-link" onClick={() => onNavigate(isManager ? 'Task board' : 'My tasks')}>View all <span>→</span></button></div>
        {openTasks.length ? <div className="overview-task-list">{openTasks.slice(0, 4).map(task => <button className="overview-task-row" key={task.id || task.title} onClick={() => onNavigate(isManager ? 'Task board' : 'My tasks')}><span className="overview-task-icon">✓</span><span className="overview-task-main"><b>{task.title || task.description}</b><small>{task.owner || 'Assigned to you'} · Due {shortDate(task.dueDate)}</small></span><span className={`overview-task-status status-${task.status || 'todo'}`}>{human(task.status || 'todo')}</span></button>)}</div> : <div className="overview-empty"><span>✓</span><b>You’re up to date</b><p>New tasks will appear here when they’re assigned.</p></div>}
      </div>

      <div className="card overview-list-card overview-review-card">
        <div className="overview-card-heading"><div><span className="overview-kicker">{isManager ? 'TEAM UPDATES' : 'YOUR WORK'}</span><h3>{isManager ? 'Needs your review' : 'Recent reports'}</h3></div><button className="quiet-link" onClick={() => onNavigate(isManager ? 'Review queue' : 'Daily reports')}>View all <span>→</span></button></div>
        {isManager ? pendingReports.slice(0, 3).length ? <div className="overview-report-list">{pendingReports.slice(0, 3).map((report, index) => <button className="overview-report-row" key={report.id || report._id || index} onClick={() => onNavigate('Review queue')}><span className="overview-avatar">{initials(report.name || report.user?.name)}</span><span><b>{report.name || report.user?.name || 'Team member'}</b><small>{report.workDate || 'Daily report'} · Waiting for review</small></span><span className="overview-arrow">→</span></button>)}</div> : <div className="overview-empty"><span>✓</span><b>Nothing to review</b><p>Reports awaiting your feedback will appear here.</p></div> : reports.slice(0, 3).length ? <div className="overview-report-list">{reports.slice(0, 3).map((report, index) => <button className="overview-report-row" key={report.id || report._id || index} onClick={() => onNavigate('Daily reports')}><span className="overview-avatar">▤</span><span><b>{report.workDate || 'Daily report'}</b><small>{human(report.status || report.reviewStatus || 'submitted')} · {report.submittedAt ? shortDate(report.submittedAt) : 'Today'}</small></span><span className="overview-arrow">→</span></button>)}</div> : <div className="overview-empty"><span>▤</span><b>No reports yet</b><p>Your daily reports will be available here.</p></div>}
      </div>
    </section>
  </div>;
}

function SummaryCard({ icon, label, value, note, tone, onClick }) {
  return <button className="overview-summary-card" onClick={onClick}><span className={`overview-summary-icon ${tone}`}>{icon}</span><span className="overview-summary-label">{label}</span><strong>{value}</strong><small>{note}</small><span className="overview-summary-arrow">→</span></button>;
}
