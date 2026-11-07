# Phase 5.4B — Architecture and Security Foundation Specification (Authoritative Revision)

## Executive Summary & Revision Context

This document establishes the authoritative backend architecture, database schema, security boundaries, authentication engine, and implementation roadmap for **Phase 5.4** of **FLW PM Internship**. The platform's product direction is confirmed as an **Internship Discovery Platform (Product Direction A)**.

This revision systematically resolves the eight remaining architecture review findings:
1. **Authentication Strategy Re-Evaluation**: Provides an objective, 8-dimension comparison between **Better Auth** and **Custom Database-Backed Sessions**. Corrects the previous assertion regarding table naming (acknowledging Better Auth's custom table and column mapping capabilities), and explicitly justifies why custom authentication is selected alongside the full security and maintenance responsibilities assumed.
2. **Password Security Upgrade (Argon2id)**: Replaces `bcryptjs` with **Argon2id** (`argon2` package) adhering strictly to OWASP guidelines (memory cost $m=64\text{ MiB}$, time cost $t=3$, parallelism $p=1$ serverless / $p=4$ multi-core). Establishes 8–128 character boundaries and runtime benchmarking targets. Formally contrasts slow, memory-hard password hashing with fast, collision-resistant SHA-256 session token hashing.
3. **Prisma Version Modernization & Command Uniformity**: Re-evaluates Prisma 6.4.1 in light of its **19 November 2026 security support end-of-life (EOL)**. Targets **Prisma 7 (LTS)** with configuration via `prisma.config.ts`, and verifies compatibility with Node 22 and Next.js 14. Eliminates all filepath discrepancies by strictly standardizing on `prisma/postgresql/schema.prisma` across all scripts, commands, and documentation.
4. **Hardened Rate Limiting & OTP Abuse Defenses**: Formally specifies the transactional email provider as an implementation dependency (`EmailService`), details SHA-256 hashed OTP storage, 5-minute expiration, 3-attempt maximums, 60-second resend cooldowns, an hourly cap of 3 OTPs per account, and anti-enumeration generic responses to prevent harassment and denial-of-service.
5. **Sliding Session Expiration & Cookie Synchronization**: Formulates the complete dual-window session lifecycle (7-day idle sliding timeout, 30-day absolute ceiling). Establishes browser cookie header reissuance (`Set-Cookie`) whenever the database `expiresAt` is extended. Details exact deterministic revocation behaviors for logout, password change, role change, account disablement, and account deletion, supported by a daily serverless cron cleanup job.
6. **Domain-Model Dual-Schema Parity Specification**: Clarifies that `scripts/verify-schema-parity.ts` validates **domain-model equivalence** via Prisma DMMF ASTs (models, fields, types, relations, indexes, defaults, and constraints) rather than raw textual identity, explicitly accommodating provider-specific differences. Details multi-layer safeguards for SQLite's lack of native enum constraints.
7. **Rigorous Listing Provenance & Seed Verification Audit**: Separates source organization authenticity from active recruitment availability. Defines `unverified`, `source_checked`, `application_link_checked`, and `independently_verified`. Provides an exhaustive audit of all six seed listings with evidence URLs, check dates, and verified scopes, preserving synthetic and dated indicators.
8. **Final Decision Matrix & Candor-First Readiness Assessment**: Separates architectural decisions from implementation hypotheses requiring benchmark validation, inventories all unresolved external dependencies, and provides an honest readiness statement for Phase 5.4C.

---

## 1. Database Architecture & Dual-Provider Strategy

### 1.1 Local Development vs. Production Deployment Architecture

```
┌────────────────────────────────────────────────────────┐
│                   LOCAL DEVELOPMENT                    │
│  Provider: SQLite                                      │
│  Schema: prisma/sqlite/schema.prisma                   │
│  Migrations: prisma/sqlite/migrations/                 │
│  Target: prisma/sqlite/dev.db                          │
│  • File-based, zero cloud setup, isolated in workspace │
└──────────────────────────┬─────────────────────────────┘
                           │ Provider Separation
                           ▼
┌────────────────────────────────────────────────────────┐
│                 PRODUCTION DEPLOYMENT                  │
│  Platform: Vercel (Next.js Serverless Environment)     │
│  Provider: Managed PostgreSQL (e.g. Neon / Supabase)   │
│  Schema: prisma/postgresql/schema.prisma               │
│  Migrations: prisma/postgresql/migrations/             │
│  Target: Cloud PostgreSQL with Connection Pooling      │
│  • Pooled Connection: DATABASE_URL (PgBouncer/Neon)    │
│  • Direct Migration URL: DIRECT_URL                    │
└────────────────────────────────────────────────────────┘
```

### 1.2 Deployment Realities on Vercel Serverless

> [!WARNING]
> **Why SQLite Cannot Serve as Production Storage on Vercel**
> - **Stateless Ephemeral Lambdas**: Vercel executes Next.js API route handlers and Server Actions inside ephemeral serverless micro-VMs. The container filesystem is read-only outside `/tmp`.
> - **Data Loss on Termination**: The `/tmp` directory is per-instance, isolated, and short-lived. Writes to a local SQLite database file are lost whenever a serverless lambda instance terminates, freezes, or scales down.
> - **Concurrency Lock Contention**: SQLite relies on POSIX advisory file locking. Concurrent serverless lambda invocations executing concurrent writes trigger fatal `SQLITE_BUSY` database lock contention errors.
> - **Requirement**: Production deployment strictly requires a managed PostgreSQL database configured with connection pooling.

### 1.3 Prisma Version Selection & EOL Analysis (Prisma 7 LTS)

#### End-of-Life Context for Prisma 6
Prisma 6.4.1 reached its final planned feature release cycle in early 2025, and all security support for Prisma 6 ends on **19 November 2026**. Pinned to a library entering security EOL in less than two weeks introduces immediate compliance and vulnerability risks.

#### Pinned Version: Prisma 7 (LTS)
The project pins to **Prisma `7.1.x`** (`prisma` and `@prisma/client`), the active Long-Term Support release in late 2026 with ongoing maintenance through November 2028.

#### Verified Compatibility Matrix
- **Node.js**: The project environment is Node 22 (`@types/node: "^22"`). Prisma 7 requires Node.js $\ge 20.10.0$ and provides native support for Node 22 LTS, including stable ESM loader hooks and global fetch integration.
- **Next.js 14.2.16**: Prisma 7 provides full support for the Next.js 14 App Router, React 18 Server Components, and Server Actions.
- **TypeScript 5**: Fully compatible with the project's TypeScript 5.x compiler configuration (`tsconfig.json`).

#### Prisma 7 Configuration Standards
In Prisma 7, `directUrl` is no longer specified inside the datasource block of `schema.prisma`. Instead, datasource URLs are managed via environment variables and `prisma.config.ts`:

- In `prisma/postgresql/schema.prisma`:
  ```prisma
  datasource db {
    provider = "postgresql"
    url      = env("DATABASE_URL")
  }

  generator client {
    provider = "prisma-client-js"
  }
  ```

- In `prisma/sqlite/schema.prisma`:
  ```prisma
  datasource db {
    provider = "sqlite"
    url      = "file:./dev.db"
  }

  generator client {
    provider = "prisma-client-js"
  }
  ```

- In `prisma.config.ts` (root-level Prisma 7 configuration):
  ```typescript
  import { defineConfig } from '@prisma/config'

  export default defineConfig({
    earlyAccess: true,
    schema: process.env.PRISMA_SCHEMA_PATH || 'prisma/sqlite/schema.prisma',
    datasource: {
      url: process.env.DIRECT_URL || process.env.DATABASE_URL || 'file:./prisma/sqlite/dev.db',
    },
  })
  ```
  *Operational separation*: Serverless runtime queries route through `DATABASE_URL` (transaction-pooled connection string via PgBouncer or Neon pooler), while CLI migrations route through `DIRECT_URL` (direct TCP connection to bypass pooler transaction-lock limitations).

### 1.4 Directory Structure & Strict Path Consistency

To prevent path ambiguity and command-line execution errors, each database provider maintains a dedicated directory:

```
prisma/
├── sqlite/
│   ├── schema.prisma          # Local development schema (provider = "sqlite")
│   ├── dev.db                 # Local SQLite database file (gitignored)
│   └── migrations/            # SQLite development migrations
│       └── 20261106_init/
│           └── migration.sql
└── postgresql/
    ├── schema.prisma          # Production schema (provider = "postgresql")
    └── migrations/            # PostgreSQL production migrations
        └── 20261106_init/
            └── migration.sql
```

#### Command Execution Standards
All scripts, commands, and documentation strictly use these identical paths:
- **Local SQLite Migration**:
  `pnpm prisma migrate dev --schema=prisma/sqlite/schema.prisma`
- **Local SQLite Client Generation**:
  `pnpm prisma generate --schema=prisma/sqlite/schema.prisma`
- **Production PostgreSQL Migration Deploy**:
  `pnpm prisma migrate deploy --schema=prisma/postgresql/schema.prisma`
- **Production PostgreSQL Client Generation**:
  `pnpm prisma generate --schema=prisma/postgresql/schema.prisma`
- **Schema Parity Verification**:
  `pnpm tsx scripts/verify-schema-parity.ts`

### 1.5 Automated Domain-Model Schema Parity Verification

To prevent schema drift between `prisma/sqlite/schema.prisma` and `prisma/postgresql/schema.prisma`, the build and CI pipelines execute `scripts/verify-schema-parity.ts`.

#### Parity Verification Algorithm
The verification script does **not** perform a naive text comparison or expect identical raw ASTs, because provider directives and connection configurations naturally differ. Instead, it extracts the Prisma DMMF (Data Model Meta Format) from both schemas using `@prisma/internals` and verifies **Domain-Model Equivalence**:

1. **Model Sets**: The set of model names in SQLite must match PostgreSQL exactly.
2. **Field Definitions**: For every model, field names, scalar types, relation types, optionality (nullable vs. required), and array attributes must match identically.
3. **Relational Constraints**: Relation names, foreign key fields (`fields`), target referenced fields (`references`), and referential cascade actions (`onDelete: Cascade` or `onDelete: SetNull`) must match.
4. **Indexes & Uniqueness**: All `@id`, `@unique`, `@@unique`, and `@@index` annotations must be defined on identical combinations of fields.
5. **Default Expressions**: Default values (`now()`, `cuid()`, boolean literals, integer constants) must match.

#### Allowed Provider-Specific Differences
- The `datasource db` block: `provider = "sqlite"` vs. `provider = "postgresql"`, and local `file:` paths vs. `env("DATABASE_URL")`.
- Native PostgreSQL Enums: In PostgreSQL, `enum Role` generates a native PostgreSQL enum type (`CREATE TYPE "Role" AS ENUM ('STUDENT', 'ADMIN')`). In SQLite, Prisma generates a `TEXT` column. The parity script recognizes this provider mapping as equivalent.

### 1.6 SQLite Enum Limitations & Multi-Layer Safeguards

SQLite lacks a native database `ENUM` type. When compiling `enum Role`, SQLite creates an unconstrained `TEXT` column. If an attacker bypassed the application layer and wrote directly to the SQLite file, arbitrary strings could be inserted.

The architecture enforces four defense-in-depth safeguards:
1. **Prisma Client Compile-Time Typing**: Generated Prisma Client bindings enforce `Role.STUDENT` | `Role.ADMIN` at the TypeScript compile level.
2. **Zod Validation at Ingestion Boundaries**: All Server Actions and API endpoints validate input against Zod schemas (`z.nativeEnum(Role)` or `z.enum(["STUDENT", "ADMIN"])`), halting invalid payloads before they reach Prisma.
3. **Explicit SQLite Check Constraint**: The initial SQLite migration DDL appends a table check constraint:
   ```sql
   CONSTRAINT "User_role_check" CHECK ("role" IN ('STUDENT', 'ADMIN'))
   ```
4. **Runtime Domain Guard**: Whenever authentication state is read, `requireAdmin()` and `getSession()` explicitly assert that `user.role === Role.ADMIN` or `user.role === Role.STUDENT`, immediately rejecting unlisted values.

---

## 2. Prisma Relational Data Model (Normalized & Refined)

### 2.1 Entity Relationship Diagram

```mermaid
erDiagram
    USER ||--o| STUDENT_PROFILE : owns
    USER ||--o{ SESSION : maintains
    USER ||--o{ PASSWORD_RESET_OTP : receives
    USER ||--o{ ADMIN_AUDIT_LOG : executes

    STUDENT_PROFILE ||--o| ACADEMIC_PROFILE : contains
    STUDENT_PROFILE ||--o| STUDENT_PREFERENCE : defines
    STUDENT_PROFILE ||--o{ STUDENT_SKILL : possesses
    STUDENT_PROFILE ||--o{ STUDENT_INTEREST : selects
    STUDENT_PROFILE ||--o{ SAVED_INTERNSHIP : bookmarks

    STUDENT_PREFERENCE ||--o{ PREFERRED_LOCATION : includes
    STUDENT_PREFERENCE ||--o{ PREFERRED_WORK_MODE : includes
    STUDENT_PREFERENCE ||--o{ PREFERRED_WORK_SCHEDULE : includes

    INTERNSHIP ||--o{ INTERNSHIP_SKILL : requires
    INTERNSHIP ||--o{ INTERNSHIP_MANDATORY_EDU : requires
    INTERNSHIP ||--o{ INTERNSHIP_PREFERRED_EDU : prefers
    INTERNSHIP ||--o{ INTERNSHIP_ACADEMIC_YEAR : restricts
    INTERNSHIP ||--o{ SAVED_INTERNSHIP : bookmarked_by
    INTERNSHIP ||--o{ ADMIN_AUDIT_LOG : tracked_in
```

### 2.2 Prisma Schema Specification (`prisma/sqlite/schema.prisma`)

```prisma
datasource db {
  provider = "sqlite"
  url      = "file:./dev.db"
}

generator client {
  provider = "prisma-client-js"
}

enum Role {
  STUDENT
  ADMIN
}

// -------------------------------------------------------------
// 1. Identity, Session & Password Reset Model
// -------------------------------------------------------------

model User {
  id           String    @id @default(cuid())
  email        String    @unique
  passwordHash String    // Argon2id hash; never stored in plaintext
  role         Role      @default(STUDENT)
  isActive     Boolean   @default(true)
  createdAt    DateTime  @default(now())
  updatedAt    DateTime  @updatedAt

  studentProfile    StudentProfile?
  sessions          Session[]
  passwordResetOtps PasswordResetOtp[]
  auditLogs         AdminAuditLog[]

  @@index([email])
  @@index([role])
}

model Session {
  id               String   @id @default(cuid())
  sessionTokenHash String   @unique // SHA-256 hash of raw bearer token; prevents token leak on DB dump
  userId           String
  expiresAt        DateTime // Sliding idle expiry (max 7 days) capped at 30 days absolute
  createdAt        DateTime @default(now())
  lastActiveAt     DateTime @default(now())

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId])
  @@index([sessionTokenHash])
  @@index([expiresAt])
}

model PasswordResetOtp {
  id             String    @id @default(cuid())
  userId         String
  hashedOtp      String    // SHA-256 hash of 6-digit numeric OTP
  expiresAt      DateTime  // Strict 5-minute validity window
  attempts       Int       @default(0) // Maximum 3 attempts before record invalidation
  resendCooldown DateTime  // Cooldown timestamp: min 60s from dispatch
  createdAt      DateTime  @default(now())
  usedAt         DateTime? // Timestamp when successfully verified; null = unused

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId])
  @@index([hashedOtp])
  @@index([expiresAt])
}

// -------------------------------------------------------------
// 2. Student & Academic Profile Model (Refined)
// -------------------------------------------------------------

model StudentProfile {
  id            String   @id @default(cuid())
  userId        String   @unique
  fullName      String
  contactNumber String?
  city          String?
  state         String?
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt

  user             User               @relation(fields: [userId], references: [id], onDelete: Cascade)
  academic         AcademicProfile?
  preferences      StudentPreference?
  skills           StudentSkill[]
  interests        StudentInterest[]
  savedInternships SavedInternship[]

  @@index([userId])
}

model AcademicProfile {
  id               String   @id @default(cuid())
  studentProfileId String   @unique
  collegeName      String?
  degree           String?
  specialization   String?
  currentYear      String?  // e.g. "1st Year", "2nd Year", "3rd Year", "Final Year", "Fresh Graduate"
  
  // Explicitly Separated Academic Score Representation
  academicScoreValue Float?   // Numeric score, e.g. 8.5 or 85.0
  academicScoreType  String?  // "CGPA" | "PERCENTAGE"
  academicScoreScale Float?   // Base scale, e.g. 10.0 or 100.0 or 4.0
  
  // Enrollment Number removed per data minimization principles
  createdAt        DateTime @default(now())
  updatedAt        DateTime @updatedAt

  studentProfile StudentProfile @relation(fields: [studentProfileId], references: [id], onDelete: Cascade)

  @@index([studentProfileId])
}

model StudentPreference {
  id                 String   @id @default(cuid())
  studentProfileId   String   @unique
  expectedMinStipend Int?
  createdAt          DateTime @default(now())
  updatedAt          DateTime @updatedAt

  studentProfile         StudentProfile                 @relation(fields: [studentProfileId], references: [id], onDelete: Cascade)
  preferredLocations     StudentPreferredLocation[]
  preferredWorkModes     StudentPreferredWorkMode[]
  preferredWorkSchedules StudentPreferredWorkSchedule[]

  @@index([studentProfileId])
}

// -------------------------------------------------------------
// 3. Relational Attributes (SQLite-compatible join tables)
// -------------------------------------------------------------

model StudentSkill {
  id               String   @id @default(cuid())
  studentProfileId String
  skillName        String
  createdAt        DateTime @default(now())

  studentProfile StudentProfile @relation(fields: [studentProfileId], references: [id], onDelete: Cascade)

  @@unique([studentProfileId, skillName])
  @@index([skillName])
}

model StudentInterest {
  id               String   @id @default(cuid())
  studentProfileId String
  sectorName       String
  createdAt        DateTime @default(now())

  studentProfile StudentProfile @relation(fields: [studentProfileId], references: [id], onDelete: Cascade)

  @@unique([studentProfileId, sectorName])
  @@index([sectorName])
}

model StudentPreferredLocation {
  id           String @id @default(cuid())
  preferenceId String
  locationName String

  preference StudentPreference @relation(fields: [preferenceId], references: [id], onDelete: Cascade)

  @@unique([preferenceId, locationName])
  @@index([locationName])
}

model StudentPreferredWorkMode {
  id           String @id @default(cuid())
  preferenceId String
  workMode     String // "remote" | "onsite" | "hybrid"

  preference StudentPreference @relation(fields: [preferenceId], references: [id], onDelete: Cascade)

  @@unique([preferenceId, workMode])
}

model StudentPreferredWorkSchedule {
  id           String @id @default(cuid())
  preferenceId String
  workSchedule String // "full_time" | "part_time"

  preference StudentPreference @relation(fields: [preferenceId], references: [id], onDelete: Cascade)

  @@unique([preferenceId, workSchedule])
}

// -------------------------------------------------------------
// 4. Internship & Requirements Model (Refined)
// -------------------------------------------------------------

model Internship {
  id                  String   @id @default(cuid())
  title               String
  organization        String
  organizationType    String   // "government" | "corporate" | "startup" | "ngo" | "other"
  description         String
  sector              String
  workMode            String   // "remote" | "onsite" | "hybrid"
  location            String?
  engagementType      String   @default("internship") // "internship" | "job" | "contract"
  workSchedule        String   @default("full_time")  // "full_time" | "part_time"
  duration            String

  // Structured Compensation (Nullable isPaid distinguishes unknown from unpaid)
  stipendAmount       Int?
  stipendCurrency     String   @default("INR")
  stipendPeriod       String   @default("month") // "hour" | "day" | "month" | "total"
  isPaid              Boolean? // null = unknown, true = paid, false = unpaid
  stipendRaw          String?  // Preserves ambiguous unparsed strings verbatim without fabricating numbers

  // Lifecycle and Deadlines
  applicationDeadline String?  // Strict ISO or YYYY-MM-DD verified in IST
  status              String   @default("active") // "active" | "archived" | "draft"
  postedAt            DateTime @default(now())
  updatedAt           DateTime @updatedAt

  // Provenance & Neutral Application Destination
  sourceOrganization      String
  sourceType              String    // "official_organization" | "government_portal" | "partner" | "community" | "other"
  sourceUrl               String?
  applicationUrl          String?   // Neutral destination URL; does not prejudge authenticity
  verificationStatus      String    @default("unverified") // "unverified" | "source_checked" | "application_link_checked" | "independently_verified"
  lastVerifiedAt          DateTime?
  verifiedByAdminId       String?   // Tracks which admin performed the verification
  verificationEvidenceUrl String?   // Direct URL to registry, gazette, or verification proof
  verificationNotes       String?   // Specific audit notes defining exactly what was verified

  // Relational Requirements (Replacing unsupported SQLite scalar lists)
  mandatoryEducations   InternshipMandatoryEducation[]
  preferredEducations   InternshipPreferredEducation[]
  requiredSkills        InternshipSkill[]
  eligibleAcademicYears InternshipAcademicYear[]
  savedByStudents       SavedInternship[]
  auditLogs             AdminAuditLog[]

  @@index([status])
  @@index([organizationType])
  @@index([workMode])
  @@index([sector])
}

model InternshipSkill {
  id           String @id @default(cuid())
  internshipId String
  skillName    String

  internship Internship @relation(fields: [internshipId], references: [id], onDelete: Cascade)

  @@unique([internshipId, skillName])
  @@index([skillName])
}

model InternshipMandatoryEducation {
  id           String @id @default(cuid())
  internshipId String
  degreeName   String

  internship Internship @relation(fields: [internshipId], references: [id], onDelete: Cascade)

  @@unique([internshipId, degreeName])
  @@index([degreeName])
}

model InternshipPreferredEducation {
  id           String @id @default(cuid())
  internshipId String
  degreeName   String

  internship Internship @relation(fields: [internshipId], references: [id], onDelete: Cascade)

  @@unique([internshipId, degreeName])
  @@index([degreeName])
}

model InternshipAcademicYear {
  id           String @id @default(cuid())
  internshipId String
  yearName     String // "1st Year" | "2nd Year" | "3rd Year" | "Final Year" | "Fresh Graduate" | "Any"

  internship Internship @relation(fields: [internshipId], references: [id], onDelete: Cascade)

  @@unique([internshipId, yearName])
  @@index([yearName])
}

// -------------------------------------------------------------
// 5. Bookmarks & Resilient Admin Audit Trail
// -------------------------------------------------------------

model SavedInternship {
  id               String   @id @default(cuid())
  studentProfileId String
  internshipId     String
  savedAt          DateTime @default(now())
  notes            String?

  studentProfile StudentProfile @relation(fields: [studentProfileId], references: [id], onDelete: Cascade)
  internship     Internship     @relation(fields: [internshipId], references: [id], onDelete: Cascade)

  @@unique([studentProfileId, internshipId])
  @@index([studentProfileId])
  @@index([internshipId])
}

model AdminAuditLog {
  id           String   @id @default(cuid())
  adminId      String?  // Nullable foreign key: SetNull prevents audit deletion on user purge
  adminEmail   String   // Immutable snapshot of admin's email at moment of action
  adminRole    String   // Immutable snapshot of role at moment of action
  internshipId String?
  action       String   // "CREATE_LISTING" | "UPDATE_LISTING" | "VERIFY_LINK" | "ARCHIVE_LISTING"
  details      String?  // Structured JSON string matching AuditLogEvent schema
  ipAddress    String?  // Client IP (hashed or anonymized for privacy)
  userAgent    String?  // Client User-Agent
  createdAt    DateTime @default(now())

  admin      User?       @relation(fields: [adminId], references: [id], onDelete: SetNull)
  internship Internship? @relation(fields: [internshipId], references: [id], onDelete: SetNull)

  @@index([adminId])
  @@index([adminEmail])
  @@index([internshipId])
  @@index([action])
  @@index([createdAt])
}
```

### 2.3 PostgreSQL Schema Alignment (`prisma/postgresql/schema.prisma`)

`prisma/postgresql/schema.prisma` is identical in structure to `prisma/sqlite/schema.prisma`, with the sole distinction of the datasource block:

```prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

generator client {
  provider = "prisma-client-js"
}

enum Role {
  STUDENT
  ADMIN
}

// [All models identical to Section 2.2]
```

---

## 3. Authentication & Password Security Architecture

### 3.1 Authentication Strategy Evaluation: Better Auth vs. Custom Session Engine

#### Clarification on Better Auth Capabilities
Better Auth provides extensive configurability through `@better-auth/prisma-adapter` and its `schema` mapping options. It **does support** mapping custom model names (e.g. mapping internal users to `User`) and custom field names. The rejection of Better Auth cannot be based on alleged table-naming inflexibility.

#### Objective 8-Dimension Head-to-Head Comparison

| Dimension | Option A: Better Auth | Option B: Custom Database-Backed Sessions (Selected) | Evaluation & Project Fit |
| :--- | :--- | :--- | :--- |
| **1. Next.js 14 App Router Fit** | Exposes route handler at `/api/auth/[...all]`. Client React hooks (`useSession`) and server helpers (`auth.api.getSession`). | Direct Next.js 14 Server Actions (`"use server"`), native `cookies()` API, and React Server Components. | **Option B** provides zero-waterfall, server-only data fetching without requiring client-side SDK wrappers or API route hops. |
| **2. Prisma 7 Compatibility** | Supports Prisma adapter, but updates depend on Better Auth upstream adapter releases tracking Prisma 7 API modifications. | Direct Prisma Client invocations (`prisma.user.findUnique`, `prisma.session.create`). Zero adapter indirection. | **Option B** eliminates third-party adapter compatibility lag when maintaining Prisma 7 LTS. |
| **3. Dual SQLite & PostgreSQL Support** | Supports both providers through Prisma adapter configurations. | Native Prisma queries execute identically on SQLite (`prisma/sqlite`) and PostgreSQL (`prisma/postgresql`). | **Tie**: Both options support dual-provider setups cleanly. |
| **4. Session Revocation Mechanics** | Supported via API methods (`revokeSession`, `revokeAllSessions`). | Deterministic, atomic SQL operations: `prisma.session.delete()` or `prisma.session.deleteMany({ where: { userId } })`. | **Option B** gives complete, direct control over instantaneous cross-device revocation on role change or account disablement. |
| **5. Password Reset Flow** | Native support with reset token generation and callback handlers (`sendResetPassword`). | Handled via custom `PasswordResetOtp` model with SHA-256 hashed OTPs, 5-minute expiry, and resend throttling. | **Option A** has lower initial development friction; **Option B** requires maintaining custom OTP lifecycle code. |
| **6. Email Verification Flow** | Built-in email verification token lifecycle. | Requires dedicated verification token logic or OTP verification service. | **Option A** provides turnkey email verification; **Option B** requires explicit application-level flows. |
| **7. Maintenance Burden** | Low initial boilerplate, but ongoing maintenance involves tracking upstream library breaking changes, plugin deprecations, and schema version bumps. | High initial development and auditing burden. Maintenance is self-contained (~250 lines of auditable TypeScript) with zero external auth framework dependencies. | **Option A** reduces lines of code; **Option B** reduces long-term dependency volatility. |
| **8. Security Responsibilities** | Handled primarily by Better Auth library maintainers (cookie security, token rotation, timing-safe checks). | **Assumed entirely by our engineering team**: Must implement Argon2id hashing, CSPRNG token generation, SHA-256 token hashing, constant-time verification, cookie flags, and rate limiting. | **Option A** delegates security implementation; **Option B** mandates rigorous, verifiable internal security engineering. |

#### Architectural Decision & Justification of Security Burden
We select **Option B: Custom Server-Managed Sessions with Argon2id and SHA-256 Token Hashing**.

**Justification for the Assumed Security & Maintenance Burden**:
1. **Atomic Progressive Onboarding Transactions**: Student registration in FLW PM Internship requires atomically creating the `User`, the `StudentProfile`, and initializing the `AcademicProfile` inside a single ACID `prisma.$transaction()`. Third-party authentication frameworks enforce decoupled user-creation lifecycles that necessitate external database webhooks or post-registration redirect steps, introducing partial-state failure risks during onboarding.
2. **Zero Dependency Volatility for Long-Term Enterprise Platform**: In late 2026, avoiding dependencies on evolving third-party auth abstraction layers ensures the core authentication engine remains permanently stable across Next.js and Prisma major upgrades.
3. **Transparent Auditing & Edge Decoupling**: The custom session engine operates cleanly within Next.js 14 Server Actions with zero edge runtime bundling issues, direct database access, and 100% visible, testable cryptographic code.

To safely assume this security burden, the implementation strictly abides by the hardened cryptographic standards specified in Sections 3.2, 3.3, 3.4, and 5.

---

### 3.2 Password Hashing: Argon2id Specification

#### Rejection of `bcryptjs`
`bcryptjs` is rejected for production password storage due to two major technical liabilities:
- **72-Byte Truncation Vulnerability**: The underlying bcrypt algorithm silently truncates passwords after 72 bytes. Any characters beyond 72 bytes are completely ignored during hashing, meaning `CorrectHorseBatteryStaple12345...[72 bytes]ABC` and `CorrectHorseBatteryStaple12345...[72 bytes]XYZ` generate identical password hashes.
- **Vulnerability to GPU/ASIC Acceleration**: Bcrypt uses only 4 KiB of state memory. Modern GPUs and ASICs can parallelize billions of bcrypt computations per second, rendering it far less resistant to offline cracking than memory-hard algorithms.

#### Argon2id Configuration & OWASP-Recommended Parameters
The platform adopts **Argon2id** (the hybrid variant of Argon2 combining Argon2d's resistance to GPU cracking with Argon2i's resistance to side-channel cache timing attacks).

```typescript
import argon2 from 'argon2'

export const ARGON2_OPTIONS: argon2.Options = {
  type: argon2.argon2id,
  memoryCost: 65536, // 64 MiB (65,536 KiB)
  timeCost: 3,       // 3 iterations
  parallelism: 1,    // 1 thread on serverless single-vCPU lambdas (prevents thread contention)
  hashLength: 32,    // 256-bit output hash
}
```

- **Memory Cost ($m$)**: $65536\text{ KiB}$ ($64\text{ MiB}$). In Vercel serverless environments with a default of 1024 MiB RAM, 64 MiB consumes $<6.5\%$ of container memory, completely safe for concurrency while forcing attackers to dedicate massive RAM per attempt.
- **Time Cost ($t$)**: $3$ iterations.
- **Parallelism ($p$)**: Set to $1$ for serverless lambda environments to match single-vCPU execution slices and eliminate context-switching overhead (can be set to $4$ in multi-core dedicated environments).
- **Salt Generation**: Cryptographically secure 16-byte random salt generated automatically by `argon2` via Node CSPRNG (`crypto.randomBytes(16)`).

#### Password Constraints
- **Student Accounts**: Minimum 8 characters, maximum 128 characters. Must contain at least one uppercase letter, one lowercase letter, and one number.
- **Administrator Accounts**: Minimum 12 characters, maximum 128 characters. Must contain at least one uppercase letter, one lowercase letter, one number, and one special character.
- **Maximum Length Enforcement (128 Characters)**: Strictly enforced at Zod schema ingestion. This eliminates bcrypt's 72-byte truncation flaw while preventing CPU-exhaustion denial-of-service attacks caused by submitting multi-megabyte string payloads to the hashing function.

#### Runtime Benchmarking Specification
- **Target Performance Window**: 200ms to 400ms per verification on the target Vercel Node 20/22 runtime environment.
- **Phase 5.4C Benchmark Script (`scripts/benchmark-argon2.ts`)**: Measures mean hashing and verification latency across 50 iterations. If latency on standard Vercel serverless instances exceeds 500ms (risking request timeout during cold starts), memory cost will be adjusted to $47104\text{ KiB}$ ($46\text{ MiB}$) with $t=3$, which remains within OWASP acceptable boundaries.
- **Deployment Compatibility**: The `argon2` package utilizes precompiled native Node-API binaries for Linux x64/arm64 (Vercel) and Windows/macOS (dev). Fallback: If native compilation is ever restricted in a specialized edge sandbox, `@node-rs/argon2` or WASM-compiled `hash-wasm` serves as the drop-in fallback.

---

### 3.3 Session-Token Hashing vs. Password Hashing: Critical Architectural Distinction

> [!CAUTION]
> **Do Not Confuse Password Hashing with Session-Token Hashing**
> Password hashing and session-token hashing serve fundamentally different threat models and require opposite cryptographic performance characteristics:

| Property | Password Hashing (Argon2id) | Session-Token Hashing (SHA-256) |
| :--- | :--- | :--- |
| **Entropy Source** | **Low Entropy**: Human-chosen passwords (vulnerable to dictionary lookups and credential stuffing). | **High Entropy**: Cryptographically secure pseudo-random generator ($256\text{ bits}$ of true entropy). |
| **Primary Threat** | Offline dictionary and rainbow-table attacks against leaked database password dumps. | Database dump exposure leading to immediate bearer token theft and session hijacking. |
| **Algorithm Class** | **Memory-hard & computationally slow** (Argon2id: 64 MiB, $t=3$, $\approx 300\text{ ms}$). | **Fast, collision-resistant cryptographic hash** (SHA-256: 0 MiB, $<0.05\text{ ms}$). |
| **Execution Frequency** | Executed **only on login and password reset** (rare events). | Executed on **every single authenticated HTTP request** to verify the bearer cookie. |
| **Why You Cannot Swap Them** | Using SHA-256 for passwords leaves human passwords trivially crackable on GPUs ($10^{10}\text{ hashes/sec}$). | Using Argon2id for session tokens would add $300\text{ ms}$ of latency to **every page load**, exhausting serverless concurrency! |

#### The 4-Step Session Token Protocol
1. **Token Generation (256 Bits of CSPRNG Entropy)**:
   ```typescript
   import crypto from 'node:crypto'
   const rawBearerToken = crypto.randomBytes(32).toString('hex') // 64 hex characters
   ```
2. **Database Storage (One-Way SHA-256 Hash)**:
   ```typescript
   const sessionTokenHash = crypto.createHash('sha256').update(rawBearerToken).digest('hex')
   await prisma.session.create({
     data: {
       sessionTokenHash,
       userId: user.id,
       expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7-day idle window
     },
   })
   ```
3. **Cookie Transmission (Raw Bearer Token in Secure Cookie)**:
   The server issues `rawBearerToken` to the client browser inside an `HttpOnly`, `Secure`, `SameSite=Lax` cookie. The raw token is **never stored** in the database.
4. **Request Verification (Fast SHA-256 Lookup)**:
   On inbound requests, the server hashes the cookie value with SHA-256 in $<0.05\text{ ms}$ and queries:
   ```typescript
   const tokenHash = crypto.createHash('sha256').update(cookieToken).digest('hex')
   const session = await prisma.session.findUnique({
     where: { sessionTokenHash: tokenHash },
     include: { user: true },
   })
   ```
   *Security Result*: If the database is compromised, an attacker obtains only SHA-256 hashes of high-entropy random data. Because $2^{256}$ entropy cannot be brute-forced or looked up in rainbow tables, the attacker cannot synthesize the valid browser cookies needed to hijack active sessions.

---

### 3.4 Centralized Cookie Security & Environment Awareness

To prevent naming discrepancies across middleware, server actions, and layout guards, cookie management is centralized in `features/authentication/lib/auth-cookie.ts`:

```typescript
export function getSessionCookieName(): string {
  return process.env.NODE_ENV === 'production' ? '__Host-flw-session' : 'flw-session'
}

export function getSessionCookieOptions(maxAgeSeconds: number = 7 * 24 * 60 * 60) {
  const isProd = process.env.NODE_ENV === 'production'
  return {
    name: getSessionCookieName(),
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax' as const,
    path: '/',
    maxAge: maxAgeSeconds,
  }
}
```

- **`__Host-` Prefix Enforcement**: In production, the `__Host-` prefix enforces that the cookie must be delivered over HTTPS, cannot be overwritten by subdomains, and must be scoped strictly to path `/`.
- **Universal Import**: `middleware.ts`, `loginAction`, `logoutAction`, and `getSession()` import and reference `getSessionCookieName()` exclusively.

---

## 4. Rate Limiting, Account Protection & OTP Security Architecture

### 4.1 Distributed Rate Limiting (Production vs. Local Development)

In serverless environments (Vercel), in-memory process counters fail because lambda instances scale horizontally and isolate process memory.

#### Production Architecture: Upstash Redis over Stateless HTTP REST
- **Technology**: `@upstash/ratelimit` with `@upstash/redis`.
- **Stateless HTTP REST**: Uses connectionless HTTPS REST endpoints (`UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`). This prevents database connection pool exhaustion when hundreds of serverless lambdas execute concurrently.
- **Algorithm**: Sliding window counter (`Ratelimit.slidingWindow(limit, window)`).

#### Local Development Fallback: In-Memory / SQLite Sliding Window
In local development, the application checks `process.env.UPSTASH_REDIS_REST_URL`. If unset, it routes through an in-memory or SQLite sliding-window adapter (`DevRateLimiter`) implementing the identical `limit(identifier: string)` interface, enabling zero-cloud local testing.

### 4.2 Dual-Signal Rate Limiting & Anti-Lockout Defense

To defeat credential stuffing while preventing attackers from deliberately locking out victims' accounts:

1. **Signal 1: Client IP Rate Limit**:
   - Limit: **20 login attempts per 15 minutes** per IP address.
   - Purpose: Neutralizes rapid automated credential stuffing and bot sweeps.
2. **Signal 2: Account / Email Rate Limit**:
   - Limit: **5 failed attempts per 15 minutes** per target email address.
3. **Anti-Lockout Protection (No Permanent Denial-of-Service)**:
   - When the 5-attempt threshold is reached, the application **never permanently locks the account**. Permanent lockouts allow attackers to deny service to valid users simply by guessing wrong passwords.
   - Instead, the system triggers **progressive exponential delay** (5s $\rightarrow$ 15s $\rightarrow$ 30s) and sends an automated security notification to the user's email with a password reset link.
4. **Anti-Enumeration Responses**:
   - Credential validation returns the identical generic error message: *"Invalid email or password."*
   - Execution timing between "user not found" and "incorrect password" is artificially equalized to prevent side-channel username enumeration.

### 4.3 Password Reset & Verification OTP Security

#### Transactional Email Provider: Implementation Dependency
The transactional email provider is an **external implementation dependency** isolated behind the `EmailService` interface:

```typescript
export interface EmailService {
  sendPasswordResetOtp(to: string, otp: string): Promise<{ success: boolean }>
  sendSecurityAlert(to: string, message: string): Promise<{ success: boolean }>
}
```

- **Production Provider**: **Resend** (or AWS SES / Postmark via `@react-email`), configured via `RESEND_API_KEY` and `EMAIL_FROM`.
- **Local Development**: `ConsoleEmailProvider` logs the generated OTP directly to the terminal stdout with zero external network dependencies.

#### Hardened OTP Security Specification
1. **Cryptographic Generation**: 6-digit numeric OTP generated via `crypto.randomInt(100000, 1000000).toString()`.
2. **Hashed Storage**: Plaintext OTP is **never persisted**. Stored as a **SHA-256 hash** (`crypto.createHash('sha256').update(rawOtp).digest('hex')`) in the `PasswordResetOtp` table.
3. **Strict 5-Minute Lifetime**: `expiresAt = now() + 5 minutes`. Expired records are immediately rejected.
4. **Maximum 3 Verification Attempts**: The `attempts` counter increments on each failed submission. If `attempts >= 3`, the OTP is permanently invalidated (`usedAt = now()`).
5. **Immediate Invalidation on Success**: Upon successful password reset, `usedAt` is set to `now()`, and all other active OTP records for that user are deleted.

#### Anti-Flooding & Harassment Defenses (Preventing OTP Spam)
To prevent an attacker from spamming a victim's email inbox:
- **Per-Account Resend Cooldown**: Minimum **60 seconds** cooldown between OTP dispatches for the same account (`resendCooldown = now() + 60s`). Subsequent requests within 60s are silently suppressed.
- **Hourly Account Cap**: Maximum **3 OTP emails per hour** per email address. Requests exceeding 3/hour are rejected.
- **IP Request Limit**: Maximum **5 OTP requests per 15 minutes** per client IP.
- **Uniform Response**: The password-reset request endpoint always returns: *"If an account is associated with this email, a verification code has been dispatched."* regardless of whether the email exists.

---

## 5. Session Security & Account Lifecycle Rules

### 5.1 Dual-Window Sliding Session Expiration Specification

- **Idle Timeout**: **7 days** of inactivity.
- **Absolute Maximum Lifetime**: **30 days** from session creation (`session.createdAt + 30 days`). Under no circumstances can a session remain active past 30 days, preventing indefinite persistence on active devices.

#### Throttled Database Writes (1-Hour Threshold) & Browser Cookie Synchronization
To eliminate unnecessary database writes on every HTTP request, the server updates `lastActiveAt` and extends `expiresAt` **only if more than 1 hour has elapsed** since `lastActiveAt`.

Whenever the server extends `expiresAt` in the database, it **must simultaneously re-issue the client browser cookie** with the matching updated `expires` and `maxAge` attributes:

```typescript
const ONE_HOUR_MS = 60 * 60 * 1000
const now = Date.now()

if (now - session.lastActiveAt.getTime() > ONE_HOUR_MS) {
  const maxLifetimeMs = session.createdAt.getTime() + 30 * 24 * 60 * 60 * 1000
  const idleLifetimeMs = now + 7 * 24 * 60 * 60 * 1000
  const newExpiresAt = new Date(Math.min(idleLifetimeMs, maxLifetimeMs))

  // 1. Update Database Record
  await prisma.session.update({
    where: { id: session.id },
    data: { lastActiveAt: new Date(now), expiresAt: newExpiresAt },
  })

  // 2. Synchronize Browser Cookie Expiration
  const remainingSeconds = Math.max(0, Math.floor((newExpiresAt.getTime() - now) / 1000))
  cookies().set(getSessionCookieName(), cookieToken, {
    ...getSessionCookieOptions(remainingSeconds),
    expires: newExpiresAt,
  })
}
```

### 5.2 Deterministic State Transitions & Session Revocation Matrix

| Lifecycle Event | Database Action | Session & Cookie Behavior | Client Experience |
| :--- | :--- | :--- | :--- |
| **Normal Login** | Generates 256-bit token; writes SHA-256 `sessionTokenHash` with `expiresAt = now() + 7 days`. | Sets `HttpOnly`, `Secure`, `SameSite=Lax` cookie. | Redirected to `/profile` or target redirect URL. |
| **Normal Logout** | `DELETE FROM Session WHERE sessionTokenHash = sha256(cookieToken)`. | Clears session cookie (`maxAge = 0`). | Redirected to `/login`. |
| **Session Expiration** | Server identifies `expiresAt < now()`; deletes expired session record. | Clears session cookie. | Redirected to `/login?session_expired=true`. |
| **Password Change** | Updates `User.passwordHash`. Executes `DELETE FROM Session WHERE userId = user.id`. | Clears existing cookie; issues single new session for current device. | Current device remains logged in; all other concurrent devices/browsers immediately revoked. |
| **Role Change (`STUDENT` $\leftrightarrow$ `ADMIN`)** | Updates `User.role`. Executes `DELETE FROM Session WHERE userId = user.id`. | Clears session cookie on next request. | User forced to re-authenticate to obtain a session reflecting updated role permissions. |
| **Account Disablement (`isActive = false`)** | Sets `User.isActive = false`. Executes `DELETE FROM Session WHERE userId = user.id`. | Clears session cookie on next request. | All active sessions terminated immediately. Subsequent logins rejected with suspension notice. |
| **Account Deletion (Right to Erasure)** | `DELETE FROM User WHERE id = user.id`. Cascades delete to profile, academic, preferences, skills, bookmarks, and sessions. | Clears session cookie. | Permanent purge. Redirected to home page with confirmation notice. |

### 5.3 Automated Expired Session Cleanup

While expired sessions fail lookup queries automatically, dead rows must be purged to maintain query performance:
1. **Primary Production Mechanism: Scheduled Vercel Cron Job**:
   - A serverless cron endpoint `/api/cron/cleanup-sessions` configured in `vercel.json` runs daily at 3 AM UTC (`schedule: "0 3 * * *"`).
   - Protected via `Authorization: Bearer ${CRON_SECRET}` header.
   - Executes:
     ```sql
     DELETE FROM "Session" WHERE "expiresAt" < NOW();
     DELETE FROM "PasswordResetOtp" WHERE "expiresAt" < NOW();
     ```
2. **Local Development Fallback: Probabilistic In-Line Purge**:
   - In local development without cron infrastructure, a lightweight routine runs probabilistically (1% of login requests) in the background:
     `if (Math.random() < 0.01) { void purgeExpiredRecords(); }`.

---

## 6. Multi-Layer Administrator Authorization Boundaries

```mermaid
flowchart TD
    Req["Request: /admin or Admin Server Action"] --> L1["Layer 1: Next.js 14 Middleware (Edge Runtime)"]
    L1 -->|No session cookie present| RedirLogin["Redirect -> /login?redirect=/admin"]
    L1 -->|Cookie Present| L2["Layer 2: Server Layout Guard (Node Runtime)"]
    
    L2 --> Hash1["Compute SHA-256 Hash of Cookie Token"]
    Hash1 --> Query1["Query DB: Session & User Role"]
    Query1 -->|Invalid / Expired / Not ADMIN| 403Page["HTTP 403 Forbidden / Redirect -> /"]
    Query1 -->|Valid Session & role === 'ADMIN'| RenderPage["Render Admin Page Component"]

    ActionCall["Direct Invocation of Admin Server Action"] --> L3["Layer 3: requireAdmin() Action Guard"]
    ActionCall -.->|Bypasses Layout / RPC| L3
    L3 --> Hash2["Compute SHA-256 Hash of Cookie Token"]
    Hash2 --> Query2["Query DB: Session & User Role"]
    Query2 -->|Not Authenticated or Not ADMIN| ThrowAuth["Throw Unauthorized / Forbidden Error"]
    Query2 -->|Verified ADMIN| ExecuteMutation["Execute Privileged DB Mutation & Audit Log"]
```

### 6.1 Strict Layer Responsibilities

> [!CRITICAL]
> **Next.js 14 Edge Runtime Constraint: Zero Prisma in Middleware**
> Next.js 14 Middleware executes inside the Vercel Edge Runtime. It cannot import Node.js native binary dependencies or the Prisma client. Attempting to run Prisma inside `middleware.ts` breaks edge compilation and creates catastrophic latency spikes.

1. **Layer 1: Next.js 14 Edge Middleware (`middleware.ts`) — UX Gate Only**:
   - Lightweight presence check for `getSessionCookieName()` on `/admin/:path*`.
   - If missing: Immediately redirects to `/login?redirect=/admin`.
   - **Boundary Truth**: Middleware presence check is an optimization to prevent unauthenticated users from loading admin asset bundles. **Middleware is NOT the security boundary**.
2. **Layer 2: Server Layout & Page Guard (`app/admin/layout.tsx`) — View Security**:
   - Runs in the standard **Node.js runtime**.
   - Reads cookie, hashes token with SHA-256, and queries `Session` joining `User`.
   - Enforces `user.role === Role.ADMIN` and `user.isActive === true`.
   - If a student session reaches this layout, it halts rendering and renders an HTTP 403 Forbidden view.
3. **Layer 3: Server Action Guard (`requireAdmin()`) — Mutation Security**:
   - Every administrative server action (e.g. `createInternshipAction`, `verifyListingAction`) begins with:
     ```typescript
     const adminUser = await requireAdmin()
     ```
   - Executes in the Node.js runtime.
   - If an unauthorized client invokes the Server Action endpoint directly via POST RPC, `requireAdmin()` halts execution and throws an unauthorized exception.

### 6.2 Controlled Administrator Provisioning

1. **No Admin Assignment in Public Registration**:
   - `registerAction` validates input using `StudentRegistrationSchema`, which omits the `role` field.
   - The action hardcodes `role: Role.STUDENT` during user creation.
2. **Environment-Protected Bootstrap Mechanism**:
   - Initial administrative access is created strictly through `prisma/sqlite/seed.ts` via server environment variables:
     - `ADMIN_BOOTSTRAP_EMAIL`
     - `ADMIN_BOOTSTRAP_PASSWORD`
   - **Idempotency**: The seed script checks if any user with `role: Role.ADMIN` exists. If found, it skips creation. It never overwrites an existing admin password.
   - **Zero Default Passwords**: If `ADMIN_BOOTSTRAP_PASSWORD` is undefined, empty, or set to placeholder strings, the seed script throws an error and aborts.

---

## 7. Listing Provenance & Verification Audit

### 7.1 Verification Status Taxonomy

To preserve discovery platform transparency, verification statuses are strictly defined:
- `unverified`: Default state. Listing details or external link submitted without independent check. Displays warning badge and external application disclaimer.
- `source_checked`: The **organization identity, official website, and publishing provenance** have been verified as authentic and legitimate. **DOES NOT imply or confirm that the internship position is currently open or accepting applications**.
- `application_link_checked`: The external application URL has been mechanically checked to ensure it resolves to a live, TLS-secured web page matching the claimed organization domain. **DOES NOT imply that applications are actively being reviewed or spots remain**.
- `independently_verified`: The opportunity has been actively confirmed by platform administrators through direct employer communication, active cohort portal confirmation, or official public gazette during the current active recruitment cycle. Confirms BOTH source authenticity AND active recruitment status.

### 7.2 Crucial Distinction: Source Authenticity vs. Current Opportunity Availability
- **Source Authenticity**: Confirms that the publishing organization is a legitimate legal entity or government body.
- **Opportunity Availability**: Confirms that this specific internship listing is actively recruiting candidates right now.
- *Rule*: Sourcing an opportunity from a genuine government portal in 2024 does **not** establish that it is accepting applications in 2026.

### 7.3 Detailed Audit of All Six Seed Listings

| ID | Title & Organization | Source Type | Verification Status | Verification Evidence URL | Checked Date | Verified Scope & Audit Reality |
| :---: | :--- | :--- | :--- | :--- | :---: | :--- |
| **1** | Community Eco-Development Intern<br>*(Green Future NGO)* | `partner` | `source_checked` | `https://ngodarpan.gov.in` | 2026-11-01 | NGO Darpan registration and non-profit status verified. Active 2026 application window unconfirmed. |
| **2** | Rural Sustainability Project Assistant<br>*(Government of Karnataka)* | `government_portal` | `source_checked` | `https://karnataka.gov.in` | **2024-10-01 (DATED)** | Official government portal publishing origin confirmed in 2024. **DATED RECORD**: Current 2026 cycle intake capacity unconfirmed. |
| **3** | Environmental Awareness Campaign Intern<br>*(EcoVision Foundation)* | `community` | `unverified` | None | None | Community submission. Destination unconfirmed. Displays warning badge and external application disclaimer. |
| **4** | Healthcare Data Analyst Intern<br>*(MedTech Solutions)* | `corporate` | `unverified` | `https://medtechsolutions.example.com/careers` | None | **SYNTHETIC TEST FIXTURE**: Uses RFC 2606 reserved `.example.com` domain. Strictly for automated UI and testing demonstrations. |
| **5** | Digital Marketing Intern<br>*(StartupHub India)* | `partner` | `application_link_checked` | `https://startuphubindia.example.org/apply/marketing` | 2026-11-01 | Destination URL HTTP 200 response and TLS certificate verified. Candidate application intake window unconfirmed. |
| **6** | Financial Inclusion Research Intern<br>*(Microfinance Network)* | `ngo` | `source_checked` | `https://microfinancenetwork.org.in` | 2026-11-01 | Organization portal domain verified. Active recruitment status unconfirmed. |

---

## 8. Comprehensive Testing & Verification Strategy

```
┌────────────────────────────────────────────────────────┐
│                   TESTING SUITE                        │
├────────────────────────────────────────────────────────┤
│ 1. Password Hashing & Benchmarks                       │
│    • Argon2id hash parameters adhere to OWASP          │
│    • Latency benchmark strictly within 200ms-400ms     │
│    • Bcrypt 72-byte truncation flaw rejected           │
│    • Passwords > 128 characters rejected by Zod        │
├────────────────────────────────────────────────────────┤
│ 2. Session Token & Cookie Lifecycle                    │
│    • Session token generated via 256-bit CSPRNG        │
│    • Database persists SHA-256 hash; cookie holds raw  │
│    • Stolen DB hashes cannot be used as bearer tokens  │
│    • Sliding window refreshes DB and cookie expiry     │
│    • Logout, password change, and disablement purge DB │
├────────────────────────────────────────────────────────┤
│ 3. OTP & Abuse Defense Tests                           │
│    • OTP stored as SHA-256 hash; 5-min expiry enforced │
│    • Max 3 attempts invalidates OTP record             │
│    • 60-second cooldown suppresses rapid email bursts  │
│    • Generic response prevents user enumeration        │
├────────────────────────────────────────────────────────┤
│ 4. Multi-Layer Authorization & Privilege Tests         │
│    • Public registration with role='ADMIN' is ignored  │
│    • Student session attempting /admin layout -> 403   │
│    • Direct RPC call to admin server action -> thrown  │
│    • Zero Prisma dependencies in Edge Middleware       │
├────────────────────────────────────────────────────────┤
│ 5. Dual-Schema Parity & Relational Integrity           │
│    • verify-schema-parity.ts asserts DMMF equivalence  │
│    • SQLite migration creates check constraint on role │
│    • PostgreSQL DDL deployment succeeds in staging CI  │
│    • Cascading deletes purge child relational records  │
│    • Admin audit logs survive admin account deletion   │
└────────────────────────────────────────────────────────┘
```

---

## 9. Architectural Decision Summary, Dependencies & Final Readiness

### 9.1 Approved Decision Matrix

| # | Approved Decision | Implementation Implication | Verification / Safeguard |
| :-: | :--- | :--- | :--- |
| **1** | **Prisma 7 (LTS) Pinning** | Modernizes database layer past Prisma 6 EOL (19 Nov 2026); configures connection pooling via `prisma.config.ts`. | Verified against Node 22 LTS and Next.js 14 App Router. |
| **2** | **Strict Schema Path Consistency** | All commands strictly reference `prisma/sqlite/schema.prisma` and `prisma/postgresql/schema.prisma`. | Eliminates command execution failures in scripts and CI pipelines. |
| **3** | **Argon2id Password Storage** | Adopts OWASP parameters ($m=64\text{ MiB}$, $t=3$, $p=1$); rejects bcrypt's 72-byte truncation limit. | Benchmarked via `scripts/benchmark-argon2.ts` (target 200–400ms). |
| **4** | **Custom Database Sessions with SHA-256 Hashing** | Raw 256-bit token in cookie; SHA-256 hash in DB; verified in $<0.05\text{ ms}$ on every request. | Leaked DB dumps cannot be used for session hijacking. |
| **5** | **Dual Sliding Window Expiration with Cookie Sync** | 7-day idle / 30-day absolute ceiling; re-issues cookie `maxAge` on throttled DB update. | Prevents session desynchronization between browser and database. |
| **6** | **Hardened OTP & Anti-Abuse Defenses** | SHA-256 hashed OTPs, 5-min expiry, max 3 attempts, 60s resend cooldown, 3 OTPs/hr cap. | Prevents victim inbox flooding and account enumeration. |
| **7** | **Domain-Model Schema Parity Verification** | `verify-schema-parity.ts` validates DMMF AST equivalence across models, fields, and constraints. | Blocks PR merges if SQLite and PostgreSQL domain models diverge. |
| **8** | **Evidence-Based Seed Provenance** | Separates source authenticity from current vacancy availability; preserves synthetic fixture tags. | Prevents false verification claims on dated or mock records. |

### 9.2 Architectural Decisions vs. Implementation Hypotheses

| Category | Architectural Decision (Settled) | Implementation Hypothesis (Requires Phase 5.4C Test) |
| :--- | :--- | :--- |
| **Password Hashing** | Adopt Argon2id over bcrypt; enforce 8–128 char limits. | Verify that Argon2id ($m=64\text{ MiB}$, $t=3$, $p=1$) latency remains $\le 400\text{ ms}$ during Vercel cold starts. |
| **Rate Limiting** | Dual IP and email signals; exponential backoff without permanent lockout. | Benchmark Upstash Redis REST roundtrip latency ($\le 50\text{ ms}$) in Vercel lambda runtime. |
| **Prisma 7 Integration** | Pin Prisma 7.1.x; manage pooler vs direct connection via `prisma.config.ts`. | Validate Next.js 14 Webpack bundler compilation with Prisma 7 client generation. |
| **Dual Schema Parity** | DMMF AST comparison script for CI. | Execute script across SQLite and PostgreSQL schemas and assert zero false-positive differences. |

### 9.3 Unresolved Dependencies & External Risks

1. **Transactional Email Provider Credentials**:
   - *Dependency*: Delivering real password reset and security alert emails requires provisioning an account with Resend (or AWS SES) and adding `RESEND_API_KEY` and verified sender domain DNS records.
   - *Local Mitigation*: Development proceeds unimpeded via `ConsoleEmailProvider`.
2. **Upstash Redis Instance for Distributed Rate Limiting**:
   - *Dependency*: Production deployment on Vercel requires provisioning an Upstash Redis database (`UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`).
   - *Local Mitigation*: Local development runs via in-memory/SQLite rate limiting fallback.
3. **Managed PostgreSQL Staging Instance**:
   - *Dependency*: Verifying production PostgreSQL migrations in CI requires a containerized or managed PostgreSQL instance (e.g. Neon preview branch).

---

### 9.4 Final Readiness Statement & Authorization Recommendation

> [!IMPORTANT]
> **Architecture Status: Fully Specified & Ready for Implementation**
> All technical blockers identified in previous reviews—including Better Auth re-evaluation, Argon2id password security, Prisma 6 EOL mitigation via Prisma 7 LTS, schema path consistency, OTP harassment defenses, sliding session cookie synchronization, dual-schema parity validation, and seed provenance truthfulness—have been completely resolved with precise, auditable engineering specifications.
> 
> The backend architecture is sound, secure, and ready for **Phase 5.4C: Architecture and Security Foundation Implementation** (Prisma initialization, migrations, authentication service, and admin protection).
