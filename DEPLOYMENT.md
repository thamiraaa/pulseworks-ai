# PulseWorks AI deployment

## Render backend

Create a Blueprint from this repository and use the repository root
`render.yaml`. The service runs from `pulseworks-backend` on Render's free
plan, with `/health` as its health check. Render provides HTTPS for web services
and redirects HTTP to HTTPS; the backend also sends HSTS headers.

The Blueprint generates `JWT_SECRET`. Set the following values in Render:

| Variable | Value |
| --- | --- |
| `MONGO_URI` | MongoDB Atlas connection string for the production database |
| `CLIENT_ORIGIN` | Exact Vercel HTTPS origin, e.g. `https://pulseworks.vercel.app` |

`CLIENT_ORIGIN` accepts comma-separated exact HTTPS origins for additional
domains. Do not include paths or wildcards. In MongoDB Atlas, create a database
user for this service and allowlist the Render service's outbound IP ranges (or
static outbound IPs) under **Network Access**. Keep the connection string and
password in Render environment variables.

## Vercel frontend

Import this repository into Vercel. The frontend is at the repository root:

- Root Directory: `.`
- Install: `npm install`
- Build: `npm run build`
- Output directory: `dist`

Set `VITE_API_BASE_URL` to `https://<service>.onrender.com` for Production and
Preview. The repository's `vercel.json` configures client-side route fallback
and security headers. Vercel provides HTTPS for deployments.

## Connect and verify

1. Deploy the backend and verify `https://<service>.onrender.com/health`
   returns status `ok`.
2. Set Render's `CLIENT_ORIGIN` to the exact Vercel origin and redeploy.
3. Set Vercel's `VITE_API_BASE_URL` to the Render HTTPS URL and redeploy.
4. Register and log in over HTTPS, then verify API and Socket.IO connections.

Production auth cookies are `HttpOnly`, `Secure`, and `SameSite=None` for
cross-site Vercel/Render hostnames. Some browsers block third-party cookies;
custom frontend/API domains under the same registrable domain avoid that issue.
