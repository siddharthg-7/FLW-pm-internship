# Phase 5.4B — Architecture and Security Foundation Specification

## Executive Summary

This document establishes the architecture, database schema, security boundaries, and implementation plan for **Phase 5.4** of **FLW PM Internship**. The platform's direction is affirmed as an **Internship Discovery Platform (Product Direction A)**.

This specification addresses the five critical architectural corrections identified in the Phase 5.4A review:
1. **Dual Database Architecture**: SQLite for local development and managed PostgreSQL for production, with an explicit account of provider differences and migration friction.
2. **Relational Normalization for SQLite Compatibility**: Eliminating unsupported scalar list fields (`String[]`) in favor of relational join tables (`StudentSkill`, `InternshipSkill`, `InternshipMandatoryEducation`, etc.) for all searchable and filterable attributes.
3. **Production-Grade Authentication**: Replacing improvised client/JWT concepts with established server-managed sessions, secure HTTP-only cookies, and maintained password hashing (`bcryptjs`).
4. **Immediate `/admin` Protection**: Implementing multi-layer authorization (middleware, layout guards, and server action role checks) before building the admin dashboard.
5. **Unified Identity Model**: Consolidating authentication into a single `User` entity with `STUDENT` and `ADMIN` roles, avoiding duplicated credential management.

---

## 1. Database Architecture & Deployment Strategy

### 1.1 Local Development vs. Production Deployment

```
┌────────────────────────────────────────────────────────┐
│                   LOCAL DEVELOPMENT                    │
│  Provider: SQLite (prisma/dev.db)                      │
│  • Zero-configuration, file-based relational store     │
│  • Fast, isolated execution within workspace           │
└──────────────────────────┬─────────────────────────────┘
                           │ Code & Schema Parity
                           ▼
┌────────────────────────────────────────────────────────┐
│                 PRODUCTION DEPLOYMENT                  │
│  Platform: Vercel (Next.js Serverless Environment)     │
│  Provider: Managed PostgreSQL (e.g. Neon / Supabase)   │
│  • Connection Pooling: PgBouncer / Neon connection pool│
│  • ACID compliance with durable network storage        │
└────────────────────────────────────────────────────────┘
```

### 1.2 Deployment Implications for Vercel Serverless

> [!WARNING]
> **Why SQLite Cannot Be Used in Vercel Production**
> - **Stateless Ephemeral Lambdas**: Vercel executes Next.js API routes and Server Actions in ephemeral serverless containers. The local container filesystem is read-only outside `/tmp`.
> - **Data Loss on Termination**: Writes to `/tmp/dev.db` do not persist across function invocations or regional instances. When a lambda freezes or terminates, all written data disappears.
> - **Lock Contention**: SQLite relies on POSIX advisory locks on a single file. Concurrent serverless instances executing database writes result in fatal `SQLITE_BUSY` lock errors.
> 
> Therefore, production deployment strictly requires a managed PostgreSQL instance with connection pooling.

### 1.3 Database-Specific Differences & Migration Non-Trivialities

Migrating between SQLite and PostgreSQL is **not** as simple as swapping `provider = "sqlite"` to `provider = "postgresql"`. The schema and query design must account for fundamental divergence:

| Technical Dimension | SQLite (Local Development) | PostgreSQL (Production) | Architecture Mitigation Strategy |
| :--- | :--- | :--- | :--- |
| **Scalar Lists (`String[]`)** | **Unsupported** in Prisma SQLite. Cannot store string arrays natively. | Native PostgreSQL `text[]` column. | **Relational Normalization**: Model skills, interests, and requirements as explicit 1:N relational tables. Fully compatible with both engines. |
| **Enums** | SQLite has no native `ENUM` type. Prisma emulates enums as `TEXT` with `CHECK` constraints. | Native `CREATE TYPE Role AS ENUM ('STUDENT', 'ADMIN')`. | Define Prisma `enum` types. Prisma automatically creates the correct DDL per provider. |
| **Case Sensitivity** | `LIKE` is case-insensitive for ASCII text by default; Unicode requires manual collation. | `LIKE` is case-sensitive; `ILIKE` is required for case-insensitivity. | Use Prisma's case-insensitive mode (`mode: 'insensitive'`) in all search queries. |
| **Datetime & Timezones** | Stored as text (ISO 8601 strings) or integer timestamps. No timezone awareness. | Native `TIMESTAMP WITH TIME ZONE`. | Store all timestamps in UTC (`DateTime @default(now())`). Format in IST (+05:30) exclusively at the presentation layer. |
| **ID Generation** | Uses autoincrement for integers. | Uses sequences for integers. | Use client-side CUIDs (`@default(cuid())`) across all models, ensuring provider-agnostic unique string identifiers. |
| **Connection Pooling** | Single file access; connection poolers cause file lock conflicts. | Essential for serverless functions to prevent exceeding max connection limits. | In development, use direct SQLite path. In production, configure `DATABASE_URL` (pooled) and `DIRECT_URL` (direct for Prisma migrations). |

