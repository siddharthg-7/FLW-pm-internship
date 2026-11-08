# Phase 5.4D.1 — OTP Attempt Counter Concurrency Correction

## Objective

Review and fix the remaining OTP failed-attempt concurrency issue identified during review of Phase 5.4D.

Do not begin Phase 5.5 until this correction is implemented and tested.

### 1. Fix Atomic Failed-Attempt Increment

Inspect `features/security/lib/otp.ts`.

The existing implementation reads `freshRecord.attempts`, calculates `attempts + 1`, and writes the calculated value.

This can cause lost updates under concurrent requests.

Replace it with a database-level atomic increment using Prisma's increment operation and conditional `updateMany` constraints.

Requirements:

- OTP must not be consumed.
- OTP must not be revoked.
- OTP must not be expired.
- Attempt count must be below the configured maximum.
- Increment must happen atomically.
- OTP must become revoked when the maximum is reached.

### 2. Harden Successful OTP Consumption

Review the existing Compare-And-Swap operation.

Ensure successful consumption also checks:

- `usedAt: null`
- `isRevoked: false`
- `expiresAt > now`
- `attempts < MAX_VERIFICATION_ATTEMPTS`

Exactly one concurrent successful verification must be possible.

### 3. Test Concurrent Scenarios

Add regression tests for:

1. Three simultaneous incorrect OTP attempts.
2. Concurrent incorrect attempts starting from an existing attempt count.
3. A correct OTP request racing with an incorrect OTP request.
4. A correct OTP request racing with another correct OTP request.
5. An expired OTP racing with a verification request.
6. An OTP reaching its maximum attempts while another request tries to consume it.

Verify the actual final database state, not just returned responses.

Run tests against the local SQLite database. If possible, also test the relevant transaction behavior against PostgreSQL.

### 4. Validation

Run:

- `pnpm test`
- `pnpm tsc --noEmit`
- `pnpm next lint`
- `pnpm build`
- `pnpm db:verify:parity`

Fix all failures.

### 5. Documentation and Git

Update `docs/PHASE_5_4D_SECURITY_AUDIT.md`.

Record:
- The lost-update concurrency issue.
- The correction.
- The new regression tests.
- Exact final test counts.
- Any remaining database-specific limitations.

Create a meaningful commit and push it to `origin/main`.

Do not claim PostgreSQL concurrency verification unless it was actually executed against PostgreSQL.

Do not stop after writing a plan. Implement, test, fix, document, commit, and push.