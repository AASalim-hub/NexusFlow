# NexusWork

A responsive workspace operations app for Nexus Work Space. The project includes a React interface, an Express API, MongoDB models, role-based access, and a deployable single-origin production build.

## What is here

- Sign-in and administrator-managed account creation. Public registration is disabled; administrators issue unique IDs and assign roles.
- Responsive dashboards and navigation for interns, employees, supervisors, laptop monitors, and administrators.
- Scan-only attendance using one shared register station. Its QR rotates automatically during the scheduled morning and closing windows; the employee's phone must be near the geolocated register device. The server enforces the schedule, distance boundary, and prevents a single browser device from recording attendance for multiple people on the same workday.
- Laptop inventory and the request → decision → physical handover → return workflow.
- Weekly task assignment, progress submissions, supervisor review, and feedback.
- Daily activity reports, supervisor-to-intern access assignments, supervisor review, requested revisions, and preserved earlier versions.
- Searchable activity timeline, administrator role management, and auditable privileged changes.
- Input validation, password hashing, server-side sessions, CSRF checks, role checks, rate limits, security headers, and privacy-conscious error responses.

## Run locally

You need Node.js 20 or newer and a MongoDB instance. A local MongoDB replica set or a managed MongoDB Atlas cluster is needed for the transactional laptop handover flow.

1. Open this folder in VS Code.
2. In a terminal, install packages:

   ```powershell
   npm install
   ```

3. Create a local environment file and set a unique secret:

   ```powershell
   Copy-Item .env.example .env
   ```

   Edit `.env`. Set `MONGODB_URI` and `SESSION_SECRET` (at least 32 random characters). Set `WORKSPACE_TIMEZONE` if needed; it defaults to `Africa/Lagos`. Configure `ATTENDANCE_CHECK_IN_START`, `ATTENDANCE_CHECK_IN_END`, `ATTENDANCE_CHECK_OUT_START`, and `ATTENDANCE_CHECK_OUT_END` in 24-hour `HH:mm` format. The shared register refresh interval is `ATTENDANCE_QR_REFRESH_SECONDS` (15–60 seconds). `ATTENDANCE_GEOFENCE_RADIUS_METERS` defaults to `150` metres from the register device; `ATTENDANCE_MAX_LOCATION_ACCURACY_METERS` defaults to `100` metres. `CHECK_IN_CUTOFF` defaults to `09:00` for late status. Keep `TRUST_PROXY=0` for direct local access. Set it to `1` when requests pass through one trusted proxy, including an ngrok tunnel in front of the development server.

4. Start MongoDB, then start the client and API:

   ```powershell
   npm run dev
   ```

   Open <http://localhost:5173>.

5. Create the first administrator in another terminal:

   ```powershell
   npm run create-admin
   ```

   Follow the prompts and store the generated `NWS/ADMIN/01`–`NWS/ADMIN/10` ID securely. Create this administrator before creating staff and intern accounts in **People**. The script never creates a built-in password or default account.

Public account registration is disabled. Before starting the updated server against an existing database, run `npm run migrate-user-ids`. The migration is safe to rerun: it converts IDs issued by earlier versions, gives each account the correct role-specific ID, and marks legacy intern-only accounts as pending admin approval. Administrator IDs follow `NWS/ADMIN/01` through `NWS/ADMIN/10` (maximum 10 accounts); staff IDs follow `NWS/STAFF/0000`, and intern IDs follow `NWS/INTERN/0000` (the counter starts at `0001`). The single register-only account follows `NWS/REGISTER/0000`. IDs are issued by the server and login requires both the ID and password. Sign in as an authorized administrator, open **People**, and create accounts there. Existing intern-only accounts remain blocked until an administrator approves them in **People**. The register display account is created once with `npm run create-register`; it has only the `register` role and is limited to one account. Add initial inventory from **Laptop desk**. Users can then submit and manage records according to their roles. Create a staff account with the **Customer service operator** role to record services for walk-in customers; customers do not need NexusWork accounts or IDs.