### 1.4 Migration, Backup, and Recovery Strategy

1. **Development Migrations**:
   - Executed via `pnpm prisma migrate dev --name <migration_name>`.
   - Applied against `prisma/dev.db`.
2. **CI/CD Staging Verification**:
   - Before deploying schema changes to production, CI executes `pnpm prisma migrate deploy` against an ephemeral test PostgreSQL container to ensure DDL compatibility.
3. **Database Seeding**:
   - Controlled via `prisma/seed.ts` (`pnpm prisma db seed`).
   - Populates initial verified internship listings from `lib/internship-data.ts`.
   - Provisions the initial bootstrap administrator account using an environment variable (`INITIAL_ADMIN_PASSWORD`).
4. **Production Backups**:
   - Automated Daily Backups and Point-In-Time Recovery (PITR) configured via the managed PostgreSQL provider (e.g. Neon/Supabase).

---

## 2. Prisma Relational Data Model

### 2.1 Entity Relationship Diagram

```mermaid
erDiagram
    USER ||--o| STUDENT_PROFILE : owns
    USER ||--o{ SESSION : maintains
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

### 2.2 Prisma Schema Specification

```prisma
datasource db {
  provider  = "sqlite"
  url       = env("DATABASE_URL")
}

generator client {
  provider = "prisma-client-js"
}

enum Role {
  STUDENT
  ADMIN
}

// -------------------------------------------------------------
// 1. Identity & Session Model
// -------------------------------------------------------------

model User {
  id           String    @id @default(cuid())
  email        String    @unique
  passwordHash String
  role         Role      @default(STUDENT)
  isActive     Boolean   @default(true)
  createdAt    DateTime  @default(now())
  updatedAt    DateTime  @updatedAt

  studentProfile StudentProfile?
  sessions       Session[]
  auditLogs      AdminAuditLog[]

  @@index([email])
}

model Session {
  id           String   @id @default(cuid())
  sessionToken String   @unique
  userId       String
  expiresAt    DateTime
  createdAt    DateTime @default(now())

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId])
  @@index([sessionToken])
}

// -------------------------------------------------------------
// 2. Student & Academic Profile Model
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
  academicScore    Float?   // CGPA or percentage
  enrollmentNumber String?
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

  studentProfile          StudentProfile                 @relation(fields: [studentProfileId], references: [id], onDelete: Cascade)
  preferredLocations      StudentPreferredLocation[]
  preferredWorkModes      StudentPreferredWorkMode[]
  preferredWorkSchedules  StudentPreferredWorkSchedule[]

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
// 4. Internship & Requirements Model
// -------------------------------------------------------------

