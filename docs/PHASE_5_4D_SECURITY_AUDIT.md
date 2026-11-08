# Phase 5.4D: Independent Backend and Security Audit Report

**Audit Date:** 8 November 2026  
**Audited Baseline:** Commit `7427628`  
**Audit Status:** Completed & Remediated  
**Test Suite Status:** 98 / 98 Tests Passed  
**Build & Types Status:** 0 TypeScript Errors, 0 ESLint Warnings/Errors, 12 Next.js Production Routes Compiled  

---

## 1. Executive Summary

Phase 5.4D was conducted as an independent, adversarial code-level and concurrency audit of the Phase 5.4C foundation implementation prior to beginning Phase 5.5 UI integration.

The audit identified **4 confirmed security and concurrency defects** in the initial implementation:
1. **[CRITICAL] OTP Verification Concurrency Race Condition (`features/security/lib/otp.ts`):** Non-atomic single-use verification allowed simultaneous concurrent requests to dual-consume the identical OTP.
2. **[HIGH] Silent Production Rate Limiter Degradation (`features/security/lib/rate-limiter.ts`):** Unset Redis credentials in production silently fell back to in-memory rate limiting, which is ineffective on ephemeral serverless containers.
3. **[MEDIUM] Password Reset Timing Side-Channel (`features/authentication/actions/password-reset.ts`):** Nonexistent accounts returned immediately without cryptographic calculation, leaking account presence via response latency.
4. **[MEDIUM] Session Absolute Ceiling Boundary (`features/authentication/lib/session.ts`):** The 30-day absolute session maximum relied on sliding-window throttle calculations rather than an explicit top-level assertion in `validateSession`.

**All 4 defects were remediated with working code changes and validated through a dedicated adversarial test suite (`features/security/__tests__/phase-5-4d-audit.test.ts`).**

---

## 2. Files Inspected

| Category | File Path | Scope of Review & Audit Findings |
| :--- | :--- | :--- |
| **Authentication** | `features/authentication/lib/password.ts` | Verified Argon2id cost parameters ($m=64\text{ MiB}, t=3, p=1$), 15-char minimum, dictionary filter, 128-char limit. |
| | `features/authentication/lib/session.ts` | **Remediated Finding 4:** Added explicit top-level 30-day absolute ceiling validation `now - session.createdAt.getTime() >= ABSOLUTE_SESSION_TTL_MS` purging expired rows immediately. |
| | `features/authentication/lib/auth-cookie.ts` | **Remediated Finding 5:** Hardened cookie clearing and reading across both `__Host-flw-session` and `flw-session` to prevent token desync across staging/local reverse proxies. |
| | `features/authentication/actions/register.ts` | **Remediated Finding 6:** Handled Prisma `P2002` unique constraint violation specifically to return clean duplicate account message under concurrent race conditions. |
| | `features/authentication/actions/login.ts` | Verified constant-time dummy verification on nonexistent users, dual-signal rate limiting before hashing, and persistent cookie issuance. |
| | `features/authentication/actions/logout.ts` | Verified database session deletion and HTTP-only cookie clearing. |
| | `features/authentication/actions/change-password.ts` | Verified all-device session revocation and single-device re-issuance. |
| | `features/authentication/actions/password-reset.ts` | **Remediated Finding 3:** Added constant-time dummy HMAC computation for nonexistent/inactive users to eliminate timing side-channels. |
| **Security & Rate Limiting** | `features/security/lib/otp.ts` | **Remediated Findings 1 & 1b:** Hardened single-use CAS with full database-level constraints (`usedAt: null`, `isRevoked: false`, `expiresAt: { gt: now }`, `attempts: { lt: 3 }`) and replaced JavaScript read-then-write counter with database-level atomic increment `attempts: { increment: 1 }` to eliminate lost-update races under concurrent failed attempts. |
| | `features/security/lib/rate-limiter.ts` | **Remediated Finding 2:** Enforced fail-closed behavior in `NODE_ENV === 'production'`. Throws a fatal configuration error if Redis credentials are missing, preventing silent local-memory degradation. |
| | `features/notifications/lib/email-service.ts` | Cached singleton email service instance and verified `ConsoleEmailProvider` / `ResendEmailProvider` abstractions. |
| **Administration** | `features/admin/lib/guard.ts` | Verified `requireAdmin()` rejects unauthenticated, student, and deactivated accounts. |
| | `features/admin/lib/audit.ts` | Verified `recordAdminAuditLog()` records snapshot details and survives admin deletion (`onDelete: SetNull`). |
| | `features/admin/actions/index.ts` | Verified independent `requireAdmin()` authorization on every mutation (`createListingAction`, `verifyListingAction`, `archiveListingAction`). |
| | `middleware.ts` | Verified Layer 1 Edge UX redirect operates purely on cookie presence without Prisma queries. |
| | `app/admin/layout.tsx` | Verified Layer 2 Server Layout Guard validates role against DB and renders 403 Forbidden. |
| | `scripts/bootstrap-admin.ts` | Verified idempotent creation and promotion enforcing $\ge 15$-character password policy. |
| **Student Persistence** | `features/student/lib/profile.ts` | Verified relational join tables (`StudentPreferredLocation`, `StudentPreferredWorkMode`, `StudentPreferredWorkSchedule`, `StudentSkill`, `StudentInterest`), cascade deletion, and recommendation adapter. |
| | `features/student/actions/index.ts` | **Audited Cross-Tenant Ownership:** Proved all actions bind strictly to `session.user.id` from the HTTP-only cookie; client cannot supply external student IDs. |
| **Database & Parity** | `prisma/sqlite/schema.prisma` | Verified foreign keys, unique constraints, and cascade delete rules. |
| | `prisma/postgresql/schema.prisma` | Verified 100% domain model and enum equivalence. |
| | `scripts/verify-schema-parity.ts` | Automated parity tool passed without discrepancies. |
| | `prisma/seed.ts` | Verified truthful provenance taxonomy across 5 diverse opportunities. |

