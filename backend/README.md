# Tuition Platform API

Express and MySQL 8 API for the TeachMyKids frontend. Persistence uses `mysql2/promise` with parameterized SQL; no ORM is used.

## Local development

Use development values in a private `backend/.env`, install dependencies with `npm ci`, create an empty MySQL database with a dedicated application user, and run:

```sh
npm run db:migrate
npm run dev
```

Migration `002_portal_accounts.sql` adds admin-approved student and teacher portal accounts. Enable access from an admin student/tutor profile and copy the one-time activation link, which expires after 24 hours. Portal users sign in at `/portal/login`; teacher access requires a verified teacher profile, and current access is checked on every authenticated request.

## Production

Use `NODE_ENV=production npm start` or the systemd unit in `deploy/teach-my-kids.service`. Production startup requires:

- `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, and `DB_NAME`
- HTTPS `CLIENT_URL`
- `JWT_SECRET` with at least 32 characters
- `GOOGLE_CLIENT_ID`
- `GOOGLE_CLIENT_SECRET`
- HTTPS `GOOGLE_REDIRECT_URI`
- `GOOGLE_TOKEN_ENCRYPTION_KEY` with at least 32 characters

The API binds to the configured port, while Nginx is responsible for public HTTPS traffic. Redis remains optional; configure `REDIS_URL` to enable shared Redis-backed notifications and response caching. If Redis is unavailable, public API reads continue through MySQL and readiness is determined by the required database, while the cache check reports Redis availability.

Production connections to remote MySQL hosts require `DB_SSL=true`; local Unix sockets and loopback hosts are exempt. TLS certificate and hostname verification remain enabled.

The public homepage, site settings, featured profiles, vacancies, subjects, classes, and About page use cache-aside Redis entries with 30- or 60-second TTLs. Successful admin mutations advance each resource's cache generation, so the next read uses current database content. Concurrent cache misses for the same resource share one database load. Admin, finance, registration, notification, portal, authentication, and other private or user-specific responses are not response-cached. Redis cache failures are logged and do not replace successful database results.

The application database user needs normal DML permissions plus `CREATE`, `ALTER`, and `INDEX` while migrations run. The application does not create MySQL users or assume the root password.

## Importing existing Mongo data

Export each legacy collection without modifying MongoDB:

```sh
mkdir -p mongo-export
mongoexport --uri="$MONGO_URI" --collection=admins --out=mongo-export/admins.json
# Repeat for every collection listed by the migration audit.
```

After `npm run db:migrate`, point `MONGO_EXPORT_DIR` at that directory and run:

```sh
MONGO_EXPORT_DIR=/absolute/path/to/mongo-export npm run db:import-mongo
```

The importer preserves ObjectIds, password hashes, timestamps, nested lists, and relationships. It verifies top-level record counts and never writes to MongoDB.

## Storage

Once an admin connects Google Drive, teacher CVs and images use `<Brand name>/teacher/CV` and `<Brand name>/teacher/image`; student images use `<Brand name>/student/image`. Site branding images use `<Brand name>/site/image`. The integration uses the least-privilege `drive.file` OAuth scope, and OAuth refresh credentials are encrypted before database storage. Existing local uploads remain readable from `uploads`.

## Operations

- Liveness: `GET /api/health/live`
- Readiness: `GET /api/health/ready`
- Tests: `npm test`
- Schema migrations: `npm run db:migrate`
- Legacy data import: `MONGO_EXPORT_DIR=/path npm run db:import-mongo`
- Admin password reset: `npm run reset-admin-password`

SIGTERM/SIGINT drains HTTP connections and closes the MySQL pool and Redis before exit.

### Registration and approval emails

Configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD`, and `MAIL_FROM` in the backend environment. Use port 587 with `SMTP_SECURE=false` for STARTTLS, or 465 with `SMTP_SECURE=true`. Set the first origin in `CLIENT_URL` to the public frontend URL; password links use this trusted origin.

Public student enquiries and teacher applications receive separate confirmation emails after saving. Changing a teacher to `verified` (including profile edits) automatically creates portal access and emails approval with a single-use password setup link valid for 24 hours. Suspended/revoked portal access is preserved. Admin-created profiles do not receive submission confirmations. Existing portal invitation/reset actions also email their secure link and report delivery status, with the copy-link option retained for recovery.

Registration/approval remains saved if email fails. Responses include `emailDelivery` (`sent`, `failed`, or `not_configured`); SMTP acceptance does not guarantee inbox delivery. For failed approval delivery, use the teacher's Portal access card to generate and email a new link. Never store or send plaintext passwords. Restart the backend after changing environment settings.

### Teacher and student workflow update

Run `npm run db:migrate` before starting this version, then `npm run db:backfill-portal-ids` once for existing data. The backfill is safe to rerun and does not send activation emails. Verified teachers receive an ID during verification; students receive an ID with their first tutor assignment. Existing IDs and access restrictions are preserved.

New teacher profiles default to a monthly expected fee and can select hourly instead. Migration 004 preserves existing fee amounts as hourly; it does not convert their monetary value. Legacy Mongo imports also retain hourly fees unless an explicit cycle exists.

Teachers can update availability using `PATCH /api/portal/teacher/availability`. Authentication and the teacher role are required; the profile ID comes from the session. Teacher changes are recorded in status history. Administrators retain control of inactive profiles.

