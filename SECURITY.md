# Security notes

## Implemented

- Server-issued MongoDB sessions with `httpOnly`, `sameSite=strict`, and production `secure` cookies.
- Session regeneration at login, per-session CSRF token, exact allowed-origin checks on writes, and an 8-hour session lifetime.
- bcrypt password hashing (cost 12), minimum 12-character passwords, generic login failures, and a login rate limit.
- Server-side role checks on every privileged API; public account registration is disabled, and only an administrator can create or authorize an account.
- Up to 10 administrators use `NWS/ADMIN/01` through `NWS/ADMIN/10`; unique `NWS/STAFF/0000`, `NWS/INTERN/0000`, and `NWS/REGISTER/0000` IDs are allocated server-side for staff, interns, and the one QR register account. Sign-in requires both an authorized ID and password. IDs identify accounts but are not passwords or secret tokens.
- Strict Zod request schemas, bounded JSON bodies, Mongoose strict schemas, and path-ID validation.
- Helmet headers and a restrictive Content Security Policy.
- Short-lived hashed attendance tokens, unique per-user/date attendance and report indexes, and server-side workflow transitions.
- Atomic inventory status change and laptop handover using a MongoDB transaction.
- Audit records for role changes, account authorization changes, user deactivation, attendance corrections, walk-in customer service records, and system decisions.
- Error responses avoid returning exception details or stack traces to clients.

## Before production

- Configure HTTPS and verify secure-cookie behavior behind your reverse proxy.
- Keep MongoDB private, enable encrypted backups, and test restore procedures.
- Use a distributed rate-limit store when running more than one API process; apply edge-level abuse controls too.
- Choose and document retention rules, lawful access, supervisor scopes, and attendance correction policy.
- Set up an email provider before implementing verified invites or password recovery.
- Run dependency and secret scanning, review MongoDB access controls, and commission an independent security assessment.

Security is a process; no implementation can promise protection from every breach.
# Attendance location check

Each rotating register QR is stored with the location reported by the device displaying it. The employee phone must share its location when scanning and fall within `ATTENDANCE_GEOFENCE_RADIUS_METERS` (default 150 m). Coordinates are used for the scan decision and saved only with the short-lived QR session; they are not added to the employee attendance record. Browser GPS can be spoofed on a modified device, so this is a proximity check against casual remote QR sharing, not device attestation or proof of identity. Use HTTPS and keep the register device physically at the entrance.

One browser device ID is bound to one employee's attendance per workday. That device can record the same employee's check-in and check-out; the server rejects a second employee on the same device that day. The ID is stored in browser local storage and hashed before it is saved with attendance. Clearing site data, using private browsing, another browser profile, or a modified client can evade this control; native device attestation is required for stronger device identity.

