Continue development of the FLW PM Internship Discovery Platform.

Repository:
`C:\project-self-1\FLW-pm-internship`

Latest commit:
`e0805e8` — Phase 5.6A E2E Testing and Integration Hardening.

### OBJECTIVE

Implement Phase 5.6B: Production PostgreSQL Provisioning & Infrastructure Setup.

The application currently uses SQLite for local development and has a PostgreSQL Prisma schema. The objective is to prepare the application for a real managed PostgreSQL production environment and verify actual runtime compatibility.

Do not merely create a plan or documentation. Implement the required code, configuration, scripts, tests, and infrastructure preparation.

### 1. Audit the existing implementation

Inspect:
- Prisma SQLite and PostgreSQL schemas.
- Prisma client initialization.
- Database connection configuration.
- Existing migration scripts.
- Environment variable validation.
- Authentication and session persistence.
- Database-dependent Server Actions.
- Deployment configuration.
- Existing architecture documentation.

Identify SQLite-specific assumptions that could break under PostgreSQL.

Preserve the existing application architecture and UI.

### 2. PostgreSQL production configuration

Implement:

- Production PostgreSQL connection configuration.
- Correct Prisma adapter/client setup for the installed Prisma 7 version.
- Environment validation for database configuration.
- Fail-fast behavior when production configuration is incomplete.
- Safe connection pooling configuration.
- Appropriate handling of connection timeouts and database errors.

Requirements:
- SQLite remains the local development database.
- PostgreSQL is mandatory for production.
- Never silently fall back to SQLite in production.
- Never expose database credentials to client-side code.
- Never commit secrets or production connection strings.

### 3. Database migrations

Implement a reliable production migration workflow.

Requirements:
- Use Prisma's production-safe migration deployment workflow.
- Ensure migrations are reproducible.
- Validate foreign keys, unique constraints, indexes, and relations.
- Preserve existing data model semantics.
- Check enum compatibility and database-specific behavior.
- Ensure migrations do not depend on SQLite-only functionality.

Do not reset or destroy an existing production database.

### 4. PostgreSQL compatibility testing

Do not treat schema parity as runtime compatibility.

If a PostgreSQL test database is available through environment configuration:

- Connect to the actual PostgreSQL database.
- Apply migrations.
- Run integration tests.
- Test registration and login.
- Test session creation and invalidation.
- Test internship creation and retrieval.
- Test search and filtering.
- Test bookmarking.
- Test admin authorization.
- Test verification and audit logging.
- Test transactions and concurrent operations where relevant.

If no PostgreSQL credentials are available, create the required test infrastructure and clearly report that live PostgreSQL validation remains pending.

Never invent a successful database connection.

### 5. Production infrastructure preparation

Prepare the repository for deployment using a managed PostgreSQL provider.

Inspect the existing deployment configuration before changing it.

Implement:
- Production environment variable documentation.
- Database migration deployment instructions.
- Health-check endpoint or equivalent database readiness check.
- Safe startup behavior when the database is unavailable.
- Production logging without exposing secrets.
- Database backup and recovery guidance.
- Connection pooling guidance.

Do not provision a paid resource or create an external account without authorization.

Do not commit credentials.

### 6. Security review

Verify:
- Database credentials are server-only.
- Production cannot use SQLite.
- Connection strings are not logged.
- Database errors do not expose sensitive internals.
- Migrations cannot accidentally reset production data.
- Session and authentication behavior remains correct with PostgreSQL.
- No development-only bypasses are enabled in production.

Also confirm whether the previously exposed data.gov.in API key has been rotated or revoked. If this cannot be verified, report it as an outstanding security action.

### 7. Tests and quality gates

Run:

- `pnpm test`
- `pnpm test:e2e`
- `pnpm tsc --noEmit`
- `pnpm next lint`
- `pnpm db:verify:parity`
- `pnpm next build`

Additionally, run actual PostgreSQL integration tests if a test database is available.

Fix regressions introduced by this phase.

Do not weaken or delete existing tests to obtain a passing result.

### 8. Documentation

Create:

`docs/PHASE_5_6B_POSTGRESQL_INFRASTRUCTURE_REPORT.md`

Include:
- Architecture changes.
- Database configuration.
- Migration workflow.
- PostgreSQL compatibility findings.
- Infrastructure preparation.
- Security findings.
- Commands executed and actual results.
- Outstanding production requirements.
- Exact deployment steps.

Clearly classify each item as:
1. Implemented and tested.
2. Implemented but not runtime-verified.
3. Blocked by missing credentials or external provisioning.
4. Production blocker.

### 9. Git discipline

- Review all changes.
- Ensure no secrets, local databases, test artifacts, or generated files are committed.
- Commit with:

`feat(infrastructure): prepare production PostgreSQL deployment`

- Push to `origin/main`.
- Verify the pushed commit.

### IMPORTANT

Do not claim production readiness merely because the PostgreSQL schema exists.

A successful SQLite test suite does not establish PostgreSQL compatibility.

If no real PostgreSQL database is available, finish all work that can be completed locally and explicitly identify live PostgreSQL validation as pending.

Do not stop after writing documentation. Implement the actual configuration, migration workflow, health checks, and tests.