# TeachMe Java backend

This Maven reactor is the Spring Boot backend for TeachMe, built with Spring Boot 3 and Java 21. It contains an API gateway, shared platform contracts, independent Auth, Education, and Sessions services, a historical-state importer, three isolated PostgreSQL databases, and RabbitMQ for service messaging. Education includes the school, assessment, assignment, community, library, bulletin, dashboard, collaboration, notification, and audit APIs.

## Run locally with Docker Compose

Prerequisites: Docker Engine, the Docker Compose v2 plugin, Node.js, and npm (the root launcher also starts Vite). The host does not need Java or Maven when using Compose.

```bash
./dev-java.sh
```

Run the command from the repository root.

Before starting, create `apps/backend-java/.env` with the required database names, users and passwords (`AUTH_DB_*`, `EDUCATION_DB_*`, `SESSIONS_DB_*`), `RABBITMQ_USER`, `RABBITMQ_PASSWORD`, `JWT_SECRET`, `INTERNAL_SERVICE_TOKEN`, `BULLETIN_ENCRYPTION_KEY`, and `CALENDAR_TOKEN_ENCRYPTION_KEY`. There is no Java `.env.example` in this checkout; Compose reports any missing required variable. Use unique local secrets and never commit `.env`.

The frontend is at `http://localhost:5173` and the gateway at `http://localhost:8080`. Auth paths (`/api/auth/**`) go to Auth, session paths (`/api/sessions/**`) go to Sessions, and other `/api/**` paths go to Education. Swagger UI is at `http://localhost:8080/swagger-ui.html`; readiness is exposed at `/actuator/health/readiness`. Only the gateway is published on the host. `Ctrl+C` stops the services while retaining database volumes. The root launcher uses the Compose project name `teachme-java-dev` by default; changing it creates a separate set of volumes.

For backend-only operation after creating the environment file, run `docker compose --env-file .env up --build -d` from `apps/backend-java`; inspect the stack with `docker compose --env-file .env ps` and stop it with `docker compose --env-file .env down`. Add `--volumes` only if you intentionally want to delete that project's local database data.

## Build without Compose

With JDK 21 and Maven 3.9 or later installed:

```bash
cd apps/backend-java
mvn -f pom.xml verify
```

Each application requires its own PostgreSQL database and RabbitMQ connection. Configure them with `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD`, `SPRING_RABBITMQ_*`, `JWT_SECRET`, and `INTERNAL_SERVICE_TOKEN` environment variables before starting individual modules.

## Historical state import

The importer reads either a JSON snapshot of the legacy `teachme_state.payload` or a JSON export of the old local file store. First pause writes to the old backend and take a backup, then export its state, for example with `psql "$DATABASE_URL" -XAt -c "SELECT payload::text FROM teachme_state WHERE id = 1" > teachme-state.json`. Set `LEGACY_STATE_FILE` to that file and `LEGACY_UPLOADS_DIR` to the old backend's `STORAGE_LOCAL_DIR` if local uploads exist.

Start the Java services so Flyway creates the target schemas, then run a no-write validation (the default):

```bash
docker compose --env-file .env --profile migration run --rm historical-importer
```

Only after reviewing the summary and ensuring the new databases are backed up, apply the additive, conflict-safe import:

```bash
docker compose --env-file .env --profile migration run --rm historical-importer --apply
```

Set `LEGACY_BULLETIN_ENCRYPTION_KEY` to the old Base64 AES key when it differs from the legacy development default; imported bulletin text and available attachments are rechiffred with `BULLETIN_ENCRYPTION_KEY`. Legacy user IDs are mapped deterministically to UUIDs, including IDs prefixed with `usr-`; password hashes are not imported because the new Auth service uses Google OAuth. Local resource uploads are copied when present, and missing local or Google Drive content keeps its metadata/reference but cannot be downloaded until that content is separately recovered.

## Google OAuth configuration

Set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in `.env` using a Google OAuth web client and enable the Google Calendar API. For local sign-in, add `http://localhost:5173` as an authorized JavaScript origin and register `http://localhost:8080/api/auth/oauth2/callback/google` as an authorized redirect URI. Calendar uses a separate callback, `http://localhost:8080/api/sessions/calendar/callback`, which must also be registered. In deployment, set `GOOGLE_REDIRECT_URI` to the exact public HTTPS gateway callback and `PUBLIC_API_BASE_URL` to the public API origin for Calendar. Google sign-in requests only `openid`, `email` and `profile`. The first verified Google login for `INITIAL_ADMIN_EMAIL` (defaults to `randriasolofo770@gmail.com`) creates the initial active `SUPERADMIN`, only when no superadmin already exists; configure a different address through the environment if needed. There is no separate admin password. An organizer separately connects Calendar through `/api/sessions/calendar/connect`, granting the minimum `calendar.events` scope before sessions can be scheduled. A Meet URL is returned only after Google Calendar supplies a video entry point.

## Deployment security

Create `.env` only for local development and keep it out of version control. For deployment, supply database, broker, JWT, internal-service, Calendar and bulletin encryption secrets through the platform's secret manager; use at least 32 random bytes for `JWT_SECRET` and `INTERNAL_SERVICE_TOKEN`, provide Base64-encoded 32-byte encryption keys, set `SECURE_COOKIES=true`, and configure an explicit `CORS_ALLOWED_ORIGINS` list. Do not reuse local credentials in a deployed environment. The Compose file intentionally does not publish database or broker ports, and no credentials are copied into application images.