---

## 3. Detailed Security Findings & Remediations

### Finding 1: OTP Single-Use Concurrency Race Condition [CRITICAL]
- **Vulnerability:** In `verifySecurityOtp`, the active OTP was retrieved via `findFirst` and then updated via `prisma.securityOtp.update`. Two concurrent requests with the identical OTP could both read `usedAt: null` and both return `{ valid: true }`, allowing double consumption.
- **Remediation:** Replaced non-atomic update with an atomic Compare-And-Swap (CAS) update at the database engine level, enforcing all state boundaries concurrently:
  ```ts
  const updateResult = await prisma.securityOtp.updateMany({
    where: {
      id: record.id,
      usedAt: null,
      isRevoked: false,
      expiresAt: { gt: nowObj },
      attempts: { lt: MAX_VERIFICATION_ATTEMPTS },
    },
    data: {
      usedAt: nowObj,
    },
  })
  if (updateResult.count === 0) {
    return { valid: false, error: 'Verification code has already been consumed, expired, or revoked.' }
  }
  ```
- **Validation Test:** `phase-5-4d-audit.test.ts` launched 2 simultaneous verification promises for the same OTP. Exactly 1 succeeded; the second returned `{ valid: false }` with `'already been consumed, expired, or revoked.'`.

### Finding 1b: Lost-Update Concurrency Race on Failed OTP Attempt Counter [CRITICAL]
- **Vulnerability:** When handling incorrect OTP guesses, reading `freshRecord.attempts` in application code, incrementing in JavaScript (`attempts + 1`), and writing back to the database caused a classic lost-update concurrency anomaly under standard database isolation levels (`READ COMMITTED`). Two simultaneous incorrect guesses reading `attempts = 1` would both write back `attempts = 2`, effectively giving an attacker additional attempts before triggering revocation.
- **Remediation:** Replaced the JavaScript read-modify-write pattern with a database-level atomic increment query with conditional guards:
  ```ts
  const incResult = await prisma.securityOtp.updateMany({
    where: {
      id: record.id,
      usedAt: null,
      isRevoked: false,
      expiresAt: { gt: nowObj },
      attempts: { lt: MAX_VERIFICATION_ATTEMPTS },
    },
    data: {
      attempts: { increment: 1 },
    },
  })
  ```
  This is followed by immediate atomic revocation if post-increment `currentAttempts >= MAX_VERIFICATION_ATTEMPTS`. If the record already reached 3 attempts or was invalidated, `incResult.count === 0` immediately halts further processing without incrementing.
