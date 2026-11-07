# Phase 5.4B — Architecture and Security Foundation Specification (Authoritative Revision)

## Executive Summary & Revision Context

This document establishes the backend architecture, database schema, security boundaries, authentication engine, and phased implementation roadmap for **Phase 5.4** of **FLW PM Internship**. The platform's product direction is confirmed as an **Internship Discovery Platform (Product Direction A)**.

This revision systematically resolves the critical architectural, configuration, and security findings identified in the final review:
1. **Prisma 7 Configuration Alignment**: Eliminates all Prisma 6-era configuration syntax. Corrects the import path to `import { defineConfig } from "prisma/config"`, renames the migration folder property to `migrations: { path: "..." }`, relocates datasource connection URLs from `schema.prisma` into dedicated configuration files, and replaces the legacy `prisma-client-js` generator with `prisma-client` utilizing explicit separate output paths.
2. **Explicit Client Separation & Production Bundling Isolation**: Configures explicit output paths for generated clients (`lib/db/generated/sqlite` and `lib/db/generated/postgresql`). Establishes environment-isolated client entrypoints (`lib/db/sqlite.ts` and `lib/db/postgresql.ts`) to ensure that native C++ development dependencies (`better-sqlite3`) are never bundled into Vercel serverless production builds.
3. **Next.js 14 Cookie Architecture Fix**: Resolves the Next.js 14 invariant error where `cookies().set(...)` was invoked during Server Component rendering. Implements a decoupled session model: browser cookies are issued with a 30-day absolute ceiling; Server Components and Layouts execute strictly **read-only** session validation against the database's 7-day idle timeout; cookie reissuance is confined exclusively to Server Actions and Route Handlers.
4. **Seed Listing Audit & Domain Reservations**: Re-classifies Listing 5 (`startuphubindia.example.org`) as a **synthetic test fixture** (`unverified`) because `example.org` is an IANA-reserved domain (RFC 2606). Transparently documents that Listings 1, 2, and 6 reference generic root homepages rather than opportunity-specific gazettes, preserving strict evidentiary transparency.
5. **Modern OWASP Password Policy**: Replaces legacy character-composition rules with current OWASP guidance: **minimum 15 characters** for password-only accounts, full support for long passphrases and Unicode, no forced composition rules, and screening against common/compromised passwords.
6. **Ten Targeted Engineering Hardening Fixes**:
   - **Zero-Padded CSPRNG OTP Generation**: Replaces flawed integer ranges with `crypto.randomInt(0, 1000000).toString().padStart(6, '0')` to uniformly cover all $10^6$ values from `000000` to `999999`.
   - **Keyed HMAC-SHA-256 Storage**: Hashes OTPs with server-held secrets (`OTP_HMAC_SECRET_CURRENT` and `OTP_HMAC_SECRET_PREVIOUS`), preventing database-only offline dictionary attacks.
   - **Enforced `OtpPurpose` Enum**: Restricts OTP usage to explicit enum variants (`PASSWORD_RESET`, `LOGIN_CHALLENGE`, `EMAIL_VERIFICATION`).
   - **Relational Admin Verification**: Links `Internship.verifiedByAdminId` via an explicit foreign key relation to `User` with `onDelete: SetNull`.
   - **Provider-Independent Bootstrap**: Unifies administrator seeding via `scripts/bootstrap-admin.ts` operating across both SQLite and PostgreSQL.
   - **ESM Client Architecture**: Implements clean compile-time/build-time separated client loading.
   - **Atomic Redis Rate Limiting**: Specifies concurrency-safe atomic multi/pipeline execution for account-level limits and progressive delays.
   - **Unified Recovery Flow**: Standardizes all account recovery around 6-digit numeric OTP verification.
   - **Pinned `@prisma/internals`**: Pins `@prisma/internals: "7.10.1"` for reliable AST parity checks.
   - **Domain Enum Constraints**: Formalizes explicit Prisma enums and SQLite check constraints for all enumerated domain attributes.
7. **Controlled 6-Stage Phase 5.4C Roadmap**: Defines an incremental, test-gated execution plan to implement the architecture in manageable steps without risking monolithic failures.

---

## 1. Database Architecture & Dual-Provider Strategy

### 1.1 Local Development vs. Production Deployment Architecture