model Internship {
  id                     String    @id @default(cuid())
  title                  String
  organization           String
  organizationType       String    // "government" | "corporate" | "startup" | "ngo" | "other"
  description            String
  sector                 String
  workMode               String    // "remote" | "onsite" | "hybrid"
  location               String?
  engagementType         String    @default("internship") // "internship" | "job" | "contract"
  workSchedule           String    @default("full_time")  // "full_time" | "part_time"
  duration               String

  // Structured Compensation
  stipendAmount          Int?
  stipendCurrency        String    @default("INR")
  stipendPeriod          String    @default("month") // "hour" | "day" | "month" | "total"
  isPaid                 Boolean   @default(false)
  stipendRaw             String?   // Preserves ambiguous unparsed strings verbatim

  // Lifecycle and Deadlines
  applicationDeadline    String?   // Strict ISO or YYYY-MM-DD
  status                 String    @default("active") // "active" | "archived" | "draft"
  postedAt               DateTime  @default(now())
  updatedAt              DateTime  @updatedAt

  // Provenance & Verification
  sourceOrganization     String
  sourceType             String    // "official_organization" | "government_portal" | "partner" | "community" | "other"
  sourceUrl              String?
  officialApplicationUrl String?
  verificationStatus     String    @default("unverified") // "unverified" | "source_checked" | "application_link_checked" | "independently_verified"
  lastVerifiedAt         DateTime?

  // Relational Requirements
  mandatoryEducations    InternshipMandatoryEducation[]
  preferredEducations    InternshipPreferredEducation[]
  requiredSkills         InternshipSkill[]
  eligibleAcademicYears  InternshipAcademicYear[]
  savedByStudents        SavedInternship[]
  auditLogs              AdminAuditLog[]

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
// 5. Bookmarks & Admin Audit Trail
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
  adminId      String
  internshipId String?
  action       String   // "CREATE_LISTING" | "UPDATE_LISTING" | "VERIFY_LINK" | "ARCHIVE_LISTING"
  details      String?  // JSON metadata of change
  createdAt    DateTime @default(now())

  admin      User        @relation(fields: [adminId], references: [id], onDelete: Cascade)
  internship Internship? @relation(fields: [internshipId], references: [id], onDelete: SetNull)

  @@index([adminId])
  @@index([internshipId])
  @@index([action])
}
```

---

## 3. Authentication & Security Architecture

### 3.1 Authentication Library Evaluation

| Evaluation Criteria | NextAuth.js / Auth.js (v5) | Server-Managed Database Sessions (Recommended) | Iron Session |
| :--- | :--- | :--- | :--- |
| **Session Model** | Primarily JWT-oriented unless using DB adapters; credentials provider requires complex JWT callbacks | Direct relational `Session` table in database; instantaneous revocation | Encrypted stateless client cookies |
| **Instant Revocation** | Difficult with stateless JWTs | **Trivial** (`DELETE FROM Session WHERE id = ...`) | Impossible without a central denylist |
| **Next.js App Router Parity** | Undergoing breaking v5 transition; edge runtime complexity | Fully native Next.js Server Actions and `cookies()` API | Native, but stateless |
| **Complexity & Control** | High abstraction; verbose config | **Minimal, transparent, completely auditable** | Low, but lacks database session management |

### 3.2 Recommended Solution: Server-Managed Database Sessions with `bcryptjs`

We recommend a **transparent, database-backed session architecture** paired with standard Next.js Server Actions and `bcryptjs`:
1. **Password Hashing**: `bcryptjs` with salt round factor `12`. Maintained, constant-time comparison prevents timing attacks.
2. **Session Generation**: Cryptographically secure 256-bit random string via `crypto.randomBytes(32).toString('hex')`.
3. **Session Cookie Configuration**:
   - `name`: `__Host-session` (in production) / `flw_session` (in dev).
   - `httpOnly`: `true` (unreadable via client-side JavaScript, immune to XSS token theft).
   - `secure`: `true` (enforces HTTPS in production).
   - `sameSite`: `'lax'` (protects against CSRF on state-changing requests while supporting top-level navigation).
   - `path`: `'/'`.
   - `maxAge`: 7 days (rolling session expiration).
4. **Session Revocation**: Calling `logoutAction` directly deletes the `Session` record from the database and clears the cookie. Deleting or banning a user immediately invalidates all active sessions via foreign-key cascade.

### 3.3 Authorization & Protecting `/admin` Immediately

```mermaid
flowchart TD
    Req["Incoming Request (/admin or admin server action)"] --> M["Layer 1: Next.js Middleware (Edge Guard)"]
    M -->|No Session Cookie| RedirectLogin["Redirect -> /login?redirect=/admin"]
    M -->|Cookie Present| L["Layer 2: Server Layout / Route Guard"]
    L --> DBCheck["Query Database: Verify User Role"]
    DBCheck -->|role != 'ADMIN'| Forbidden["403 Forbidden / Redirect -> /"]
    DBCheck -->|role == 'ADMIN'| Render["Render Admin Component"]

    ActionReq["Admin Server Action Call"] --> ActionGuard["Layer 3: requireAdmin() Guard"]
    ActionGuard --> ActionDB["Verify Session & Role in DB"]
    ActionDB -->|Not Admin| ActionThrow["Throw Unauthorized Error"]
    ActionDB -->|Admin| ExecuteAction["Execute Database Mutation"]
