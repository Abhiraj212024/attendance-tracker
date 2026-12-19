# Attendance Tracker

A multi-user, timetable-aware attendance tracker for a semester.

Add your courses and how many classes each has on every day of the week, and the app works out your attendance for the semester. Every class counts as attended unless you mark it otherwise. Use the calendar to record missed or cancelled classes, holidays, and days that follow a different weekday's timetable.

## Features

- **Accounts**: registration and login with short-lived JWT access tokens and an httpOnly refresh-token cookie. You can stay signed in on several devices at once.
- **Courses and timetable**: up to 12 classes per course per day, on any day of the week.
- **Calendar**
  - Mark each class individually as attended, missed or cancelled. Days with several classes of the same course can be partly attended.
  - Mark a day as a holiday, or make it follow another weekday's timetable.
  - Reset a day back to its default.
  - Calendar markers show saved days, missed classes, cancellations and holidays.
- **Dashboard**: for each course and overall, it shows current attendance, classes attended, missed, cancelled and remaining, and the best percentage still possible by the end of the semester.

## Project structure

```
client/attendance-client   React + Vite frontend
server                     Express + MongoDB (Mongoose) API
```

## Running locally

Requirements: Node.js 20+ and a MongoDB database (local or Atlas).

```bash
# API
cd server
cp .env.example .env      # fill in MONGO_URI and the two token secrets
npm install
npm run dev               # http://localhost:5001

# Frontend (in another terminal)
cd client/attendance-client
cp .env.example .env      # VITE_API_URL=http://localhost:5001
npm install
npm run dev               # http://localhost:5173
```

Run the API tests (they start an in-memory MongoDB; the first run downloads a MongoDB binary):

```bash
cd server && npm test
```

## Deploying

### API (Render, Railway, Fly.io, a VPS…)

- Start command: `npm start` (from `server/`)
- Environment variables (see `server/.env.example`):
  - `NODE_ENV=production`
  - `MONGO_URI`
  - `ACCESS_TOKEN_SECRET`, `REFRESH_TOKEN_SECRET`: long random strings that differ from each other
  - `CORS_ORIGINS`: the exact frontend URL(s), comma-separated, e.g. `https://attendance.example.com`
  - `COOKIE_SAMESITE` (optional): defaults to `none` in production, which works when the frontend and API are on different domains. Set it to `lax` if both are on the same site (e.g. `app.example.com` and `api.example.com`).
  - `TRUST_PROXY` (optional): the number of proxies in front of the app (default `1` in production).
- Health check: `GET /health`

### Frontend (Vercel, Netlify, Cloudflare Pages…)

- Root directory: `client/attendance-client`
- Build command: `npm run build`, output directory: `dist`
- Environment variable: `VITE_API_URL=https://your-api.example.com`
- SPA routing is already configured (`vercel.json` for Vercel, `public/_redirects` for Netlify/Cloudflare).

> **Tip:** Some browsers (Safari in particular) block third-party cookies. When the frontend and API are on unrelated domains, users may be logged out on every reload. To avoid this, serve both from the same site, e.g. `app.example.com` + `api.example.com` with `COOKIE_SAMESITE=lax`.

## Tech stack

- **Frontend:** React 19, React Router 7, Axios, react-calendar, plain CSS
- **Backend:** Node.js, Express 5, MongoDB with Mongoose, JWT, bcrypt

## Ideas for the future

- Per-course minimum attendance targets and "classes you can still skip"
- Alerts when attendance drops close to a threshold
- Password reset and account deletion