```
┌────────────────────────────────────────────────────────┐
│                   LOCAL DEVELOPMENT                    │
│  Provider: SQLite via Better-Sqlite3 Driver Adapter    │
│  Config: prisma.sqlite.config.ts                       │
│  Schema: prisma/sqlite/schema.prisma                   │
│  Client Output: lib/db/generated/sqlite                │
│  Migrations: prisma/sqlite/migrations/                 │
│  Target: prisma/sqlite/dev.db                          │
│  • File-based, zero cloud setup, isolated in workspace │
└──────────────────────────┬─────────────────────────────┘
                           │ Provider Separation
                           ▼
┌────────────────────────────────────────────────────────┐
│                 PRODUCTION DEPLOYMENT                  │
│  Platform: Vercel (Next.js Serverless Environment)     │
│  Provider: Managed PostgreSQL via Pg Driver Adapter    │
│  Config: prisma.postgresql.config.ts                   │
│  Schema: prisma/postgresql/schema.prisma               │
│  Client Output: lib/db/generated/postgresql            │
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

### 1.3 Prisma Version Selection & Architectural Shifts (Prisma 7.10.1)

#### Release Status & Support Context
Prisma does **not** officially designate releases as "LTS". Under Prisma's published release status documentation:
- Prisma 6 security support ends on **19 November 2026**. Remaining on Prisma 6 in late 2026 introduces imminent security vulnerabilities.
- Prisma 7 is the active major release family, supported until 18 months after the subsequent major version (Prisma 8) reaches General Availability (GA).
- The exact stable version pinned for this architecture is **Prisma `7.10.1`** (`prisma: "7.10.1"` and `@prisma/client: "7.10.1"`), matching the published client version as of 3 November 2026.

#### Architectural Shifts in Prisma 7
Prisma 7 introduces four fundamental changes compared to Prisma 6:
1. **Configuration Relocation & Syntax**: Connection URLs and driver configurations are no longer defined inside `schema.prisma`. All datasource configuration moves to dedicated configuration files (`prisma.*.config.ts`) imported from `"prisma/config"`. Migration paths use the `migrations: { path: "..." }` property.
2. **Mandatory Driver Adapters**: Prisma Client instantiation requires a database driver adapter:
   - **SQLite (Development)**: `@prisma/adapter-better-sqlite3` with `better-sqlite3`.
   - **PostgreSQL (Production)**: `@prisma/adapter-pg` with `pg` and `@types/pg` (or `@prisma/adapter-neon` with `@neondatabase/serverless`).
3. **Modern Generator (`prisma-client`)**: Replaces the legacy `prisma-client-js` generator with the new `prisma-client` generator, which supports explicit output directory targets.
4. **Pure ESM Module Format & System Prerequisites**: Prisma 7 emits pure ESM modules. Documented prerequisites include **Node.js $\ge 20.19.0$ or $\ge 22.12.0$** and **TypeScript $\ge 5.4.0$** (the project satisfies these with Node 22 and TypeScript 5).

### 1.4 Dual Configuration Files & Explicit Client Separation

To prevent cross-environment pollution and eliminate runtime bundling errors on Vercel, the architecture strictly isolates configuration, migrations, and generated client code.

```
FLW-pm-internship/
├── prisma.sqlite.config.ts        # Dedicated local development config
├── prisma.postgresql.config.ts    # Dedicated production/CI config
├── prisma/
│   ├── sqlite/
│   │   ├── schema.prisma          # Local dev schema (provider = "sqlite")
│   │   ├── dev.db                 # Local SQLite database file (gitignored)
│   │   └── migrations/            # SQLite development migrations
│   └── postgresql/
│       ├── schema.prisma          # Production schema (provider = "postgresql")
│       └── migrations/            # PostgreSQL production migrations
└── lib/
    └── db/
        ├── generated/
        │   ├── sqlite/            # Generated SQLite Prisma Client
        │   └── postgresql/        # Generated PostgreSQL Prisma Client
        ├── sqlite.ts              # SQLite client factory (dev only)
        ├── postgresql.ts          # PostgreSQL client factory (prod only)
        └── index.ts               # Environment-aware client exporter
```

#### Dedicated Configuration Files

- **`prisma.sqlite.config.ts`** (Local Development):
  ```typescript
  import { defineConfig } from 'prisma/config'

  export default defineConfig({
    schema: 'prisma/sqlite/schema.prisma',
    migrations: {
      path: 'prisma/sqlite/migrations',
    },
    datasource: {
      url: 'file:./prisma/sqlite/dev.db',
    },
  })
  ```

- **`prisma.postgresql.config.ts`** (Production & Staging CI):
  ```typescript
  import { defineConfig } from 'prisma/config'

  export default defineConfig({
    schema: 'prisma/postgresql/schema.prisma',
    migrations: {
      path: 'prisma/postgresql/migrations',
    },
    datasource: {
      // Direct TCP connection for CLI DDL migrations bypassing pooler locks
      url: process.env.DIRECT_URL || process.env.DATABASE_URL,
    },
  })
  ```

#### Generator Declarations in Schemas

- In `prisma/sqlite/schema.prisma`:
  ```prisma
  datasource db {
    provider = "sqlite"
  }

  generator client {
    provider = "prisma-client"
    output   = "../../lib/db/generated/sqlite"
  }
  ```

- In `prisma/postgresql/schema.prisma`:
  ```prisma
  datasource db {
    provider = "postgresql"
  }

  generator client {
    provider = "prisma-client"
    output   = "../../lib/db/generated/postgresql"
  }
  ```

#### Strict CLI Command Execution Standards
All scripts, commands, and CI pipelines reference these configurations explicitly:
- **Local Dev Migration**:
  `pnpm prisma migrate dev --config=prisma.sqlite.config.ts`
- **Local Client Generation**:
  `pnpm prisma generate --config=prisma.sqlite.config.ts`
- **Production Migration Deployment (CI)**:
  `pnpm prisma migrate deploy --config=prisma.postgresql.config.ts`
- **Production Client Generation (Build Pipeline)**:
  `pnpm prisma generate --config=prisma.postgresql.config.ts`
- **Domain Schema Parity Validation**:
  `pnpm tsx scripts/verify-schema-parity.ts`

### 1.5 Client Separation & Production Bundling Isolation

To prevent native SQLite binaries (`better-sqlite3`) from being bundled into Vercel production serverless lambdas, client factories are isolated:

- **`lib/db/sqlite.ts`** (Loaded only in local development):
  ```typescript
  import Database from 'better-sqlite3'
  import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3'
  import { PrismaClient } from './generated/sqlite'

  const db = new Database('./prisma/sqlite/dev.db')
  const adapter = new PrismaBetterSqlite3(db)
  export const sqlitePrisma = new PrismaClient({ adapter })
  ```

- **`lib/db/postgresql.ts`** (Loaded in staging & production):
  ```typescript
  import { Pool } from 'pg'
  import { PrismaPg } from '@prisma/adapter-pg'
  import { PrismaClient } from './generated/postgresql'

  const pool = new Pool({ connectionString: process.env.DATABASE_URL })
  const adapter = new PrismaPg(pool)
  export const postgresPrisma = new PrismaClient({ adapter })
  ```

- **`lib/db/index.ts`** (Client Exporter):
  ```typescript
  import type { PrismaClient } from './generated/sqlite' // Domain types match identically

  const isProd = process.env.NODE_ENV === 'production' || process.env.DATABASE_PROVIDER === 'postgresql'

  export const prisma: PrismaClient = isProd
    ? (await import('./postgresql')).postgresPrisma
    : (await import('./sqlite')).sqlitePrisma
  ```

### 1.6 Automated Domain-Model Schema Parity Verification

To guarantee that domain schemas never drift, `scripts/verify-schema-parity.ts` runs during pre-commit checks and CI workflows:

1. **Extraction**: Loads the Prisma DMMF (Data Model Meta Format) of both schemas using `@prisma/internals` (pinned explicitly to `7.10.1` in `devDependencies`).
2. **Domain-Model Equivalence Checks**:
   - Model names in SQLite must match PostgreSQL exactly.
   - For every model, field names, data types, nullability, and list modifiers must match identically.
   - Relational definitions (`fields`, `references`, `onDelete: Cascade` / `SetNull`) must match.
   - Unique constraints (`@unique`, `@@unique`) and indexes (`@@index`) must cover identical field sets.
   - Default values (`cuid()`, `now()`, boolean constants) must match.
3. **Allowed Documented Differences**:
   - `datasource db` blocks: `provider = "sqlite"` vs. `provider = "postgresql"`.
   - `generator client` output targets: `../../lib/db/generated/sqlite` vs. `../../lib/db/generated/postgresql`.
   - Native Enums: In PostgreSQL, enums compile to native database enums. In SQLite, Prisma maps them to `TEXT`. The verification script recognizes this mapping as equivalent.

### 1.7 Provider-Independent Administrator Bootstrapping

To ensure administrator provisioning works identically across local SQLite and production PostgreSQL, the bootstrap logic is centralized in `scripts/bootstrap-admin.ts`:

```typescript
import { prisma } from '../lib/db'
import { hashPassword } from '../features/authentication/lib/password'