Validation: `npm test` runs API/unit checks; `npm run test:workflows` explicitly runs database integration checks against the configured migrated database, creating and removing isolated fixtures. Use a local test database for that command.

### Assignment GST and commission

Migration 005 adds assignment-specific GST snapshots. Existing assignments keep their fee and commission amounts and receive a 0% GST breakdown. New commercial entries default to 18% exclusive GST; 0% and custom rates (0–100%, up to two decimal places) and inclusive fees are supported.

The admin finance preview endpoint (`POST /api/admin-management/assignments/calculate-finance`) returns the authoritative breakdown. Auto Calculate copies the suggested margin (base tuition fee minus tutor payout) into the editable commission field only when clicked. Subsequent fee changes do not overwrite that value. Commission remains optional and does not increase the parent total or reduce the entered tutor payout automatically.

Saving tuition start details or reassigning an active tuition recalculates the breakdown in the backend finance service using integer paise. It rejects invalid precision, negative amounts, overflowing totals and payout exceeding the base fee. Saved snapshots appear in the admin profile and parent portal; tutor payout and commission remain private from parents. Historical assignments retain their snapshots after reassignment.

### Teacher suspension and student links

The teacher list includes `activeStudents` (profile ID, public student ID, name and assignment ID). Links use `/admin/students?studentId=<profile-id>` to show the exact student's row, with `reassign=1` opening the existing tutor-change form.

Teacher suspension, return to pending review, profile edits and teacher portal-access suspension/revocation return HTTP 409 with code `TEACHER_HAS_ACTIVE_STUDENTS` while any active assignments remain. These checks run inside the write transaction while holding the teacher row lock, so concurrent new assignments cannot bypass the restriction. Reassign every active student first, then explicitly save the status change; historical assignments do not block it. No schema migration is required for this change.

### Financial Management

The admin sidebar links to `/admin/finance`. All `/api/finance` endpoints require the existing admin session. This module records payments and payouts made outside the app; it has no payment gateway or money-transfer action.

Run `npm run db:migrate` to apply migration 006 before deploying the module. It creates new ledger tables and does not turn old assignments into issued bills or invent historical payments. Start by opening a student's ledger, reviewing Billing Setup, creating a draft bill, and issuing it after review.

- Billing defaults to calendar months, due day 25, and proportional calendar-day fees for partial periods. Anniversary cycles, custom due dates, manual agreed amounts/session totals and approved-hour billing are supported. The due date and service period are separate. Missing last-teaching dates on ended assignments must be supplied explicitly.
- Student/teacher names, public IDs, service period, GST, fees and tutor payable are saved on each bill. Later assignment edits do not rewrite bill history. Overlapping non-void teaching periods for the same student are blocked, including across teacher changes. If a teacher changes after a whole-period bill was issued, review/reverse its recorded entries and void/recreate the affected bill as separate teaching periods.
- Draft and void bills do not contribute to receivables or payables. An issued bill accepts multiple receipts. A receipt can pay oldest outstanding bills or one selected bill; excess money stays as advance. The student ledger can apply previously unallocated advances. Old debt is not copied into new bills.
- Payouts are independent records against an issued bill's saved tutor payable. They cannot exceed the remaining payable. Commission is not silently deducted again from payout. Payment dates record actual received/paid dates; future dates are rejected. Cheques should only be recorded once cleared.
- Credits/debits preserve the original bill, apply its saved GST rate and require a reason. Credits cannot exceed the unpaid balance. Tutor payable is not changed by a student credit/debit. Recorded receipt/payout corrections use reasoned reversals; originals remain in transaction history. This is a bookkeeping reversal, not a bank refund.
- Every write records the admin identity. New monetary entries use idempotency keys and payload hashes; retries cannot duplicate payments. Student row locks serialize allocation, adjustments and payouts. Finance writes use READ COMMITTED after acquiring the lock; ledger/overview reads use consistent read transactions.
- Overview monthly billing and platform margin use the bill's teaching-period month; monthly collections/payouts use actual payment dates. Outstanding, overdue, advance and pending-payout cards cover all periods. Adjustments affect the bill's reporting period. Platform margin means base billed tuition less saved tutor payable, before GST and operating expenses; collections are not labelled revenue.

Validation: `npm test`, `npm run test:workflows`, and `npm run test:finance`. The last two explicitly use the configured local test database and remove generated fixtures. Financial documents are operational records; no statutory tax-invoice or tax-return filing is automated.

Financial corrections: fee-history and payment-history rows expose Edit/Delete.
PATCH `/api/finance/bills/:id` corrects base tuition, saved-rate GST, tutor payable and due date by atomically voiding the original and inserting a replacement. Active receipt allocations, payouts or adjustments block fee replacement; use credit/debit for adjusted bills. PATCH `/api/finance/transactions/:kind/:id` reverses the original and inserts a corrected payment in one transaction; corrected receipts allocate to oldest pending fees and retain excess as advance. Reasons and idempotency keys are required. UI Delete uses existing void/reverse routes, preserves audit history and recalculates balances; it does not delete student/teacher profiles or initiate a refund.

Rejected is a review outcome, not a portal suspension: teachers who already have an active account and password can continue signing in after rejection, and existing assignments remain active. New tutor assignments still require verified status. A teacher who never activated a portal account does not gain credentials automatically when rejected. Suspension/revocation blocks login and requires all active students to be reassigned first.
