import React, { useState } from 'react';

export function PasswordInput({ label, value, onChange, autoComplete, required = true, minLength = 12, maxLength = 72, placeholder }) {
  const [visible, setVisible] = useState(false);
  return <label className="password-field">{label}<span className="password-input-wrap"><input type={visible ? 'text' : 'password'} value={value || ''} onChange={onChange} autoComplete={autoComplete} required={required} minLength={minLength} maxLength={maxLength} placeholder={placeholder}/><button type="button" className="password-visibility" aria-label={visible ? 'Hide password' : 'Show password'} aria-pressed={visible} onClick={() => setVisible(show => !show)}>{visible ? 'Hide' : 'Show'}</button></span></label>;
}

export function AccountSecurityPage({ api, user }) {
  const [values, setValues] = useState({ currentPassword: '', password: '', confirmPassword: '' });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  async function changePassword(event) {
    event.preventDefault(); setMessage(''); setError('');
    if (values.password !== values.confirmPassword) { setError('The new passwords do not match.'); return; }
    setBusy(true);
    try { const result = await api('/auth/password/change', { method: 'POST', body: JSON.stringify({ currentPassword: values.currentPassword, password: values.password }) }); setMessage(result.message); setValues({ currentPassword: '', password: '', confirmPassword: '' }); }
    catch (e) { setError(e.message || 'Your password could not be changed.'); }
    finally { setBusy(false); }
  }
  return <section className="card full-card account-security-page"><div className="card-head"><div><h2>Account security</h2><p>Change the password for {user.employeeId}.</p></div></div>
    {message && <div className="inline-note" role="status">{message}</div>}{error && <div className="inline-error" role="alert">{error}</div>}
    <form className="customer-service-form" onSubmit={changePassword}><div className="form-grid"><PasswordInput label="Current password" autoComplete="current-password" value={values.currentPassword} onChange={e => setValues(v => ({ ...v, currentPassword: e.target.value }))}/><PasswordInput label="New password" autoComplete="new-password" value={values.password} onChange={e => setValues(v => ({ ...v, password: e.target.value }))}/><PasswordInput label="Confirm new password" autoComplete="new-password" value={values.confirmPassword} onChange={e => setValues(v => ({ ...v, confirmPassword: e.target.value }))}/></div><small>Use at least 12 characters. Changing your password signs out other sessions.</small><p><button className="button primary" disabled={busy}>{busy ? 'Changing password…' : 'Change password'}</button></p></form>
  </section>;
}

export function ResetPasswordPage({ api }) {
  const token = new URLSearchParams(window.location.search).get('token') || '';
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  async function reset(event) {
    event.preventDefault(); setMessage(''); setError('');
    if (!token) { setError('This reset link is incomplete. Request a new one.'); return; }
    if (password !== confirmPassword) { setError('The passwords do not match.'); return; }
    setBusy(true);
    try { const result = await api('/auth/password/reset', { method: 'POST', body: JSON.stringify({ token, password }) }); setMessage(result.message); window.history.replaceState({}, '', '/'); }
    catch (e) { setError(e.message || 'The password could not be reset.'); }
    finally { setBusy(false); }
  }
  return <main className="auth-shell"><section className="auth-card"><a className="brand auth-brand" href="/"><span className="brand-mark">n</span><span>Nexus<span className="brand-light">Work</span></span></a><span className="auth-kicker">ACCOUNT RECOVERY</span><h1>Choose a new password.</h1><p className="auth-sub">Reset links expire after 30 minutes and can only be used once.</p>{error && <div className="inline-error" role="alert">{error}</div>}{message ? <><div className="inline-note" role="status">{message}</div><a className="button primary auth-submit" href="/">Return to sign in →</a></> : <form onSubmit={reset}><PasswordInput label="New password" autoComplete="new-password" value={password} onChange={e => setPassword(e.target.value)}/><PasswordInput label="Confirm new password" autoComplete="new-password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)}/><button className="button primary auth-submit" disabled={busy}>{busy ? 'Saving…' : 'Set new password'}</button></form>}</section><aside className="auth-art"><div className="auth-art-content"><span className="auth-art-icon">✳</span><span className="auth-art-label">A FRESH START</span><h2>Your work<br/>is waiting<br/>when you're <em>ready.</em></h2></div><div className="art-decoration">n<span>✳</span></div></aside></main>;
}
