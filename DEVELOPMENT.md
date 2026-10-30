# Local development and verification

Use Node.js 20.19+ or 22.12+ (matching the installed Vite engine requirement) and MySQL 8. For a new checkout, copy `backend/development.env.example` to `backend/.env`, then enter local database and admin credentials. Create the database named by `DB_NAME` and grant its application user access. Keep an existing `.env` rather than overwriting its credentials. Google Drive, SMTP and Redis are optional locally; Redis enables shared notifications and cache-aside acceleration of public content APIs, while API reads fall back to MySQL if it is unavailable. Without Drive, uploads use the local filesystem.

```sh
npm --prefix backend ci
npm --prefix frontend ci
npm --prefix backend run db:migrate
```

Run the backend and frontend in separate terminals:

```sh
npm --prefix backend run dev
npm --prefix frontend run dev
```

Open http://localhost:5173. Vite proxies `/api` and `/uploads` to port 5000. If you change that port, configure `VITE_DEV_API_TARGET` in `frontend/.env`. Use `/api/health/ready` to check database readiness.

## Checks

```sh
npm --prefix backend test
npm --prefix frontend test
npm --prefix frontend run lint
npm --prefix frontend run build
npm --prefix backend run test:isolated
```

`test:isolated` requires a local `mysqld` executable and permission to bind local sockets. It creates a fresh temporary MySQL data directory, disables networking and outbound email, applies every migration, tests authentication, consent, private resumes, teacher/student assignments and finance workflows, then shuts down and removes that instance. It does not connect to the development database. Set `MYSQLD_BINARY` if the executable is not on PATH. The temporary instance uses an insecure root account inside a private temporary directory; never use this mode for a shared or deployed database.

The individual `test:workflows` and `test:finance` commands write fixtures. They reject database names without `test`; use the isolated runner rather than pointing these commands at development or production data.

## Security upgrade behavior

Migration 009 adds admin session versions. Apply migrations before starting this version. Existing admin cookies must sign in again. Password changes and administrative resets revoke previous sessions. Existing profile details and password hashes are preserved.

Featured teachers, toppers and specialists appear publicly only when both active and publication consent is confirmed. Older active entries without permission remain saved for admin review and appear as “Needs permission”; confirm genuine permission before activating them. Removing permission clears the active switch.

Local resumes can be accessed only through authenticated resume endpoints. Public legacy `/uploads/resumes` URLs return 404. Public profile photos and logos retain their existing paths.

## Deployment preparation

The `deploy/` directory contains the production build script, Nginx template and systemd unit. The build script checks the backend and frontend before generating assets; it does not migrate a production database or restart a service. It installs production backend dependencies after verification. It is for the deployment checkout; local development continues to use `npm run dev`.

For an actual deployment, configure `backend/.env` from `.env.example`, frontend API/media URLs, real HTTPS domain/certificates and the service paths in the templates. Run migrations as a separate deployment step before starting the new backend. Back up MySQL and local uploads first. MySQL and Google OAuth settings are required by the current production configuration; connect Drive through Settings if using it. Configure SMTP and verify actual delivery before inviting portal users. No live deployment or system service changes are performed by the development checks.

## Aiven MySQL (separate from local development)

Copy `backend/aiven.env.example` to `backend/.env.aiven`, then enter the service host, port, username, password, database and downloaded Aiven project CA file path. Keep the regular `.env` pointing at local MySQL. Check the cloud connection without changing any records:

```sh
cd backend
DOTENV_CONFIG_PATH=.env.aiven npm run db:check
```

The output reports the server version, TLS cipher and pending migrations. After confirming the intended cloud database, `DOTENV_CONFIG_PATH=.env.aiven npm run db:migrate` creates the schema; it does not copy local records. For fresh testing, create new sample records; to retain existing local data, plan a separate backup/import.

Production connections to remote MySQL hosts require `DB_SSL=true`. On Render, set it and either `DB_SSL_CA` to the full PEM certificate (actual newlines or literal `\n`) or `DB_SSL_CA_FILE` to a mounted certificate file. Do not use both. Certificate and hostname verification stay enabled; never disable certificate verification to fix connection errors. Set the other `DB_*` variables from the Aiven service and leave `DB_SOCKET` unset. Secrets stay in Render's environment settings, outside Git. Aiven plan names and billing should be checked in its console; 8 GB storage alone does not confirm the Free plan.