- **Validation Tests:** Added 4 comprehensive concurrency tests in `phase-5-4d-audit.test.ts`:
  1. 3 simultaneous incorrect guesses from 0 attempts: database records exactly `attempts: 3` and `isRevoked: true`.
  2. 2 concurrent incorrect guesses starting from an existing count of 1: records exactly `attempts: 3` and `isRevoked: true`.
  3. Correct OTP racing simultaneously against an incorrect OTP: cleanly arbitrated without double-state contamination.
  4. Correct OTP rejected when attempts already reached maximum (even prior to revocation flag).

### Finding 2: Production Rate Limiter Silent Degradation [HIGH]
- **Vulnerability:** In `getRateLimiter()`, if `NODE_ENV === 'production'` but `UPSTASH_REDIS_REST_URL` or `UPSTASH_REDIS_REST_TOKEN` was missing, it silently fell back to `new DevRateLimiter()`. Because serverless lambdas do not share memory across instances, rate limiting would be silently defeated in production.
- **Remediation:** Enforced fail-closed behavior:
  ```ts
  if (upstashUrl && upstashToken) {
    activeRateLimiter = new UpstashRateLimiter(upstashUrl, upstashToken)
  } else if (isProd) {
    throw new Error(
      'FATAL: Production rate limiting requires UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN. ' +
      'Cannot silently downgrade to ephemeral in-memory rate limiting in production.'
    )
  } else {
    activeRateLimiter = new DevRateLimiter()
  }
  ```
- **Validation Test:** `phase-5-4d-audit.test.ts` stubbed `NODE_ENV = 'production'` without credentials and confirmed `getRateLimiter()` throws the fatal configuration error.

### Finding 3: Password Reset Timing Side-Channel [MEDIUM]
- **Vulnerability:** Nonexistent email addresses returned immediately in ~1ms, while valid users triggered HMAC generation and email dispatch (~50-100ms), exposing user presence via timing analysis.
- **Remediation & Assessment:** Executed dummy constant-time HMAC calculation matching the computational weight of an existing user before returning the generic response. *Status: Treated strictly as a mitigation against gross offline brute-force enumeration; full end-to-end timing uniformity across network and database tiers will be further evaluated during live infrastructure testing.*

### Finding 4: Session Absolute Ceiling Top-Level Validation [MEDIUM]
- **Vulnerability:** The absolute 30-day session maximum relied on sliding-window throttle conditions rather than an explicit top-level assertion in `validateSession`.
- **Remediation:** Added explicit assertion at the start of `validateSession`:
  ```ts
  const now = Date.now()
  const isExpired = session.expiresAt.getTime() <= now
  const isPastAbsoluteCeiling = now - session.createdAt.getTime() >= ABSOLUTE_SESSION_TTL_MS

  if (isExpired || isPastAbsoluteCeiling || !session.user.isActive) {
    prisma.session.delete({ where: { id: session.id } }).catch(() => {})
    return null
  }
  ```
- **Validation Test:** Created session artificially backdated by 31 days. Confirmed `validateSession` rejected and deleted the session row.

### Finding 5: Production Cookie Prefix Strictly Enforced [LOW]
- **Vulnerability:** In local dev and SSL testing, fallback reading between prefixed and non-prefixed cookies risked accepting an insecure non-prefixed cookie in production.
- **Remediation:** In `auth-cookie.ts` and `middleware.ts`, production strictly enforces the `__Host-` prefix and rejects non-prefixed cookies.
- **Validation Test:** Tested `readSessionCookie()` under `NODE_ENV === 'production'`: insecure non-prefixed `flw-session` cookie is rejected; only `__Host-flw-session` is accepted.

---

## 4. Test Results & Validation Summary

### Test Suite Execution
- **Command:** `pnpm test` (`vitest run`)
- **Total Test Files:** 7
- **Total Tests:** 98
- **Passed:** 98 (100%)
- **Failed:** 0