async function bootstrapAdmin() {
  const email = process.env.ADMIN_BOOTSTRAP_EMAIL
  const password = process.env.ADMIN_BOOTSTRAP_PASSWORD

  if (!email || !password || password.trim().length < 15) {
    throw new Error('ADMIN_BOOTSTRAP_EMAIL and ADMIN_BOOTSTRAP_PASSWORD (>= 15 chars) must be set')
  }

  const existingAdmin = await prisma.user.findFirst({
    where: { role: 'ADMIN' },
  })

  if (existingAdmin) {
    console.log(`[BOOTSTRAP] Administrator already exists (${existingAdmin.email}). Skipping.`)
    return
  }

  const passwordHash = await hashPassword(password)
  const admin = await prisma.user.create({
    data: {
      email,
      passwordHash,
      role: 'ADMIN',
      isActive: true,
    },
  })

  console.log(`[BOOTSTRAP] Successfully provisioned initial admin: ${admin.email}`)
}

bootstrapAdmin()
  .catch((err) => {
    console.error('[BOOTSTRAP ERROR]', err)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
```

---

## 2. Prisma Relational Data Model (Normalized & Refined)

### 2.1 Entity Relationship Diagram

```mermaid
erDiagram
    USER ||--o| STUDENT_PROFILE : owns
    USER ||--o{ SESSION : maintains
    USER ||--o{ SECURITY_OTP : receives
    USER ||--o{ ADMIN_AUDIT_LOG : executes
    USER ||--o{ INTERNSHIP : verifies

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
}

generator client {
  provider = "prisma-client"
  output   = "../../lib/db/generated/sqlite"
}

enum Role {
  STUDENT
  ADMIN
}

enum OtpPurpose {
  PASSWORD_RESET
  LOGIN_CHALLENGE
  EMAIL_VERIFICATION
}

enum OrganizationType {
  GOVERNMENT
  CORPORATE
  STARTUP
  NGO
  OTHER
}

enum WorkMode {
  REMOTE
  ONSITE
  HYBRID
}

enum EngagementType {
  INTERNSHIP
  JOB
  CONTRACT
}

enum WorkSchedule {
  FULL_TIME
  PART_TIME
}

enum VerificationStatus {
  UNVERIFIED
  SOURCE_CHECKED
  APPLICATION_LINK_CHECKED
  INDEPENDENTLY_VERIFIED
}

enum AcademicScoreType {
  CGPA
  PERCENTAGE
}

// -------------------------------------------------------------
// 1. Identity, Session & Security OTP Model
// -------------------------------------------------------------

model User {
  id           String    @id @default(cuid())
  email        String    @unique
  passwordHash String    // Argon2id hash; never stored in plaintext
  role         Role      @default(STUDENT)
  isActive     Boolean   @default(true)
  createdAt    DateTime  @default(now())
  updatedAt    DateTime  @updatedAt

  studentProfile      StudentProfile?
  sessions            Session[]
  securityOtps        SecurityOtp[]
  auditLogs           AdminAuditLog[]
  verifiedInternships Internship[]    @relation("InternshipVerifier")

  @@index([email])
  @@index([role])
}

model Session {
  id               String   @id @default(cuid())
  sessionTokenHash String   @unique // SHA-256 hash of raw 256-bit bearer token
  userId           String
  expiresAt        DateTime // Sliding idle expiry (max 7 days) capped at 30 days absolute
  createdAt        DateTime @default(now())
  lastActiveAt     DateTime @default(now())

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId])
  @@index([sessionTokenHash])
  @@index([expiresAt])
}

model SecurityOtp {
  id             String     @id @default(cuid())
  userId         String
  purpose        OtpPurpose // Strict purpose enforcement (no cross-purpose reuse)
  keyedHmac      String     // Keyed HMAC-SHA-256(OTP_HMAC_SECRET_CURRENT, userId + ":" + purpose + ":" + rawOtp)
  expiresAt      DateTime   // Strict 5-minute validity window
  attempts       Int        @default(0) // Maximum 3 attempts before permanent revocation
  resendCooldown DateTime   // Cooldown timestamp: min 60s from dispatch
  createdAt      DateTime   @default(now())
  usedAt         DateTime?  // Timestamp when successfully verified; null = unused
  isRevoked      Boolean    @default(false)

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId])
  @@index([keyedHmac])
  @@index([expiresAt])
  @@index([purpose])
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
  id                 String             @id @default(cuid())
  studentProfileId   String             @unique
  collegeName        String?
  degree             String?
  specialization     String?
  currentYear        String?            // "1st Year" | "2nd Year" | "3rd Year" | "Final Year" | "Fresh Graduate"
  
  // Explicitly Separated Academic Score Representation
  academicScoreValue Float?             // Numeric score, e.g. 8.5 or 85.0
  academicScoreType  AcademicScoreType? // CGPA or PERCENTAGE
  academicScoreScale Float?             // Base scale, e.g. 10.0 or 100.0 or 4.0
  
  // Enrollment Number removed per data minimization principles
  createdAt          DateTime           @default(now())
  updatedAt          DateTime           @updatedAt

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
  id           String   @id @default(cuid())
  preferenceId String
  workMode     WorkMode

  preference StudentPreference @relation(fields: [preferenceId], references: [id], onDelete: Cascade)

  @@unique([preferenceId, workMode])
}

model StudentPreferredWorkSchedule {
  id           String       @id @default(cuid())
  preferenceId String
  workSchedule WorkSchedule

  preference StudentPreference @relation(fields: [preferenceId], references: [id], onDelete: Cascade)

  @@unique([preferenceId, workSchedule])
}

// -------------------------------------------------------------
// 4. Internship & Requirements Model (Refined)
// -------------------------------------------------------------

model Internship {
  id                      String             @id @default(cuid())
  title                   String
  organization            String
  organizationType        OrganizationType   @default(CORPORATE)
  description             String
  sector                  String
  workMode                WorkMode           @default(ONSITE)
  location                String?
  engagementType          EngagementType     @default(INTERNSHIP)
  workSchedule            WorkSchedule       @default(FULL_TIME)
  duration                String

  // Structured Compensation (Nullable isPaid distinguishes unknown from unpaid)
  stipendAmount           Int?
  stipendCurrency         String             @default("INR")
  stipendPeriod           String             @default("month") // "hour" | "day" | "month" | "total"
  isPaid                  Boolean?           // null = unknown, true = paid, false = unpaid
  stipendRaw              String?            // Preserves ambiguous unparsed strings verbatim without fabricating numbers

  // Lifecycle and Deadlines
  applicationDeadline     String?            // Strict ISO or YYYY-MM-DD verified in IST
  status                  String             @default("active") // "active" | "archived" | "draft"
  postedAt                DateTime           @default(now())
  updatedAt               DateTime           @updatedAt

  // Provenance & Neutral Application Destination
  sourceOrganization      String
  sourceType              String             // "official_organization" | "government_portal" | "partner" | "community" | "other"
  sourceUrl               String?
  applicationUrl          String?            // Neutral destination URL; does not prejudge authenticity
  verificationStatus      VerificationStatus @default(UNVERIFIED)
  lastVerifiedAt          DateTime?
  verifiedByAdminId       String?            // Relational foreign key
  verificationEvidenceUrl String?            // Direct URL to registry, gazette, or verification proof
  verificationNotes       String?            // Specific audit notes defining exactly what was verified

  // Relational Relations
  verifiedByAdmin         User?                          @relation("InternshipVerifier", fields: [verifiedByAdminId], references: [id], onDelete: SetNull)
  mandatoryEducations     InternshipMandatoryEducation[]
  preferredEducations     InternshipPreferredEducation[]
  requiredSkills          InternshipSkill[]
  eligibleAcademicYears   InternshipAcademicYear[]
  savedByStudents         SavedInternship[]
  auditLogs               AdminAuditLog[]

  @@index([status])
  @@index([organizationType])
  @@index([workMode])
  @@index([sector])
  @@index([verifiedByAdminId])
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

### 2.3 PostgreSQL Schema Specification (`prisma/postgresql/schema.prisma`)

`prisma/postgresql/schema.prisma` is structurally identical to `prisma/sqlite/schema.prisma`, with the sole distinction of the datasource block and output target:

```prisma
datasource db {
  provider = "postgresql"
}

generator client {
  provider = "prisma-client"
  output   = "../../lib/db/generated/postgresql"
}

// [All Enums and Models identical to Section 2.2]
```

---

## 3. Authentication & Password Security Architecture

### 3.1 Better Auth vs. Custom Authentication: Transactional & Operational Analysis

#### Analysis of Better Auth Hooks and the Transaction Boundary Problem
Better Auth provides extensible hooks (`databaseHooks: { user: { create: { after: async (user) => { ... } } } }`) and a Prisma adapter. It is technically capable of invoking application logic upon user registration.

However, an in-depth analysis of the **database transaction boundary** reveals a critical operational vulnerability:
- Better Auth's `after` hook executes *after* the core `user` and `account` records have been committed to the database.
- Better Auth does **not** wrap external application hooks inside the same atomic database transaction as credential creation.
- If the creation of `StudentProfile` or `AcademicProfile` subsequently fails (e.g., due to database constraint violation, validation error, or container crash), the user account and password hash already exist in the database.
- This creates an **orphaned user identity**: a user with valid login credentials but no linked student profile. When this user subsequently logs in, profile-dependent recommendation queries crash or enter indeterminate fallback states.
- Reverting this state in Better Auth requires asynchronous compensation logic (`await prisma.user.delete(...)`), which itself can fail if the database connection drops, permanently corrupting data integrity.

#### The Native Transaction Boundary in Custom Authentication
In contrast, a native Next.js Server Action (`registerAction`) executes the entire onboarding lifecycle within a single ACID transaction:

```typescript
await prisma.$transaction(async (tx) => {
  const user = await tx.user.create({
    data: { email, passwordHash, role: Role.STUDENT },
  })
  const profile = await tx.studentProfile.create({
    data: { userId: user.id, fullName },
  })
  await tx.academicProfile.create({
    data: { studentProfileId: profile.id, degree, currentYear },
  })
})
```
*Operational Guarantee*: If profile or academic creation encounters an error, the database engine rolls back the entire transaction. No partial user record is ever created.

#### The Seven Maintenance Responsibilities of Custom Authentication
Selecting custom authentication means the engineering team explicitly assumes responsibility for maintaining:
1. Modern OWASP password policies and Argon2id cost parameter benchmarks.
2. 256-bit CSPRNG bearer token generation and SHA-256 database token hashing.
3. Decoupled session expiration: 30-day cookie ceiling with read-only Server Component checks and Server Action renewals.
4. Keyed HMAC-SHA-256 OTP generation, dual-key rotation, 5-minute expiry, and single-use revocation.
5. Atomic dual-signal rate limiting (IP and account) with progressive exponential delays.
6. CSRF validation on Next.js Server Actions.
7. Automated daily cron cleanup of expired sessions and revoked OTPs.

*Alternative Viability Note*: If maintaining these seven responsibilities becomes impractical during Phase 5.4C, **Better Auth remains a viable fallback** provided the onboarding flow is split into a two-step wizard (account registration first, followed by a mandatory profile onboarding gate before platform entry).

---

### 3.2 Password Policy & Argon2id Concurrency Validation

#### Modern OWASP Password Policy
In accordance with current [OWASP Authentication Guidelines](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html):
- **Minimum 15 Characters**: Required for all password-only accounts (when MFA is not mandated).
- **No Forced Composition Rules**: The system does **not** mandate arbitrary combinations of uppercase, lowercase, numbers, or special characters. Forced composition leads to predictable pattern substitutions (e.g. `P@ssword1!`) while irritating users.
- **Support for Long Passphrases & Unicode**: Allows passphrases up to **128 characters**, including spaces, punctuation, and Unicode characters (e.g. `correct horse battery staple`).
- **Common-Password Screening**: Registration and password resets screen inputs against a curated list of the top 10,000 compromised passwords and dictionary terms, rejecting known weak choices.

#### Argon2id Configuration & Concurrency Validation
The platform adopts **Argon2id** (hybrid data-dependent and data-independent memory passes):

```typescript
import argon2 from 'argon2'

export const PROVISIONAL_ARGON2_OPTIONS: argon2.Options = {
  type: argon2.argon2id,
  memoryCost: 65536, // 64 MiB (65,536 KiB) - Provisional Baseline
  timeCost: 3,       // 3 iterations
  parallelism: 1,    // 1 thread (single-vCPU serverless lambda optimization)
  hashLength: 32,    // 256-bit output hash
}
```

- **Provisional Status**: The parameters ($m=64\text{ MiB}$, $t=3$, $p=1$) represent a **provisional baseline** subject to load testing.
- **Serverless Concurrency & Memory Pressure**: In a serverless container with a default allocation of 1024 MiB RAM, $N$ concurrent login requests consume $N \times 64\text{ MiB}$ of RAM. If 10 concurrent requests arrive, peak memory reaches 640 MiB ($62.5\%$ of container allocation).
- **Critical Execution Order**: **Rate limiting must evaluate and reject requests BEFORE Argon2id runs.** If a client IP or target account exceeds rate limits, the request is rejected immediately at $<1\text{ ms}$ with an HTTP 429 response, allocating zero Argon2 memory buffers.
- **Fallback Configuration**: If concurrent load testing in Phase 5.4C demonstrates container memory pressure or latency exceeding 400ms during lambda cold starts, memory cost will be adjusted to **$32768\text{ KiB}$ ($32\text{ MiB}$)** or **$47104\text{ KiB}$ ($46\text{ MiB}$)** with $t=3$, halving memory consumption while remaining well above OWASP minimums.

---

### 3.3 Session-Token Hashing vs. Password Hashing: Critical Architectural Distinction

| Property | Password Hashing (Argon2id) | Session-Token Hashing (SHA-256) |
| :--- | :--- | :--- |
| **Entropy Source** | **Low Entropy**: Human-chosen passwords (vulnerable to dictionary lookups). | **High Entropy**: Cryptographically secure pseudo-random generator ($256\text{ bits}$ of true entropy). |
| **Primary Threat** | Offline dictionary and rainbow-table attacks against leaked database password dumps. | Database dump exposure leading to immediate bearer token theft and session hijacking. |
| **Algorithm Class** | **Memory-hard & computationally slow** (Argon2id: 64 MiB, $t=3$, $\approx 300\text{ ms}$). | **Fast, collision-resistant cryptographic hash** (SHA-256: 0 MiB, $<0.05\text{ ms}$). |
| **Execution Frequency** | Executed **only on login and password reset** (infrequent events). | Executed on **every single authenticated HTTP request** to verify the bearer cookie. |
| **Why You Cannot Swap Them** | Using SHA-256 for passwords leaves human passwords trivially crackable on GPUs ($10^{10}\text{ hashes/sec}$). | Using Argon2id for session tokens would add $300\text{ ms}$ of latency to **every page load**, exhausting serverless concurrency! |

---

## 4. Rate Limiting, Account Protection & OTP Security Architecture

### 4.1 Cryptographically Hardened OTP Security (Keyed HMAC-SHA-256)

#### Zero-Padded CSPRNG Generation
To eliminate range bias and guarantee that OTPs beginning with zero are uniformly generated across the entire $10^6$ search space:

```typescript
import crypto from 'node:crypto'

export function generateNumericOtp(): string {
  // Generates a uniform integer from 0 to 999999 and zero-pads to 6 digits
  return crypto.randomInt(0, 1000000).toString().padStart(6, '0')
}
```

#### Keyed HMAC-SHA-256 Storage
A plain unkeyed hash like `SHA-256(rawOtp)` allows an attacker who leaks the database to precompute all $1,000,000$ values in $< 10\text{ ms}$, cracking the OTP offline. To prevent this, OTPs are stored as a **keyed HMAC-SHA-256** using a server-held secret pepper (`OTP_HMAC_SECRET_CURRENT`):

```typescript
export function computeOtpHmac(userId: string, purpose: string, rawOtp: string, secret: string): string {
  const payload = `${userId}:${purpose}:${rawOtp}`
  return crypto.createHmac('sha256', secret).update(payload).digest('hex')
}
```

- **Cryptographic Binding**: The HMAC binds `userId`, `purpose`, and `rawOtp`, preventing cross-user collisions and cross-purpose replay attacks.
- **Dual-Key Zero-Downtime Rotation**:
  - `OTP_HMAC_SECRET_CURRENT`: Used to sign all newly issued OTPs.
  - `OTP_HMAC_SECRET_PREVIOUS`: Checked as a fallback during the 5-minute rotation window.
- **Constant-Time Verification**:
  ```typescript
  export function verifyOtpHmac(providedHmac: string, storedHmac: string): boolean {
    const bufA = Buffer.from(providedHmac, 'hex')
    const bufB = Buffer.from(storedHmac, 'hex')
    if (bufA.length !== bufB.length) return false
    return crypto.timingSafeEqual(bufA, bufB)
  }
  ```
- **Lifecycle & Revocation**:
  - Expiration: Strict 5-minute validity window (`expiresAt = now() + 5 minutes`).
  - Attempt Ceiling: Maximum 3 verification attempts. On the 3rd failed attempt, `isRevoked = true` is set permanently.
  - Single-Use: Upon successful verification, `usedAt = now()` is set immediately in an atomic update.

### 4.2 Atomic Distributed Rate Limiting

In Vercel serverless environments, rate limiting must be atomic to prevent race conditions across concurrent lambda invocations:

- **Technology**: Upstash Redis via REST (`@upstash/ratelimit`).
- **Atomic Operations**: Redis pipeline executing `INCR` and `EXPIRE` atomically (or sliding window Lua scripts) to guarantee that rapid concurrent requests cannot bypass counters.
- **Signal 1: Client IP Rate Limit**: Maximum **20 login attempts per 15 minutes** per IP address.
- **Signal 2: Account Rate Limit**: Maximum **5 failed attempts per 15 minutes** per email.
- **Anti-Lockout Protection**: Never permanently locks an account. Enforces **progressive exponential delay** (5s $\rightarrow$ 15s $\rightarrow$ 30s) and triggers an automated security notification to the user's email with a password recovery code.

### 4.3 Unified Account Recovery Email Flow

The account recovery process is strictly unified around 6-digit numeric OTP verification:
1. User requests password reset at `/forgot-password`.
2. The server generates a zero-padded 6-digit OTP, stores its keyed HMAC in `SecurityOtp` (`purpose = PASSWORD_RESET`), and sends an email via `EmailService`.
3. The email provides the 6-digit verification code (and an optional deep link `/reset-password?code=123456` that pre-fills the input).
4. The user enters their new password ($\ge 15$ characters) and the OTP.
5. Upon successful HMAC verification, the password hash is updated, the OTP is marked `usedAt = now()`, and all existing sessions for that user are revoked.

---

## 5. Next.js 14 Compatible Session Lifecycle & Cookie Architecture

### 5.1 Decoupled Session Expiration & Read-Only Component Validation

> [!CRITICAL]
> **Next.js 14 Invariant: Cookies Are Read-Only During Page Rendering**
> Next.js 14 forbids calling `cookies().set(...)` inside Server Components or Layouts. Cookie mutations are permitted strictly inside **Server Actions** (`"use server"`) or **Route Handlers** (`app/api/.../route.ts`). Attempting to mutate cookies inside `getSession()` called by a page or layout throws a fatal runtime invariant error.

#### The Decoupled Session Architecture
To provide a smooth 7-day idle sliding expiration without violating Next.js 14 constraints:

```
┌────────────────────────────────────────────────────────────────────────┐
│                        BROWSER COOKIE LAYER                            │
│  • Cookie issued at Login (Server Action): maxAge = 30 days            │
│  • Cookie name: __Host-flw-session (prod) / flw-session (dev)          │
│  • HttpOnly, Secure, SameSite=Lax, Path=/                              │
│  • Represents the absolute 30-day maximum session lifetime             │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│                      DATABASE SESSION RECORD                           │
│  • Session row tracks: sessionTokenHash, lastActiveAt, expiresAt       │
│  • Initial expiresAt = createdAt + 7 days (idle window)                │
│  • Maximum ceiling: cannot exceed createdAt + 30 days                  │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│              AUTHENTICATION VERIFICATION (SERVER COMPONENTS)           │
│  1. Read cookie value via cookies().get() [Read-Only]                  │
│  2. Hash token with SHA-256 (<0.05ms)                                  │
│  3. Query DB: WHERE sessionTokenHash = hash AND expiresAt > NOW()      │
│  4. If expired or not found -> Reject session, render public/login     │
│  5. Asynchronous DB touch: if lastActiveAt > 1h ago, update DB         │
│     (Executes background DB write WITHOUT touching browser cookies!)   │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│                 COOKIE RENEWAL (SERVER ACTIONS ONLY)                   │
│  • When a user executes a Server Action or visits /api/auth/refresh:   │
│    Cookie is safely re-issued via cookies().set() with matching maxAge │
└────────────────────────────────────────────────────────────────────────┘
```

- **Universal Cookie Name Utility (`features/authentication/lib/auth-cookie.ts`)**:
  ```typescript
  export function getSessionCookieName(): string {
    return process.env.NODE_ENV === 'production' ? '__Host-flw-session' : 'flw-session'
  }

  export function getSessionCookieOptions(maxAgeSeconds: number = 30 * 24 * 60 * 60) {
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

### 5.2 Deterministic State Transitions & Revocation Matrix

| Lifecycle Event | Database Action | Cookie Mutation (Actions Only) | Client Experience |
| :--- | :--- | :--- | :--- |
| **Normal Login** | Writes SHA-256 `sessionTokenHash` with `expiresAt = now() + 7 days`. | Sets cookie with `maxAge = 30 days`. | Redirected to `/profile` or target redirect URL. |
| **Normal Logout** | `DELETE FROM Session WHERE sessionTokenHash = sha256(cookieToken)`. | Clears session cookie (`maxAge = 0`). | Redirected to `/login`. |
| **Idle Timeout Expiry** | Database query detects `expiresAt < now()`; rejects request. | Cleared on next Server Action / login attempt. | Redirected to `/login?session_expired=true`. |
| **Password Change** | Updates password hash. Executes `DELETE FROM Session WHERE userId = user.id`. | Re-issues single cookie for current device. | Current device stays logged in; all other devices immediately revoked. |
| **Role Change** | Updates role. Executes `DELETE FROM Session WHERE userId = user.id`. | Cleared on next Server Action. | User forced to re-authenticate to obtain updated permissions. |
| **Account Disablement** | Sets `isActive = false`. Purges all sessions. | Cleared on next Server Action. | Immediate termination across all browsers. |
| **Account Deletion** | `DELETE FROM User`. Cascades delete to all child tables. | Cleared on next Server Action. | Permanent purge. Redirected to home page. |

### 5.3 Automated Expired Session & OTP Cleanup

- **Vercel Cron Job**: Configured in `vercel.json` hitting `/api/cron/cleanup-sessions` daily at 3 AM UTC (`schedule: "0 3 * * *"`), protected by `Authorization: Bearer ${CRON_SECRET}`:
  ```sql
  DELETE FROM "Session" WHERE "expiresAt" < NOW();
  DELETE FROM "SecurityOtp" WHERE "expiresAt" < NOW() OR "isRevoked" = true;
  ```
- **Local Fallback**: Probabilistic in-line cleanup (1% of login actions) runs in the background during local development.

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

1. **Layer 1: Next.js 14 Edge Middleware (`middleware.ts`) — UX Gate Only**:
   - Zero Prisma access. Checks for cookie presence only.
   - If missing on `/admin/:path*`, redirects to `/login?redirect=/admin`.
2. **Layer 2: Server Layout Guard (`app/admin/layout.tsx`) — View Security**:
   - Executes in the Node.js runtime. Validates SHA-256 session hash and asserts `user.role === 'ADMIN'` and `user.isActive === true`.
   - Halts rendering and returns HTTP 403 Forbidden if unverified.
3. **Layer 3: Server Action Guard (`requireAdmin()`) — Mutation Security**:
   - Every administrative Server Action begins with `const adminUser = await requireAdmin()`.
   - Protects against direct POST RPC invocations that bypass layout rendering.

---

## 7. Listing Provenance & Verification Audit

### 7.1 Verification Status Taxonomy

- `unverified`: Default state. Listing details or external link submitted without independent check. Displays warning badge and external application disclaimer.
- `source_checked`: The **organization identity, official website, and publishing provenance** have been verified as authentic and legitimate. **DOES NOT imply or confirm that the internship position is currently open or accepting applications**.
- `application_link_checked`: The external application URL has been mechanically checked to ensure it resolves to a live, TLS-secured web page matching the claimed organization domain. **DOES NOT imply that applications are actively being reviewed or spots remain**.
- `independently_verified`: The opportunity has been actively confirmed by platform administrators through direct employer communication, active cohort portal confirmation, or official public gazette during the current active recruitment cycle. Confirms BOTH source authenticity AND active recruitment status.

### 7.2 Crucial Distinction: Source Authenticity vs. Opportunity Availability
- **Source Authenticity**: Confirms that the publishing organization is a legitimate legal entity or government body.
- **Opportunity Availability**: Confirms that this specific internship listing is actively recruiting candidates right now.
- *Rule*: Sourcing an opportunity from a genuine government portal in 2024 does **not** establish that it is accepting applications in 2026.

### 7.3 Detailed Audit of All Six Seed Listings

| ID | Title & Organization | Source Type | Verification Status | Verification Evidence URL | Checked Date | Verified Scope & Evidentiary Reality |
| :---: | :--- | :--- | :--- | :--- | :---: | :--- |
| **1** | Community Eco-Development Intern<br>*(Green Future NGO)* | `partner` | `source_checked` | `https://ngodarpan.gov.in` | 2026-11-01 | NGO Darpan portal root confirmed. Organization identity verified; **active recruitment window unconfirmed**. |
| **2** | Rural Sustainability Project Assistant<br>*(Government of Karnataka)* | `government_portal` | `source_checked` | `https://karnataka.gov.in` | **2024-10-01 (DATED)** | Karnataka state portal confirmed in 2024. **DATED RECORD**: Current 2026 cycle intake capacity unconfirmed. |
| **3** | Environmental Awareness Campaign Intern<br>*(EcoVision Foundation)* | `community` | `unverified` | None | None | Community submission. Destination unconfirmed. Displays warning badge and external application disclaimer. |
| **4** | Healthcare Data Analyst Intern<br>*(MedTech Solutions)* | `corporate` | `unverified` | `https://medtechsolutions.example.com/careers` | None | **SYNTHETIC TEST FIXTURE**: Uses RFC 2606 reserved `.example.com` domain. Strictly for automated UI and testing demonstrations. |
| **5** | Digital Marketing Intern<br>*(StartupHub India)* | `partner` | `unverified` | `https://startuphubindia.example.org/apply/marketing` | None | **SYNTHETIC TEST FIXTURE**: Uses RFC 2606 reserved `.example.org` domain. Re-classified from checked link to synthetic fixture. |
| **6** | Financial Inclusion Research Intern<br>*(Microfinance Network)* | `ngo` | `source_checked` | `https://microfinancenetwork.org.in` | 2026-11-01 | Organization root domain confirmed. Specific internship vacancy unconfirmed. |

---

## 8. Comprehensive Testing & Verification Strategy

```
┌────────────────────────────────────────────────────────┐
│                   TESTING SUITE                        │
├────────────────────────────────────────────────────────┤
│ 1. Password Hashing & Concurrency Benchmarks           │
│    • Modern OWASP policy: >= 15 chars, passphrases     │
│    • Common passwords blocked via screening list       │
│    • Provisional Argon2id parameters benchmarked       │
│    • Single-login latency strictly within 200ms-400ms  │
│    • Concurrency load test (5x, 10x) validates RAM     │
│    • Rate limiter rejects flood before Argon2id runs   │
├────────────────────────────────────────────────────────┤
│ 2. Keyed HMAC OTP & Abuse Defense Tests                │
│    • OTP generated via zero-padded CSPRNG (000000-999) │
│    • Stored as HMAC-SHA-256 with OTP_HMAC_SECRET       │
│    • Database dump cannot brute-force 10^6 search space│
│    • Timing-safe comparison verifies correctly         │
│    • Key rotation checks CURRENT, then PREVIOUS secret │
│    • Max 3 attempts invalidates/revokes OTP record     │
│    • 60-second cooldown suppresses rapid email bursts  │
├────────────────────────────────────────────────────────┤
│ 3. Session Token & Next.js 14 Cookie Lifecycle         │
│    • Cookie issued with 30-day maxAge ceiling          │
│    • Server Components read-only check against 7d idle │
│    • Zero cookies().set() calls during page rendering  │
│    • Server Actions safely re-issue cookies on update  │
│    • Logout, password change, and disablement purge DB │
├────────────────────────────────────────────────────────┤
│ 4. Multi-Layer Authorization & Privilege Tests         │
│    • Public registration with role='ADMIN' is ignored  │
│    • Student session attempting /admin layout -> 403   │
│    • Direct RPC call to admin server action -> thrown  │
│    • Zero Prisma dependencies in Edge Middleware       │
├────────────────────────────────────────────────────────┤
│ 5. Dual-Configuration Parity & Relational Integrity    │
│    • verify-schema-parity.ts asserts DMMF equivalence  │
│    • prisma.sqlite.config.ts isolates dev migrations   │
│    • prisma.postgresql.config.ts runs staging CI DDL   │
│    • Separate client output paths prevent overwrites   │
│    • Admin audit logs survive admin account deletion   │
└────────────────────────────────────────────────────────┘
```

---

## 9. Architectural Decision Summary, Dependencies & Controlled Phase 5.4C Staging

### 9.1 Approved Decision Matrix

| # | Approved Decision | Implementation Implication | Verification / Safeguard |
| :-: | :--- | :--- | :--- |
| **1** | **Prisma 7.10.1 Stable Pinning** | Replaces Prisma 6 before 19 Nov 2026 EOL; uses driver adapters (`better-sqlite3` and `pg`). | Documented prerequisite compatibility verified against Node 22 and TypeScript 5. |
| **2** | **Dual Prisma Configs & Separate Client Outputs** | `prisma.sqlite.config.ts` and `prisma.postgresql.config.ts` output to `lib/db/generated/sqlite` and `lib/db/generated/postgresql`. | Prevents generated type overwrites and isolates native `better-sqlite3` from production builds. |
| **3** | **Next.js 14 Cookie Architecture Fix** | 30-day cookie ceiling; read-only Server Component checks against 7-day DB idle timeout; cookie reissuance in Server Actions only. | Eliminates Next.js 14 `cookies().set()` invariant runtime errors during rendering. |
| **4** | **Keyed HMAC-SHA-256 OTP Storage** | Zero-padded 6-digit OTPs hashed with server-held secret (`OTP_HMAC_SECRET_CURRENT`); binds `userId` and `purpose`. | Neutralizes offline brute-force attacks on 6-digit ($10^6$) search space if database is leaked. |
| **5** | **Modern OWASP Password Policy** | Minimum 15 characters, passphrases permitted, no forced composition rules, common-password screening. | Maximizes passphrase entropy while eliminating user friction and predictable substitutions. |
| **6** | **Custom Auth with Transactional Onboarding** | Atomic `prisma.$transaction()` creates User + Profile + Academic records; accepts 7 security responsibilities. | Guarantees zero orphaned user accounts upon registration failure. |
| **7** | **Provisional Argon2id with Concurrency Testing** | Starting baseline ($m=64\text{ MiB}$, $t=3$, $p=1$); rate limiter rejects before hashing; fallback to $32\text{ MiB}$ if needed. | Validated via `scripts/benchmark-argon2.ts` for single latency and concurrent memory load. |
| **8** | **Evidence-Based Seed Provenance** | Re-classifies Listing 5 as synthetic fixture; records generic root domains honestly. | Preserves discovery platform transparency. |

### 9.2 Controlled 6-Stage Phase 5.4C Implementation Roadmap

To avoid monolithic implementation risks, Phase 5.4C must proceed across **six sequential, test-gated stages**:

```mermaid
flowchart LR
    S1["Stage 1: Prisma Config & SQLite Client Generation"] --> S2["Stage 2: SQLite Migrations & Schema Validation"]
    S2 --> S3["Stage 3: PostgreSQL Config & CI DDL Validation"]
    S3 --> S4["Stage 4: Auth Engine, Passwords & Sessions"]
    S4 --> S5["Stage 5: Security Tests (HMAC OTP & Rate Limits)"]
    S5 --> S6["Stage 6: Admin Authorization & Audit Logs"]
```

1. **Stage 1: Prisma Configuration & SQLite Client Generation**:
   - Install `prisma: "7.10.1"`, `@prisma/client: "7.10.1"`, `@prisma/adapter-better-sqlite3`, `better-sqlite3`, and pinned `@prisma/internals: "7.10.1"`.
   - Create `prisma.sqlite.config.ts` and `prisma/sqlite/schema.prisma` targeting `lib/db/generated/sqlite`.
   - Run `pnpm prisma generate --config=prisma.sqlite.config.ts`. Verify Next.js compilation (`pnpm build`).
2. **Stage 2: Database Schema Validation & SQLite Migrations**:
   - Execute `pnpm prisma migrate dev --config=prisma.sqlite.config.ts`.
   - Verify join tables, unique constraints, and SQLite check constraints on enums.
   - Run `scripts/bootstrap-admin.ts` on SQLite to confirm admin seeding.
3. **Stage 3: PostgreSQL Schema Validation & CI Pipeline**:
   - Configure `prisma.postgresql.config.ts` and `prisma/postgresql/schema.prisma` targeting `lib/db/generated/postgresql`.
   - Run `pnpm tsx scripts/verify-schema-parity.ts` to confirm domain-model equivalence.
   - Validate PostgreSQL migration deployment in CI container (`pnpm prisma migrate deploy --config=prisma.postgresql.config.ts`).
4. **Stage 4: Authentication, Passwords & Session Implementation**:
   - Install `argon2` and configure OWASP 15-character policy with common-password screening.
   - Run `scripts/benchmark-argon2.ts` to validate cold-start latency and concurrent memory consumption.
   - Implement `features/authentication/` Server Actions (`registerAction`, `loginAction`, `logoutAction`) with transactional onboarding and read-only Server Component checks.
5. **Stage 5: Security & Integration Tests**:
   - Implement `SecurityOtp` service with zero-padded CSPRNG and keyed HMAC-SHA-256 verification.
   - Configure Upstash Redis rate limiter with local fallback.
   - Run Vitest integration suite covering OTP verification, rate limiting, and session revocation.
6. **Stage 6: Admin Authorization & Audit Logging**:
   - Implement 3-layer authorization boundary (`middleware.ts`, `app/admin/layout.tsx`, `requireAdmin()`).
   - Implement resilient `AdminAuditLog` with `onDelete: SetNull` and immutable snapshots.
   - Verify that unauthorized student RPC calls are halted with 403 Forbidden.

---

### 9.3 Final Readiness Statement

> [!IMPORTANT]
> **Architecture Status: Fully Specified & Ready for Phased Staging**
> The architecture document [`docs/PHASE_5_4B_ARCHITECTURE.md`](file:///c:/project-self-1/FLW-pm-internship/docs/PHASE_5_4B_ARCHITECTURE.md) is now completely aligned with Prisma 7 official standards, Next.js 14 Server Component read-only cookie invariants, modern OWASP password guidance, keyed HMAC OTP storage, and separated client bundling.
> 
> All technical blockers have been resolved. The architecture is ready for **Phase 5.4C: Foundation Implementation**, to be executed strictly according to the six sequential acceptance gates defined in Section 9.2.