```

#### Multi-Layer Defense Implementation:
1. **Layer 1: Edge Middleware (`middleware.ts`)**:
   - Intercepts `/admin/:path*`.
   - Checks for the presence of the session cookie. Unauthenticated requests are immediately redirected to `/login?redirect=/admin` before executing page bundles.
2. **Layer 2: Server Layout Guard (`app/admin/layout.tsx`)**:
   - Executes on the server. Fetches the active session from the database.
   - Enforces `session.user.role === 'ADMIN'`. If the user is a `STUDENT`, returns an immediate HTTP 403 Forbidden page.
3. **Layer 3: Server Action Guard (`requireAdmin()`)**:
   - Every administrative mutation (e.g. `createInternshipAction`, `verifyListingAction`) begins by calling `await requireAdmin()`.
   - Enforces role verification at the data mutation boundary, preventing direct invocation bypass.

#### Controlled Admin Provisioning:
> [!IMPORTANT]
> - Public registration (`/register`) **strictly assigns `role: Role.STUDENT`**. It accepts no role payload.
> - Admin accounts can **only** be provisioned via:
>   1. Initial system seeding (`prisma/seed.ts`) triggered by a secure server environment variable `INITIAL_ADMIN_PASSWORD`.
>   2. Explicit promotion by an existing authenticated `ADMIN` through an audited administrative mutation.

---

## 4. Student Onboarding & Progressive Discovery

### 4.1 Progressive Onboarding Philosophy

Students should never be forced through a 20-field registration form before exploring the platform. We adopt progressive discovery:

```
┌─────────────────────────────────────────────────────────────────┐
│                  1. Unauthenticated Visitor                     │
│  • Can browse all active listings on /internships               │
│  • Can run interactive recommendation scans on /                │
└────────────────────────────────┬────────────────────────────────┘
                                 │ Wants to save profile or bookmarks
                                 ▼
┌─────────────────────────────────────────────────────────────────┐
│                  2. Minimal Registration                        │
│  • Requires ONLY: Full Name, Email, Password                    │
│  • Creates User + StudentProfile (Role: STUDENT)                │
└────────────────────────────────┬────────────────────────────────┘
                                 │ Wants personalized match scores
                                 ▼
┌─────────────────────────────────────────────────────────────────┐
│                  3. Progressive Profile Completion              │
│  • Educational inputs: Degree, Year, Specialization (optional)  │
│  • Multi-skill picker: Selects relevant skill tags (optional)   │
│  • Preferences: Locations, Work mode, Min stipend (optional)    │
└─────────────────────────────────────────────────────────────────┘
```

### 4.2 Mapping Persistent Data to the Recommendation Engine

The recommendation engine built in Phase 5.2/5.3 is completely pure and deterministic. It requires **zero changes** to ingest data from Prisma:

```typescript
// Adapter pattern: maps Prisma relational entities to canonical StudentRecommendationProfile
export function mapStudentToRecommendationProfile(
  student: StudentProfileWithRelations,
): StudentRecommendationProfile {
  return {
    education: student.academic?.degree || undefined,
    currentYear: student.academic?.currentYear || undefined,
    academicScore: student.academic?.academicScore || undefined,
    skills: student.skills.length > 0 ? student.skills.map((s) => s.skillName) : undefined,
    interests: student.interests.length > 0 ? student.interests.map((i) => i.sectorName) : undefined,
    location: student.preferences?.preferredLocations[0]?.locationName || undefined,
  }
}
```

- **Preserving Missing vs. Empty Data**: If a student has not selected any skills (`student.skills.length === 0`), the adapter passes `skills: undefined`, allowing the scoring engine to normalize remaining weights to 100 without penalizing the student. If the student explicitly enters an empty list, it passes `skills: []`.

---

## 5. Privacy & Data Lifecycle

1. **Strict Data Minimization**:
   - The platform collects only attributes required for discovery routing and verification: Name, Email, Degree, Year, College, Skills, and Preferences.
   - **Prohibited Attributes**: The platform will never collect Aadhaar numbers, caste/religion identifiers, parent income certificates, or residential land records.
2. **Demographic Isolation**:
   - Contact numbers and location addresses are stored exclusively in `StudentProfile` for application redirection contexts and are strictly excluded from recommendation scoring algorithms.
3. **Right to Erasure (Account Deletion)**:
   - When a student requests account deletion from `/profile/settings`, the database executes `DELETE FROM User WHERE id = ...`.
   - Due to Prisma's `onDelete: Cascade` declarations, all corresponding records in `StudentProfile`, `AcademicProfile`, `StudentPreference`, `StudentSkill`, `StudentInterest`, `SavedInternship`, and `Session` are purged atomically.
   - Public internship listings and audit trail IDs remain intact without referencing orphaned personal data.

---

## 6. Implementation Sequence & Roadmap

### Phase 5.4 Milestones

```
Phase 5.4B: Architecture & Security Foundation (Current Design)
     │
     ▼
