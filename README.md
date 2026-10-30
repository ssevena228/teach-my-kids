# Growing Tuition Platform

Production React and Express application with MySQL 8, optional Redis notifications, Google Drive-backed uploads, Nginx, and systemd. Database access uses parameterized `mysql2/promise` queries without an ORM.

For local development, security upgrade notes and isolated tests, see [DEVELOPMENT.md](DEVELOPMENT.md).

## Production architecture

- Nginx serves `frontend/dist`, terminates HTTPS, and proxies `/api` and legacy `/uploads` requests.
- The Express API listens only on `127.0.0.1:5000` and runs as the `www-data` user under systemd.
- MySQL stores application records and the encrypted Google refresh token.
- Google Drive stores new images and CVs after an admin connects the production Google account.
- Redis is optional and supports cross-process notification delivery plus cache-aside acceleration for public content APIs; API requests fall back to MySQL when Redis is unavailable.

## Server prerequisites

- Ubuntu/Debian Linux server
- Node.js 20.11 or newer
- MySQL 8 (local or managed)
- Nginx
- A real domain with HTTPS certificate
- Optional Redis

## Production installation

The examples assume the project is located at `/var/www/growing` and runs as `www-data`.

1. Copy the project to `/var/www/growing`.
2. Create a dedicated empty MySQL database and application user, copy `backend/.env.example` to `backend/.env`, and replace every placeholder. Do not use the MySQL root account for the application.
3. Generate secrets independently:

   ```sh
   openssl rand -base64 48
   openssl rand -base64 48
   ```

4. Install the schema, then build and install dependencies:

   ```sh
   cd /var/www/growing
   cd backend && npm ci && npm run db:migrate && cd ..
   chmod +x deploy/build-production.sh
   ./deploy/build-production.sh
   sudo chown -R www-data:www-data /var/www/growing
   ```

5. Replace `example.com` and certificate paths in `deploy/nginx.conf`, then install Nginx configuration:

   ```sh
   sudo cp deploy/nginx.conf /etc/nginx/sites-available/growing
   sudo ln -s /etc/nginx/sites-available/growing /etc/nginx/sites-enabled/growing
   sudo nginx -t
   sudo systemctl reload nginx
   ```

6. Install and start the API service:

   ```sh
   sudo cp deploy/teach-my-kids.service /etc/systemd/system/teach-my-kids.service
   sudo systemctl daemon-reload
   sudo systemctl enable --now teach-my-kids.service
   sudo systemctl status teach-my-kids.service
   ```

The API refuses to start in production when HTTPS URLs, database settings, JWT secret, or Google OAuth secrets are missing/unsafe.

For a native Node deployment on Render (without Docker), set `HOST=0.0.0.0`, let Render provide `PORT`, use the frontend URL for `CLIENT_URL`, and use the backend web-service URL for `GOOGLE_REDIRECT_URI`.

## Production Google Drive OAuth

Use a dedicated production Google Cloud project—not a testing project.

1. Enable Google Drive API.
2. Configure Google Auth Platform branding with the real application name, support email, public homepage, and privacy-policy URL.
3. Verify the production domain in Google Search Console/Google Cloud.
4. Set Audience to External and publish the app to Production (or Internal only when the app belongs to one Google Workspace organization).
5. Declare these scopes in Data Access:
   - `openid`
   - `email`
   - `https://www.googleapis.com/auth/drive.file`
6. Create an OAuth 2.0 **Web application** client with exactly this redirect URI:

   ```text
   https://example.com/api/drive/oauth/callback
   ```

7. Put the production client ID, secret, identical redirect URI, and a separate encryption secret in `backend/.env`.
8. Restart the API, log in as admin, and select **Settings → Connect to Drive**.

The app requests the least-privilege `drive.file` scope. It can manage only folders/files created by this OAuth app. It creates or reuses `<Brand name>/teacher/CV`, `<Brand name>/teacher/image`, and `<Brand name>/student/image` folders. Site branding images use `<Brand name>/site/image`. This avoids broad access to every file in the connected Drive.

## Deploying an update

```sh
cd /var/www/growing
./deploy/build-production.sh
sudo chown -R www-data:www-data /var/www/growing
sudo systemctl restart teach-my-kids.service
sudo nginx -t && sudo systemctl reload nginx
```

## Operations

```sh
curl https://example.com/api/health/live
curl https://example.com/api/health/ready
sudo journalctl -u teach-my-kids.service -f
sudo systemctl restart teach-my-kids.service
```

Keep `backend/.env` readable only by the service account and back up MySQL. Existing local uploads remain under `backend/uploads`; new uploads use Drive after connection.

## Validation

```sh
cd backend && npm test
cd ../frontend && npm run lint && npm run build
```