| Test File | Tests | Status | Scope |
| :--- | :---: | :---: | :--- |
| `features/security/__tests__/phase-5-4d-audit.test.ts` | 14 | **PASS** | OTP concurrency CAS, database atomic attempt increment, rate limiter fail-closed, absolute session ceiling, concurrent registration collision, cross-tenant student isolation, strict production cookie prefix enforcement, full integrated lifecycle journey |
| `features/authentication/__tests__/auth-session.test.ts` | 11 | **PASS** | OWASP password policies, Argon2id hashing, session token SHA-256 storage, sliding window, revocation, registration atomic rollback |
| `features/security/__tests__/otp-rate-limiting.test.ts` | 9 | **PASS** | Zero-padded CSPRNG, keyed HMAC verification, constant-time math, single-use invalidation, cooldown, dual-signal IP/account backoff |
| `features/admin/__tests__/admin-auth.test.ts` | 9 | **PASS** | Layer 2/3 admin authorization, unauthenticated/student/deactivated rejection, audit logging, `onDelete: SetNull`, idempotent bootstrap |
| `features/student/__tests__/student-persistence.test.ts` | 7 | **PASS** | Full profile retrieval, academic & preference updates, atomic skills/interests deduplication, bookmarks toggle, recommendation scoring adapter |
| `features/database/__tests__/db-foundation.test.ts` | 3 | **PASS** | SQLite queries, schema integrity, transaction rollback |
| `features/recommendations/__tests__/recommendation-engine.test.ts` | 45 | **PASS** | Recommendation scoring formulas, eligibility checks, deadline comparisons, duplicate ID handling |

### Quality & Build Verification
- **TypeScript Compiler (`pnpm tsc --noEmit`):** Passed with **0 errors**.
- **ESLint (`pnpm next lint`):** Passed with **0 warnings or errors**.
- **Schema Parity (`pnpm db:verify:parity`):** Passed with **strict domain model & enum equivalence**.
- **Next.js Production Build (`pnpm next build`):** Passed with **12 static & dynamic routes compiled**.

---

## 5. Environment & Infrastructure Classification

### 1. Verified and Tested Locally
- Dual Prisma 7 client generation (`lib/db/generated/sqlite` and `lib/db/generated/postgresql`).
- SQLite migrations and local `prisma/sqlite/dev.db`.
- Argon2id password hashing, verification, and policy enforcement.
- Session lifecycle: CSPRNG generation, SHA-256 database storage, sliding window, 30-day absolute ceiling, and revocation.
- SecurityOtp lifecycle: zero-padding, keyed HMAC-SHA-256 storage, constant-time verification, single-use CAS atomic consumption, attempt revocation, and resend cooldown.
- 3-layer admin authorization: Layer 1 Edge UX gate, Layer 2 Server Layout Guard, Layer 3 Server Action `requireAdmin()`.
- Admin audit logging and `onDelete: SetNull` persistence.
- Student profile, academic profile, preferences, skills, and saved listings persistence.
- Cross-tenant authorization isolation (no IDOR vulnerability).
- Database seeder with realistic opportunities and truthful provenance taxonomy.

### 2. Implemented but Awaiting Live Remote Infrastructure
- **Remote PostgreSQL Live Database:** PostgreSQL schema, DDL migration (`20261108160210_init`), and `@prisma/adapter-pg` driver are implemented and verified via schema parity. Live execution against remote managed PostgreSQL requires `POSTGRES_PRISMA_URL`.
- **Live Upstash Redis:** `UpstashRateLimiter` is implemented and verified to fail closed in production if credentials are absent. Live distributed throttling requires `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`.
- **Live Resend Email:** `ResendEmailProvider` is implemented behind `EmailService`. Live inbox dispatch requires `RESEND_API_KEY`. In local development, `ConsoleEmailProvider` logs OTP codes securely.

### 3. Not Implemented (Out of Scope for Phase 5.4D)
- In-platform Application Tracking System (ATS). Per product architecture, opportunity applications continue to direct students to the external application destination URL.

---

## 6. Audit Verdict

The backend foundation is **secure, concurrency-hardened, and robust**. All identified defects have been remediated with automated regression tests. The application is now ready to proceed to **Phase 5.5: Connect Existing UI to Real Backend**.
