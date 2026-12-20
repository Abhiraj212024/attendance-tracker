# Repository Summary

A multi-user, timetable-aware attendance tracker for a semester. Users define courses with a weekly timetable; every scheduled class counts as attended unless marked otherwise. See [README.md](README.md) for features and local setup.

## Stack

| Part | Location | Technology |
|---|---|---|
| Frontend | `client/attendance-client` | React 19, Vite 7, React Router 7, Axios, react-calendar, plain CSS |
| API | `server` | Node.js, Express 5, Mongoose 9, JWT, bcrypt |
| Database | external | MongoDB |

The two parts have separate `package.json` files; there is no root package, Dockerfile or CI config.

## Layout

```
server/
  server.js        entry: validate env, connect to MongoDB, listen, graceful shutdown
  app.js           middleware, rate limits, route mounting, /health
  config/          env checks, CORS, cookies, DB connection
  routes/          one router per resource
  controllers/     request validation and handlers
  services/        attendance.js: day resolution and dashboard metrics
  models/          User, Course, AttendanceDay
  middleware/      JWT check, rate limiter, logging, error handler
  utils/           date, token and validation helpers
  tests/           API integration tests (node:test, supertest, in-memory MongoDB)
  cleanup.js       one-off maintenance script

client/attendance-client/src/
  api/client.js    Axios instances and automatic token refresh
  auth/            auth context and provider
  pages/           Login, Register, Dashboard, Calendar, Courses
  components/      calendar, course, dashboard and shared UI
  lib/             date and attendance helpers
```

## API

| Route | Auth | Purpose |
|---|---|---|
| `GET /health` | no | liveness (does not check the database) |
| `POST /register`, `/login` | no | create account, sign in (20 requests per 15 min per IP) |
| `POST /refresh` | cookie | new access token (300 per 15 min per IP) |
| `POST /logout` | cookie | end this device's session |
| `GET/POST/PUT /semester` | Bearer | semester dates |
| `GET/POST /courses`, `PUT/DELETE /courses/:id` | Bearer | courses and timetable |
| `GET /attendance?start&end` | Bearer | stored days in a range (up to 100 days) |
| `GET /attendance/dashboard?today=` | Bearer | per-course metrics |
| `GET/PUT/DELETE /attendance/:date` | Bearer | one day's attendance |

## How it works

- **Auth:** access tokens last 15 minutes and are held in memory by the client. Refresh tokens last 7 days, travel in an httpOnly cookie and are stored hashed, up to 10 sessions per user. They are not rotated on refresh.
- **Attendance:** only edited days are stored. Stored records are reinterpreted against the current timetable (`resolveDay`), so changing a timetable also changes past days.
- **Dates:** handled as `YYYY-MM-DD` strings; the client sends its local "today".
- **Mirrored logic:** `client/.../lib/attendance.js` repeats rules from `server/services/attendance.js`; change both together.

## Configuration

Server (`server/.env`, see `.env.example`): `MONGO_URI`, `ACCESS_TOKEN_SECRET`, `REFRESH_TOKEN_SECRET`, `CORS_ORIGINS` (required in production), `NODE_ENV`, `PORT` (default 5001), `COOKIE_SAMESITE`, `TRUST_PROXY`.

Client: `VITE_API_URL`, fixed at build time.

## Commands

| Task | Directory | Command |
|---|---|---|
| Run API (dev / prod) | `server` | `npm run dev` / `npm start` |
| Test API | `server` | `npm test` |
| Run frontend | `client/attendance-client` | `npm run dev` |
| Build / lint frontend | `client/attendance-client` | `npm run build` / `npm run lint` |

## Limitations

- The rate limiter is in memory, so run a single API instance.
- No password reset or account deletion.
- No frontend tests.
