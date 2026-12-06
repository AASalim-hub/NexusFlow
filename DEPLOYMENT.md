# Production deployment

NexusWork can run as one Node.js service: the Express server serves both the compiled React app and the `/api` endpoints. `Dockerfile` builds a small production image and runs it as the unprivileged `node` user. MongoDB is a separate managed service; the application container does not include or expose a database.

## Deploy the API on Render and the frontend on Netlify

This split setup keeps browser requests on the Netlify site origin: Netlify serves the React files and proxies `/api/*` to the Render service. That is important because NexusWork uses same-origin session cookies and CSRF protection.

1. Push the NexusWork project to a Git repository. The project root must contain `Dockerfile`, `package.json`, `client/`, and `server/`. If the repository has a parent folder around NexusWork, set the Netlify base directory and Render root directory to that project folder (for example, `outputs/nexuswork`).
2. Create the Netlify site from that Git repository. Set the build command to `npm ci && npm run build` and the publish directory to `client/dist`. Choose a site name and note its HTTPS URL, such as `https://nexuswork-team.netlify.app`.
3. Create a Render **Web Service** from the same repository. Select the Docker runtime, use `./Dockerfile`, and set the health check path to `/api/health`. Set `PORT=10000` (Render's default web-service port) and the environment variables described below. Set `CLIENT_ORIGIN` and `PUBLIC_APP_URL` to the exact Netlify HTTPS origin from step 2. Deploy and note the service URL, such as `https://nexuswork-api.onrender.com`.
4. In the NexusWork project root, add a `netlify.toml` file. Replace the Render example host with your actual Render service hostname:

   ```toml
   [build]
     command = "npm ci && npm run build"
     publish = "client/dist"

   [[redirects]]
     from = "/api/*"
     to = "https://YOUR-RENDER-SERVICE.onrender.com/api/:splat"
     status = 200
     force = true

   [[redirects]]
     from = "/*"
     to = "/index.html"
     status = 200
   ```

5. Commit and push `netlify.toml`. Netlify will redeploy. Check `https://YOUR-NETLIFY-SITE/api/health`; it should return `{"status":"ok"}`. Then sign in and reload the page to confirm the session cookie persists.
6. If you connect a custom domain to Netlify, add that exact HTTPS origin to the comma-separated `CLIENT_ORIGIN` list on Render. Set `PUBLIC_APP_URL` to the primary custom HTTPS origin, and make sure it is also listed in `CLIENT_ORIGIN`. Save and redeploy the Render service.

Netlify's `200` redirect is a proxy rewrite: the browser stays on the Netlify URL while Netlify fetches the Render API. Keep the `/api/*` rule above the single-page-app fallback rule. See [Netlify proxy rewrites](https://docs.netlify.com/manage/routing/redirects/rewrites-proxies/) for the platform behavior.

## Render environment values

Set these on the Render service's Environment page. Use Render's secret fields for credentials and do not upload your local `.env` file to Git.

```text
NODE_ENV=production
PORT=10000
MONGODB_URI=<your TLS-enabled MongoDB replica-set connection string>
SESSION_SECRET=<a unique random secret, at least 32 characters>
CLIENT_ORIGIN=https://YOUR-NETLIFY-SITE.netlify.app
PUBLIC_APP_URL=https://YOUR-NETLIFY-SITE.netlify.app
TRUST_PROXY=1
WORKSPACE_TIMEZONE=Africa/Lagos
CHECK_IN_CUTOFF=09:00
```

Also copy the attendance window and geofence values from `.env.example` and set the real workplace schedule and entrance radius. Add SMTP settings if users should receive password-reset emails. Render terminates HTTPS at its load balancer, so this app must trust the Render proxy for its secure session cookie. Set `TRUST_PROXY=1` for the Render web service; do not use that value when running directly without a proxy.

For an existing database, run `npm run migrate-user-ids` once against the production database before users sign in. For a new database, run `npm run create-admin` once to create the first administrator. Run these one-off scripts from a secure deployment shell/job with the same production environment; do not add them to the normal web-service start command.

## 1. Prepare MongoDB

Use a managed MongoDB deployment or a private MongoDB replica set. Configure a database user with access only to the NexusWork database, enable backups, and restrict network access to the application host. Use the provider's TLS-enabled connection string as `MONGODB_URI`. The application needs replica-set transactions for the laptop handover workflow.

## 2. Set production environment variables

Add these in the hosting provider's secret/environment settings. Do not put production credentials in `.env`, source control, or a Docker build argument.

| Variable | Required value |
| --- | --- |
| `NODE_ENV` | `production` |
| `PORT` | The port assigned by your host, commonly `4000` |
| `MONGODB_URI` | Private MongoDB replica-set/Atlas connection string |
| `SESSION_SECRET` | A unique random value with at least 32 characters |
| `CLIENT_ORIGIN` | Exact public origin, e.g. `https://workspace.example.com`, without a path or trailing slash |
| `PUBLIC_APP_URL` | Same HTTPS base URL; used in password recovery links |
| `TRUST_PROXY` | `1` only when the app is behind one trusted proxy that sets forwarding headers; otherwise `0` |
| `WORKSPACE_TIMEZONE` | IANA zone, normally `Africa/Lagos` |
| `CHECK_IN_CUTOFF` | Local time in `HH:mm`, e.g. `09:00` |

Configure these attendance values to match the workplace schedule and entrance. The defaults shown in `.env.example` are examples and must be reviewed before launch:

- `ATTENDANCE_CHECK_IN_START`, `ATTENDANCE_CHECK_IN_END`
- `ATTENDANCE_CHECK_OUT_START`, `ATTENDANCE_CHECK_OUT_END`
- `ATTENDANCE_QR_REFRESH_SECONDS`
- `ATTENDANCE_GEOFENCE_RADIUS_METERS`, `ATTENDANCE_MAX_LOCATION_ACCURACY_METERS`

For self-service password recovery, also configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, and a verified `SMTP_FROM` sender. If SMTP is omitted, administrators can issue one-time reset links from the People page.

Generate a secret locally with `node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"`, then store the result in the host's secret manager.

## 3. Build and deploy

Deploy this folder as a Docker service, using the included `Dockerfile`. Configure the host to listen on the value of `PORT` and use `/api/health` as its readiness/health-check path. The check returns `200` only when the server is connected to MongoDB. The container exposes port `4000` by default; set `PORT` to the port required by your host.

The host must terminate TLS and redirect HTTP to HTTPS. HTTPS is required for phone camera and location access. Set `TRUST_PROXY=1` only when the deployment topology has exactly one trusted proxy hop; the app uses this setting for secure cookies and client IP handling.

For a local container smoke check after configuring environment variables, build with `docker build -t nexuswork .`, then run with the environment values supplied by your secret manager. Do not bake secrets into the image. A running service can be checked at `https://your-domain.example/api/health`.

## 4. Initialize accounts and existing data

Before opening the service to users, run these one-off commands against the same production database, using the same environment variables as the web service:

- Existing NexusWork database: run `npm run migrate-user-ids` once before the upgraded service handles sign-ins.
- New database: run `npm run create-admin` and follow the prompts to create the first administrator. Do not create a default password in source code or an image.
- Optional register-only device: after an administrator exists, run `npm run create-register` once if you want a dedicated QR display account.

The Docker runtime image contains production dependencies and application files. For one-off scripts, run them in a temporary job/container built from the project with the same production environment, or run the scripts from a controlled deployment shell before switching traffic. Never run the migration against an unverified or unbacked-up database.

## 5. Before inviting users

- Confirm HTTPS works from employee phones and the register phone; test camera and location permissions on the deployed hostname.
- Confirm `CLIENT_ORIGIN` and `PUBLIC_APP_URL` match the deployed HTTPS origin exactly.
- Verify the admin login, role restrictions, attendance scan, late status, report review, task assignment, and laptop handover workflows with test accounts.
- Verify password recovery delivery and sender reputation if SMTP is enabled.
- Confirm backups can be restored, establish a retention policy, and restrict database access to the application.
- Keep the register device physically at the entrance and verify its configured geofence and attendance schedule.
- Do not use the development server or an ngrok tunnel as the production host.

The app has a production build and security controls, but deployment setup does not constitute an independent security audit. Review organizational privacy/attendance requirements before storing real employee data.