Keep one location-enabled phone or tablet signed in as the administrator at the entrance. Open **Register station** and allow location access; the admin workspace displays the current QR and switches between morning and closing periods using server time. To use a dedicated QR-only device account, run `npm run create-register`, then sign in on that device; it displays only the rotating QR code in attendance windows. Only an administrator or the single dedicated register account can request the QR. Employees open **Attendance**, choose **Scan attendance QR**, tap **Start camera**, allow camera access, and aim the rear camera at the register. They also allow location access and sign in if prompted. The server compares both device locations and rejects scans beyond the configured radius. Attendance cannot be recorded from the normal attendance page. QR codes expire quickly; recent codes remain valid briefly to allow sign-in to finish. For phones to open the same register site and use location services, deploy it on HTTPS with a hostname reachable by both devices; phone geolocation does not work reliably from a `localhost` QR link.

## Build and deploy

For a container-based production setup, health checks, required environment variables, database setup, and first-admin steps, follow [DEPLOYMENT.md](./DEPLOYMENT.md). The notes below summarize the production settings.

The production server serves the compiled React app and `/api` from one origin. Configure your deployment with:

- `NODE_ENV=production`
- `MONGODB_URI` for a private MongoDB replica set/Atlas cluster
- A fresh, high-entropy `SESSION_SECRET` (32+ characters), stored as a secret
- `CLIENT_ORIGIN=https://your-real-domain.example` (origin only, no path)
- `PUBLIC_APP_URL=https://your-real-domain.example` (used to create password reset links)
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` for email password recovery; use a verified sender and authenticated SMTP account
- `WORKSPACE_TIMEZONE` and `CHECK_IN_CUTOFF` for the workplace
- `TRUST_PROXY=1` only if the service is behind a trusted reverse proxy that sets forwarding headers

Then run:

```sh
npm install
npm run build
npm run start
```

Terminate TLS at a properly configured reverse proxy or platform edge. Use HTTPS, restrict database network access, enable automated encrypted backups, and set a production session secret. Do not commit `.env`. Provision at least one administrator with `npm run create-admin` before using the service. If the service runs multiple instances, use a shared rate-limit store and configure the edge to limit abusive traffic; the built-in login limiter is process-local.

## Security model

The browser only controls presentation. Each protected API route checks the authenticated session and required role again on the server. Sessions are stored in MongoDB; the session cookie is HTTP-only, SameSite Strict, and Secure in production. State-changing browser requests require an origin allowlist and a session-bound CSRF token. Passwords are bcrypt-hashed. Request bodies are size-limited, schema-validated, and unknown fields are rejected. Sensitive workflows are state-checked on the server, including expired attendance sessions, duplicate scans, duplicate daily reports, inventory availability, and loan status. Privileged and review actions create audit/history records.

The QR is a short-lived bearer token. The geofence helps reject screenshots shared with people elsewhere, but browser GPS can be spoofed on a modified device and is not proof of identity. The one-person-per-device check uses a persistent browser ID; clearing site storage or using another browser/device can create a new ID. Use HTTPS, keep the register device physically at the entrance, protect its admin session, and use workplace policy for identity checks. Never put a real QR in a public location.

This is a strong application foundation, not a completed security certification or production pentest. Before real staff data is used, have the organization review its data retention and attendance policies, confirm its supervisor-to-intern authorization model, and commission a security review. No report attachment upload is enabled. No default demo users or sample personal records are shipped.

## Current first-release boundaries

Password recovery is available through single-use reset links that expire after 30 minutes. Self-service email recovery needs the SMTP settings above; without them, an administrator can create a one-time reset link from **People** and share it privately with the account holder. To recover the register phone account, sign in as an administrator on another device, open **People**, find the **Register display** account, choose **Create password reset link**, then open the copied link on the register phone and set a new password. Users who are signed in can change their password from their profile menu after entering their current password. Existing sessions are invalidated after a reset. Password fields have a Show/Hide control.

Image uploads, attendance setting screens, SIWES export, notification inboxes, and richer correction/transaction-history views remain outside this release. Uploads need private object storage and malware/content checks.
