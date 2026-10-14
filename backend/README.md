# Grow Wing API

Express and MongoDB API for the Grow Wing frontend. Production runs directly under systemd behind an HTTPS Nginx reverse proxy; Docker is not used.

## Local development

Use development values in a private `backend/.env`, install dependencies with `npm ci`, then run `npm run dev`.

## Production

Use `NODE_ENV=production npm start` or the systemd unit in `deploy/growing.service`. Production startup requires:

- `MONGO_URI`
- HTTPS `CLIENT_URL`
- `JWT_SECRET` with at least 32 characters
- `GOOGLE_CLIENT_ID`
- `GOOGLE_CLIENT_SECRET`
- HTTPS `GOOGLE_REDIRECT_URI`
- `GOOGLE_TOKEN_ENCRYPTION_KEY` with at least 32 characters

The API binds to the configured port, while Nginx is responsible for public HTTPS traffic. Redis remains optional.

## Storage

Once an admin connects Google Drive, teacher CVs and images use `<Brand name>/teacher/CV` and `<Brand name>/teacher/image`; student images use `<Brand name>/student/image`. Site branding images use `<Brand name>/site/image`. The integration uses the least-privilege `drive.file` OAuth scope, and OAuth refresh credentials are encrypted before database storage. Existing local uploads remain readable from `uploads`.

## Operations

- Liveness: `GET /api/health/live`
- Readiness: `GET /api/health/ready`
- Tests: `npm test`
- Admin password reset: `npm run reset-admin-password`

SIGTERM/SIGINT drains HTTP connections and closes MongoDB and Redis before exit.