Phase 5.4C: Student Onboarding & Persistent Profile Management
  Stage 5.4C.1: Prisma schema creation & SQLite dev migration
  Stage 5.4C.2: Seed script for initial listings and bootstrap admin
  Stage 5.4C.3: Auth service (bcryptjs, session management, cookies)
  Stage 5.4C.4: Registration & Login Server Actions with validation
  Stage 5.4C.5: Immediate /admin route & action protection
  Stage 5.4C.6: Student Profile & Multi-Skill Tag Editor UI (/profile)
     │
     ▼
Phase 5.4D: Internship Discovery, Catalog & Recommendations
  Stage 5.4D.1: Dedicated /internships catalog with pagination & search
  Stage 5.4D.2: Dedicated /internships/[id] detail page with score breakdown
  Stage 5.4D.3: Profile-driven automatic recommendations
  Stage 5.4D.4: Bookmarks / Saved Internships functionality
     │
     ▼
Phase 5.4E: Administrative Listing & Provenance Management
  Stage 5.4E.1: Admin dashboard with computed metrics (no hardcoded stats)
  Stage 5.4E.2: Listing creation & edit forms with compensation & provenance
  Stage 5.4E.3: Source verification & lifecycle toggle (active/archived/draft)
  Stage 5.4E.4: Duplicate collision inspection UI
```

### Rollback Risks & Mitigation

| Rollback Risk | Impact | Pre-Implementation Mitigation |
| :--- | :--- | :--- |
| **Prisma migration failure in SQLite** | Local database corrupted or locked | Migration scripts verified locally; SQLite file is easily reset via `pnpm prisma db push` or restoring git-tracked seed data. |
| **Session cookie misconfiguration** | Users cannot stay logged in across routes | Enforce `SameSite='lax'` and conditionally toggle `secure: process.env.NODE_ENV === 'production'`. |
| **Admin lockout** | No admin can log in to manage listings | `prisma/seed.ts` provides a deterministic CLI mechanism to reset or create an administrator at any time. |

---

## 7. Architectural Decisions Requiring Approval & Unresolved Risks

### Decisions Requiring Approval:
1. **Embedded SQLite for Development vs. Managed PostgreSQL for Production**:
   - *Decision*: Adopt SQLite locally for developer ergonomics, and configure managed PostgreSQL (with pooling) for production deployment on Vercel.
2. **Relational Normalization over JSON/Scalar Lists**:
   - *Decision*: Model all multi-valued attributes (`StudentSkill`, `InternshipSkill`, etc.) as explicit relational tables rather than JSON strings or scalar arrays.
3. **Database-Backed Session Table with `bcryptjs`**:
   - *Decision*: Use transparent server-managed database sessions over stateless JWTs to guarantee instant session revocation.
4. **Immediate Admin Lockdown**:
   - *Decision*: Enforce role-based guards on `/admin` at the beginning of Phase 5.4C, before implementing administrative features.
5. **Unified User Identity**:
   - *Decision*: Use a single `User` table with a `Role` enum instead of bifurcated student and admin identity models.

### Unresolved Risks:
1. **Serverless Connection Spikes in Production**:
   - When deploying to production on Vercel, a high volume of concurrent lambda invocations can exhaust PostgreSQL direct connection pools. A connection pooler (e.g. Neon connection pooling or PgBouncer) must be provisioned alongside PostgreSQL.
2. **Database Seed Integrity**:
   - Transitioning the hardcoded `lib/internship-data.ts` into database seed records requires ensuring that all 6 existing listings map cleanly to the normalized relational tables without schema violations.
