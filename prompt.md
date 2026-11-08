# Phase 5.4D — Independent Backend and Security Audit

## Objective

Independently audit the actual Phase 5.4C implementation before beginning Phase 5.5 UI integration.

This is an execution task, not a documentation-only task.

Do not assume the implementation is correct because:
- 84 tests passed.
- TypeScript passed.
- ESLint passed.
- The production build succeeded.
- The implementation report says all stages are complete.

Inspect the actual source code and verify behavior.

## Stage 1 — Repository Inspection

1. Inspect the latest commit and working tree.
2. Review all Phase 5.4C source files.
3. Read `docs/PHASE_5_4B_ARCHITECTURE.md`.
4. Compare the implementation against the approved architecture.
5. Identify incomplete, inconsistent, or incorrectly implemented requirements.

Do not modify code until the initial audit findings are recorded.

## Stage 2 — Authentication Security Review

Inspect and test:

- Argon2id configuration and password verification.
- Password policy and breached-password screening.
- Registration transaction integrity.
- Login account-enumeration resistance.
- Session token generation and database hashing.
- Session expiration and sliding-window behavior.
- Absolute session expiration.
- Logout and session revocation.
- Password-change session invalidation.
- Password-reset session invalidation.
- Cookie security attributes.
- Cookie behavior in Next.js 14 Server Actions and Server Components.
- Concurrent session operations.

Test direct requests and failure scenarios, not only successful flows.

## Stage 3 — OTP and Rate-Limiting Review

Verify:

- OTP generation uses cryptographically secure randomness.
- Leading zeroes are preserved.
- OTP storage uses keyed HMAC, not plaintext.
- OTP expiry and attempt limits are enforced.
- OTPs cannot be reused.
- Two concurrent verification requests cannot both consume the same OTP.
- OTP purposes cannot be mixed.
- Previous HMAC key rotation works correctly.
- Resend cooldown cannot be bypassed.
- IP and account rate limits work independently.
- Production rate limiting uses distributed infrastructure.
- Missing production Redis configuration cannot silently downgrade security to process-local memory.

Fix any vulnerabilities discovered.

## Stage 4 — Authorization and Data Ownership

Test:

- Unauthenticated access to admin routes.
- Student access to admin routes.
- Deactivated administrator access.
- Direct invocation of admin Server Actions.
- Direct invocation of student Server Actions.
- Student A attempting to read Student B's profile.
- Student A attempting to modify Student B's academic information.
- Student A attempting to manipulate Student B's saved internships.
- Public registration attempting to assign ADMIN privileges.
- Admin deletion and audit-log preservation.
- Bootstrap behavior when an administrator already exists.

Every sensitive server-side operation must enforce authorization independently.

Fix any vulnerabilities discovered.

## Stage 5 — Database and Migration Review

Verify:

- SQLite and PostgreSQL schema equivalence.
- Foreign-key behavior.
- Cascading deletes.
- Unique constraints.
- Transaction rollback.
- Concurrent writes.
- Database connection lifecycle.
- Connection pooling behavior.
- Migration reproducibility.
- Seed idempotency.
- Seed provenance accuracy.

Do not claim PostgreSQL production readiness without executing migrations and integration tests against an actual PostgreSQL database.

## Stage 6 — Functional Integration Tests

Test complete backend workflows:

1. Student registration.
2. Student login.
3. Profile retrieval.
4. Profile updates.
5. Academic profile updates.
6. Skills and interests updates.
7. Preference updates.
8. Save an internship.
9. Retrieve saved internships.
10. Remove a saved internship.
11. Recommendation retrieval.
12. Logout.
13. Password-reset request and verification.
14. Admin bootstrap.
15. Admin listing creation.
16. Admin listing verification.
17. Admin listing archival.
18. Audit-log persistence.

Use isolated test data and clean up after execution.

## Stage 7 — Fix and Validate

Do not stop after identifying problems.

Actually fix confirmed defects.

Then run:

- `pnpm test`
- `pnpm tsc --noEmit`
- `pnpm next lint`
- `pnpm build`
- `pnpm db:verify:parity`
- Database integration tests.

Add tests for every security defect discovered.

## Stage 8 — Documentation and Git

Create:

`docs/PHASE_5_4D_SECURITY_AUDIT.md`

Include:
- Files inspected.
- Security findings.
- Severity of each finding.
- Reproduction steps.
- Actual code changes.
- Tests added.
- Test results.
- Remaining risks.
- External infrastructure not tested.

Commit meaningful changes only after validation.

Push successful commits to `origin/main`.

Do not create fake commits or claim untested functionality.

## Final Report

Clearly separate:

1. Verified and tested.
2. Implemented but not tested against live infrastructure.
3. Fixed during this audit.
4. Remaining vulnerabilities or limitations.
5. Not implemented.
6. Exact test counts and command results.
7. Commit hashes and push status.

The objective is to establish whether the backend is safe and reliable enough to support Phase 5.5.