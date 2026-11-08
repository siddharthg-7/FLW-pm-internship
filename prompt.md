We are moving from Phase 5.4B (Architecture Specification) to Phase 5.4C (Actual Foundation Implementation).

The architecture document has been committed:

- Commit: `a8e5df9`
- Message: `docs: finalize Phase 5.4B architecture specification and security foundation`

**IMPORTANT: I am authorizing actual implementation, not another planning or documentation-only exercise.**

Your responsibility is to implement the architecture in the repository, install the required dependencies, create the database schemas and migrations, implement authentication and authorization, run tests, fix failures, and produce working functionality.

Do not finish by merely proposing files or generating another roadmap.

## PHASE 0 — Inspect Before Modifying

Read:
- `docs/PHASE_5_4B_ARCHITECTURE.md`
- `prompt.md`
- `master-instrcution.md`
- `package.json`
- Existing application and feature structure.

Inspect the latest Git commit and working tree.

Identify existing code that must be preserved or adapted.

Do not blindly overwrite existing components, routes, or business logic.

The architecture document is the source of truth unless you discover a technical contradiction. If you discover one, explain it and resolve it before implementing the affected component.

## PHASE 1 — Prisma 7 Database Foundation

Actually implement:

1. Install the exact Prisma dependencies specified by the approved architecture.
2. Configure Prisma 7 using the documented configuration conventions.
3. Create the SQLite schema.
4. Create the PostgreSQL schema.
5. Configure separate generated-client output directories.
6. Implement provider-specific database client entry points.
7. Implement schema parity validation.
8. Create and apply the initial SQLite migration.
9. Validate PostgreSQL migration generation and application using a local PostgreSQL instance or CI database, where available.
10. Add the appropriate database scripts to `package.json`.

Acceptance criteria:
- Prisma client generates successfully.
- SQLite migrations apply successfully.
- PostgreSQL migrations validate successfully.
- Schema parity checks pass.
- Next.js production build passes.
- SQLite native dependencies do not enter the production PostgreSQL bundle.

Do not merely write the schemas. Generate the clients and actually test them.

## PHASE 2 — Authentication and Session Implementation

Implement the custom authentication architecture documented in Phase 5.4B.

Build:

- Argon2id password hashing.
- Password validation and common-password screening.
- Registration with transactional creation of User, StudentProfile and AcademicProfile.
- Login with generic error responses.
- 256-bit cryptographically random session tokens.
- SHA-256 session-token hashing in the database.
- Secure, environment-aware cookies.
- Seven-day idle expiration and 30-day absolute expiration.
- Session validation and revocation.
- Logout.
- Password change.
- Account disablement and deletion behavior.

Respect Next.js 14 cookie restrictions. Cookie modifications must happen in supported Server Actions or Route Handlers, not Server Components.

Acceptance criteria:
- Registration creates all required records atomically.
- Failed registration leaves no partial account.
- Passwords are never stored in plaintext.
- Raw session tokens are never stored in the database.
- Expired and revoked sessions cannot authenticate.
- Logout actually invalidates the session.
- Build and tests pass.

## PHASE 3 — OTP, Email and Rate Limiting

Implement:

- HMAC-SHA-256 OTP storage.
- Server-side secret configuration and rotation.
- Six-digit zero-padded CSPRNG OTP generation.
- Five-minute expiration.
- Three-attempt limit.
- Single-use verification.
- Strict OTP purpose isolation.
- Password-reset workflow.
- Email-verification workflow if included in the approved scope.
- Distributed Upstash rate limiting for production.
- Local development rate-limiter implementation.
- EmailService abstraction and ConsoleEmailProvider.
- Production email provider integration behind the abstraction.

Acceptance criteria:
- OTPs cannot be verified across users or purposes.
- Database-only compromise does not expose recoverable OTP values.
- OTPs cannot be reused.
- Rate limits are enforced under concurrent requests.
- Email failures do not silently produce successful password resets.
- Account-enumeration protection is tested.

Do not hardcode secrets, credentials or production API keys.

## PHASE 4 — Administrator Authorization

Implement:

- Secure admin bootstrap for the configured database provider.
- No public admin role assignment.
- Middleware cookie-presence check.
- Server-side session and role validation.
- `requireAdmin()` guard.
- Independent authorization in every admin mutation.
- Admin audit logging.
- Audit history preservation when an admin account is deleted.

Acceptance criteria:
- Students cannot access admin pages.
- Students cannot invoke admin Server Actions directly.
- Public registration cannot create an administrator.
- Disabled administrators lose access.
- Admin mutations produce audit records.
- Audit records survive administrator deletion.

## PHASE 5 — Student Profile and Persistence Integration

Connect the existing student experience to actual database records.

Implement:

- Student profile retrieval.
- Student profile updates.
- Academic profile updates.
- Skills and interests persistence.
- Work preferences persistence.
- Saved internships.
- Database-backed student data.

Preserve the existing recommendation engine and its deterministic scoring behavior.

Do not reintroduce hardcoded mock student data as production behavior.

Do not introduce an ATS or in-platform application tracking. Applying must continue to redirect to the external application destination.

## PHASE 6 — Integration, Security and Production Validation

Run actual validation:

- `pnpm install`
- Prisma generation for both providers.
- SQLite migration.
- PostgreSQL migration validation.
- Schema parity checks.
- TypeScript checks.
- ESLint.
- Unit tests.
- Authentication integration tests.
- Authorization tests.
- OTP security tests.
- Session lifecycle tests.
- Student profile persistence tests.
- Production build.

Add automated tests for important failure cases, not only successful workflows.

Fix failures rather than suppressing them.

Do not reintroduce:
- `typescript.ignoreBuildErrors`
- `eslint.ignoreDuringBuilds`
- `any` used to silence errors without justification.
- Mock authentication in production.
- Fake admin metrics.
- Hardcoded production credentials.
- Unverified listings marked as verified.

## EXECUTION RULES

1. Execute stages sequentially. Do not skip a stage because its documentation exists.
2. Do not stop after producing an implementation plan.
3. Modify actual application files and dependencies where required.
4. Run the relevant tests after each stage.
5. Fix discovered failures before proceeding.
6. Do not claim PostgreSQL, Vercel, or production compatibility without actually testing the relevant behavior.
7. If a genuine technical blocker occurs, stop that affected stage, show the exact error, investigate it, and report the blocker. Do not fabricate successful results.
8. Do not change unrelated UI or redesign the product.
9. Do not add unnecessary abstractions or microservices.
10. Keep the architecture a modular monolith.
11. Preserve existing functionality wherever possible.
12. Create meaningful Git commits after successfully completed stages. Never create commits merely to increase contribution activity.

## FINAL DELIVERABLE

At completion, provide:

1. Implemented files and their responsibilities.
2. Dependencies installed and versions.
3. Database schema and migration status for both providers.
4. Authentication and authorization functionality implemented.
5. Student persistence functionality implemented.
6. Tests actually executed, with exact pass/fail counts.
7. Production build result.
8. Known limitations and external credentials still required.
9. Git commits created.
10. Remaining work, if any.

Clearly distinguish:
- Implemented and tested.
- Implemented but not tested.
- Blocked by external infrastructure.
- Not implemented.

**FINAL INSTRUCTION: Do the engineering work. Do not return another architecture proposal or implementation plan in place of working code.**