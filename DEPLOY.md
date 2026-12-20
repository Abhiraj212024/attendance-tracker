# Deployment checks (Ubuntu VM, manual)

Replace `your-domain` and `<service>` with your own values.

## Before cloning

- [ ] The updated `package-lock.json` files (in `server/` and `client/attendance-client/`) are committed and pushed. As of 2026-12-20 the versions on GitHub had known vulnerabilities and the updated local ones audited clean.
- [ ] Re-run `npm audit` in both directories, since new advisories appear over time.

## Software

- [ ] Node is `^20.19` or `>=22.12` (`node -v`). Ubuntu's `apt` package may be older.
- [ ] MongoDB is reachable. With Atlas, allow the VM's IP. If MongoDB runs on the VM, enable authentication, bind it to `127.0.0.1` and check the CPU supports AVX (`grep -c avx /proc/cpuinfo`).

## `server/.env`

Create it on the VM; don't copy the development one.

- [ ] `NODE_ENV=production`
- [ ] `MONGO_URI`
- [ ] `ACCESS_TOKEN_SECRET` and `REFRESH_TOKEN_SECRET`: new, long, random and different from each other
- [ ] `CORS_ORIGINS=https://your-domain` (the server won't start without it)
- [ ] `COOKIE_SAMESITE=lax` if the frontend and API share a site
- [ ] `chmod 600 .env`, readable by the service user

## HTTPS and network

- [ ] **HTTPS is set up.** Production cookies are `Secure`, so over plain HTTP login appears to work but a reload logs you out.
- [ ] Port 5001 is blocked from outside. The app listens on all interfaces, and direct access lets a client fake its IP and get round the login rate limit.
- [ ] With `ufw`, allow SSH **before** enabling it, and allow ports 80 and 443. Check any cloud firewall too.

## Nginx

`vercel.json` and `public/_redirects` do nothing here. Serve the API under `/api/`, because the frontend already has pages at `/courses` and `/attendance`.

Add this inside your HTTPS `server` block:

```nginx
root /var/www/attendance;   # contents of dist/

location / { try_files $uri /index.html; }

location /api/ {
    proxy_pass http://127.0.0.1:5001/;   # trailing slash strips /api
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
}
```

- [ ] `sudo nginx -t` passes.

## Build and run

- [ ] API: `npm ci --omit=dev` in `server/`
- [ ] Frontend, in `client/attendance-client/`: `npm ci`, then `VITE_API_URL=https://your-domain/api npm run build`. If you omit the variable, the build still succeeds but points at `localhost:5001`.
- [ ] Copy the contents of `dist/` to `/var/www/attendance`.
- [ ] The API runs under systemd as a non-root user, with `Restart=always` and `WorkingDirectory=` set to `server/` (otherwise `.env` isn't found). The service is enabled so it starts on boot.
- [ ] Only one API instance runs, since rate limits are held in memory.

## After deploying

- [ ] `curl https://your-domain/api/health` returns `{"status":"ok"}`. This doesn't test the database, so also register and log in.
- [ ] After logging in, a page reload keeps you logged in.
- [ ] Opening `https://your-domain/calendar` directly works.
- [ ] `journalctl -u <service>` shows no errors.
- [ ] Database backups are set up (`mongodump` or Atlas backups).
