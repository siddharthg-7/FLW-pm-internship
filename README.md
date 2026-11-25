# PM Internship Scheme – Recommendation & Placement Platform

[![Next.js](https://img.shields.io/badge/Next.js-14.2.16-black?style=for-the-badge&logo=next.js&logoColor=white)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9.3-blue?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![Prisma](https://img.shields.io/badge/Prisma-7.10.1-2D3748?style=for-the-badge&logo=prisma&logoColor=white)](https://www.prisma.io/)
[![Vitest](https://img.shields.io/badge/Vitest-178%20Passed-6E9F18?style=for-the-badge&logo=vitest&logoColor=white)](https://vitest.dev/)
[![Playwright](https://img.shields.io/badge/Playwright-8%20Passed-45ba4b?style=for-the-badge&logo=playwright&logoColor=white)](https://playwright.dev/)
[![License](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)](LICENSE)

> A modern, accessible, production-hardened internship discovery and recommendation platform designed to connect students across India with verified opportunities under the flagship **Prime Minister's Internship Scheme**.

<p align="center">
  <table>
    <tr>
      <td width="68%" align="center">
        <img src="public/media/pm-internship-showcase.gif" alt="PM Internship Scheme — Interactive 60 FPS Hand-Inked SVG Line Art Aspirational Journey" width="100%" />
        <br />
        <em><sub><strong>Editorial Landing Stage:</strong> Hand-inked kinematic SVG animation portraying Polytechnic, Commerce, and Computing aspirants progressing into Indian industrial shopfloors, banking branches, and tech hubs.</sub></em>
      </td>
      <td width="32%" align="center">
        <img src="public/media/pm-internship-short.gif" alt="PM Internship Scheme — Animated Cartoon Short (1080x1920)" width="100%" />
        <br />
        <em><sub><strong>Animated Story Short (1080×1920):</strong> <a href="public/media/pm-internship-short.mp4">MP4 Video (Voiceover + High-Bass Audio)</a> · <a href="public/media/pm-internship-voiceover.mp3">Voiceover Audio</a> · <a href="public/media/pm-internship-short.html">Interactive HTML5</a></sub></em>
      </td>
    </tr>
  </table>
</p>

---

## Table of Contents

- [Overview](#overview)
- [Key Features](#key-features)
  - [Student Discovery & Recommendation Experience](#student-discovery--recommendation-experience)
  - [Administrative Governance & Provenance Workflow](#administrative-governance--provenance-workflow)
  - [Security & Authentication Architecture](#security--authentication-architecture)
- [System Architecture](#system-architecture)
  - [Data Tier & Dual-Engine Parity](#data-tier--dual-engine-parity)
- [Technology Stack](#technology-stack)
- [Project Directory Structure](#project-directory-structure)
- [Getting Started](#getting-started)
  - [Prerequisites](#prerequisites)
  - [Installation & Local Setup](#installation--local-setup)
  - [Database Operations](#database-operations)
- [Validation & Quality Gates](#validation--quality-gates)
- [Roadmap & Engineering Status](#roadmap--engineering-status)
- [Git & Contribution Discipline](#git--contribution-discipline)
- [License](#license)

---

## Overview

The **Prime Minister's Internship Scheme** is a national initiative bridging academic learning with industry requirements, offering youth across India practical exposure in top organizations, public sector enterprises, and innovative institutions.

This platform operates strictly as an **internship discovery, eligibility evaluation, and recommendation platform**. Rather than functioning as a recruitment tracking system, it empowers students to:
1. Discover genuine opportunities with verified provenance.
2. Evaluate their eligibility deterministically based on degree, academic score, and skills.
3. Save opportunities persistently to personal bookmarks.
4. Seamlessly apply directly via official, validated HTTPS external links.

---

## Key Features

### Student Discovery & Recommendation Experience
- **Database-Driven Listings:** Real-time query execution against structured database records containing multi-dimensional metadata (sector, engagement type, schedule, compensation, eligibility criteria, and provenance).
- **Two-Stage Recommendation Engine:**
  - *Stage 1 (Binary Eligibility Gate):* Disqualifies applicants failing mandatory requirements (degree equivalence group, minimum CGPA/percentage, academic year restrictions, or passed deadlines in Indian Standard Time).
  - *Stage 2 (Multi-Factor Relevance Scoring):* Calculates deterministic relevance scores using weighted coefficients:
    $$\text{Score} = (S_{\text{skills}} \cdot 0.35) + (S_{\text{education}} \cdot 0.25) + (S_{\text{location}} \cdot 0.15) + (S_{\text{interest}} \cdot 0.15) + (S_{\text{priority}} \cdot 0.10)$$
- **Granular Multi-Field Search & Faceted Filtering:** Full-text database searching across opportunity title, organization, description, and required skills, combined with compound filters for work mode (Remote, Onsite, Hybrid), work schedule (Full-time, Part-time), organization type (Government, Corporate, Startup, NGO), and minimum monthly stipend.
- **Persistent Saved Internships:** Dedicated `/student/saved` dashboard with cross-student database isolation, tracking bookmarked opportunities across sessions.
- **Multilingual Localization:** Built-in support for **English (`en`), Hindi (`hi`), Telugu (`te`), and Bengali (`bn`)** with automatic language preference persistence.
- **Academic Directory:** Searchable combobox indexing recognized Indian universities, colleges, and AICTE-approved polytechnic diploma institutions across all 36 States and Union Territories.
- **Awwwards-Tier Editorial Craft & Hand-Drawn SVG Animation (`lib/line-art/`):** Pure dependency-free vector animation engine (<15 KB total) featuring:
  - `ink.ts`: Open-stroke double-line limbs (`limb()`), paper occlusions, and organic wobble filter (`inkDefs()`).
  - `gait.ts`: Exact kinematic walk solver tracking stance foot slide, heel peel-off, and minimum-jerk swing trajectories.
  - `motion.ts`: Damped spring physics, pendulum lag, and pointer-driven wind (`pointerWind`).
  - `daynight.ts`: Dynamic diurnal color ramp (Deep Ashoka Navy `#0f2b48` by day to indigo twilight with warm lit windows at night).
  - *Aspirational Narrative:* Visualizes candidates—Ramesh (Polytechnic Mechanical Diploma), Priya (B.Com Commerce), and Ankit (BCA Computing)—progressing into genuine corporate shopfloors, commercial banking, and tech hubs with interactive clicks and solar scrubbing. Runs at 60 FPS with automatic viewport pausing (0% idle CPU overhead).

### Administrative Governance & Provenance Workflow
- **Role-Based Authorization:** Strict separation between `STUDENT` and `ADMIN` roles enforced at middleware, page layouts, and Server Actions.
- **Strict UNVERIFIED Creation Invariant:** Adding an opportunity and verifying its provenance are strictly separated operations. All newly created listings default to `draft` and `UNVERIFIED`.
- **Substantive Evidence Verification:** Administrators must record detailed verification evidence ($\ge 10$ non-whitespace characters) and validate against official gazette notifications or government HTTPS portals before marking an opportunity as `INDEPENDENTLY_VERIFIED`.
- **Publication Lifecycle Controls:** Explicit state transitions (`draft` $\leftrightarrow$ `active` $\rightarrow$ `archived` / `rejected`) preventing unreviewed opportunities from leaking into public student discovery.
- **Immutable System Audit Trail:** Comprehensive, append-only logging (`AdminAuditLog`) recording all listing mutations with admin email attribution, timestamp, and metadata retained even if an administrator account is subsequently deleted.
- **Live Governance Telemetry:** Real-time dashboard statistics tracking total listings, active opportunities, independently verified counts, pending verifications, registered students, and total audit events.

### Security & Authentication Architecture
- **OWASP-Compliant Password Policy:** Minimum 15 characters enforced on registration, password change, and reset.
- **Argon2id Password Hashing:** Industry-standard memory-hard hashing resistant to GPU cracking and side-channel attacks.
- **Cryptographically Secure Sessions:** 256-bit cryptographically random tokens stored as SHA-256 hashes in the database and delivered via `HttpOnly`, `SameSite=Lax`, secure cookies.
- **Rate Limiting & Exponential Backoff:** Progressive delays and locking after consecutive failed authentication attempts to thwart credential stuffing and brute-force attacks.
- **Strict URL Protocol Defense:** Sanitization and validation (`isSafeHttpsUrl`) blocking unsafe pseudo-protocols (`javascript:`, `data:`, `file:`) and unsecured HTTP connections.

---

## System Architecture

The application is structured as a **Modular Monolith** built on the **Next.js 14 App Router**. Co-located feature domains encapsulate business logic, Server Actions, schemas, and UI components while maintaining strict architectural boundaries.

```mermaid
flowchart TD
    subgraph ClientPresentation ["Presentation Tier (Next.js 14 App Router)"]
        PublicViews["Public Landing & Discovery (/page.tsx, /internships/[id])"]
        AuthViews["Authentication (/login, /register, /forgot-password)"]
        StudentPortal["Protected Student Portal (/student/saved)"]
        AdminPortal["Protected Admin Portal (/admin)"]
    end

    subgraph SecurityTier ["Security & Route Guard Tier"]
        Middleware["Next.js Middleware (Session & Role Verification)"]
        RateLimiter["In-Memory / Redis Rate Limiter & Progressive Backoff"]
    end

    subgraph ActionTier ["Server Action Tier (Mutations & Data Fetching)"]
        AuthActions["Authentication Actions (Register, Login, Logout)"]
        StudentActions["Student Actions (Profile, Bookmarks)"]
        DiscoveryActions["Discovery Actions (Search, Filters, Detail)"]
        AdminActions["Admin Actions (CRUD, Verify, Publish, Archive, Audit)"]
    end

    subgraph DomainServices ["Domain & Recommendation Services"]
        RecEngine["Recommendation & Eligibility Engine (Stage 1 & Stage 2)"]
        DirectoryService["National Academic & Institution Directory"]
        AuditService["Tamper-Proof Audit Logging Helper"]
    end

    subgraph DataAccessTier ["Data Persistence Tier (Prisma 7.10.1)"]
        DualClient["Database Selector (SQLite Dev / PostgreSQL Prod)"]
        PrismaSQLite["@prisma/adapter-better-sqlite3 (Local Dev: dev.db)"]
        PrismaPG["@prisma/adapter-pg (Production: Managed PostgreSQL)"]
        AuditTrail[("AdminAuditLog (Append-Only)")]
    end

    ClientPresentation --> SecurityTier
    SecurityTier --> ActionTier
    ActionTier --> DomainServices
    ActionTier --> DataAccessTier
    DomainServices --> DataAccessTier
    DataAccessTier --> DualClient
    DualClient --> PrismaSQLite
    DualClient --> PrismaPG
    DataAccessTier --> AuditTrail
```

### Data Tier & Dual-Engine Parity

To support rapid, zero-dependency local development while guaranteeing production reliability, the application implements a dual-engine architecture:
- **Local Development:** SQLite (`prisma/sqlite/schema.prisma`) powered by `better-sqlite3`.
- **Production Deployment:** PostgreSQL (`prisma/postgresql/schema.prisma`) powered by `@prisma/adapter-pg` with connection pooling support (PgBouncer, Supabase, Neon, AWS RDS).
- **Parity Verification:** The automated test runner executes `scripts/verify-schema-parity.ts` via AST parsing (`@prisma/internals`) to ensure 100% equivalence of models, scalar fields, enums, relations, and nullability between engines.

---

## Technology Stack

| Layer | Technology | Details |
| :--- | :--- | :--- |
| **Framework** | [Next.js 14.2.16](https://nextjs.org/) | App Router, React Server Components (RSC), Server Actions |
| **Language** | [TypeScript 5.9.3](https://www.typescriptlang.org/) | Strict compilation (`strict: true`) with zero `any` suppressions |
| **UI Primitives** | [Radix UI](https://www.radix-ui.com/) | Accessible, unstyled primitives (Dialogs, Tabs, Selects, Comboboxes) |
| **Styling** | [Tailwind CSS v4](https://tailwindcss.com/) | PostCSS engine with `@tailwindcss/postcss` and `tw-animate-css` |
| **Database ORM** | [Prisma 7.10.1](https://www.prisma.io/) | Dual SQLite / PostgreSQL adapters with strict migration workflows |
| **Password Hashing** | [Argon2id](https://github.com/ranisalt/node-argon2) | Memory-hard password hashing complying with OWASP guidelines |
| **Validation** | [Zod 3.25](https://zod.dev/) | Type-safe schema validation across forms and Server Actions |
| **Notifications** | [Sonner 1.7](https://sonner.emilkowal.ski/) | Non-intrusive toast notification system |
| **Testing** | [Vitest 5.1](https://vitest.dev/) & [Playwright 1.65](https://playwright.dev/) | 178 unit/integration tests + 8 real Chromium browser E2E journeys |
| **Package Manager** | [pnpm 10.26](https://pnpm.io/) | Fast, disk-efficient dependency management with frozen lockfiles |

---

## Project Directory Structure

```
FLW-pm-internship/
├── app/                                 # Next.js App Router
│   ├── (auth)/                          # Route handlers: /login, /register, /forgot-password
│   ├── admin/                           # Protected Administrative Portal (/admin)
│   ├── api/                             # Internal APIs (/api/institutions, health checks)
│   ├── internships/[id]/                # Dynamic Opportunity Detail Page
│   ├── student/saved/                   # Protected Saved Internships Dashboard
│   ├── globals.css                      # Single canonical stylesheet (Tailwind v4)
│   └── layout.tsx                       # Root layout with LanguageProvider and Sonner Toaster
├── components/                          # UI & Layout Components
│   ├── admin/                           # Admin portal views, modals, telemetry cards
│   ├── auth/                            # Registration & authentication forms
│   ├── internships/                     # Detail views, external apply buttons, save buttons
│   ├── student/                         # Saved internships list & bookmark views
│   ├── ui/                              # Radix UI + Tailwind design primitives
│   └── header.tsx                       # Global responsive header with auth & language controls
├── features/                            # Domain-Driven Functional Modules
│   ├── admin/                           # Admin Server Actions, schemas, audit log queries
│   ├── authentication/                  # Registration, login, session tokens, Argon2id hashing
│   ├── database/                        # Database connectivity, migrations, foundation tests
│   ├── internships/                     # Database-driven discovery, search, faceted filters
│   ├── recommendations/                 # 2-stage eligibility evaluator & relevance scoring
│   ├── security/                        # Rate limiting, backoff, OTP lifecycle
│   └── student/                         # Student profile persistence & academic directory
├── lib/                                 # Core Infrastructure
│   ├── db/                              # Prisma client initialization (SQLite & PostgreSQL)
│   │   ├── generated/                   # Engine-specific generated Prisma clients
│   │   ├── postgresql.ts                # PostgreSQL adapter with pg connection pool
│   │   ├── sqlite.ts                    # SQLite adapter with better-sqlite3
│   │   └── index.ts                     # Unified client selector with fail-fast guards
│   ├── translations.json                # 4-language i18n dictionary (en, hi, te, bn)
│   └── utils.ts                         # Class merging utility (cn)
├── e2e/                                 # Browser-Based E2E Test Suite (Playwright)
│   ├── admin-journey.spec.ts            # Complete administrator browser workflow
│   ├── student-journey.spec.ts          # Complete student browser workflow
│   ├── fixtures.ts                      # Isolated test harnesses & credentials
│   └── cleanup.ts                       # Post-test data scrubbing script
├── prisma/                              # Database Schemas & Migrations
│   ├── postgresql/                      # PostgreSQL production schema & migrations
│   └── sqlite/                          # SQLite local development schema & migrations
├── docs/                                # Engineering Blueprint & Phase Reports
│   ├── PHASE_5_6A_E2E_INTEGRATION_REPORT.md  # Full E2E & hardening report
│   ├── PHASE_5_5E_ADMIN_PORTAL_REPORT.md     # Admin portal implementation report
│   ├── PHASE_5_5D_SEARCH_BOOKMARKS_REPORT.md # Search & bookmarks report
│   ├── PHASE_5_5C_DISCOVERY_INTEGRATION_REPORT.md # Database discovery report
│   ├── PHASE_5_5A_INTEGRATION_REPORT.md      # Auth & registration report
│   ├── PHASE_5_4D_SECURITY_AUDIT.md          # Security & concurrency audit
│   ├── ARCHITECTURE.md                  # System architecture specification
│   └── DOMAIN_MODEL.md                  # Comprehensive domain model blueprint
├── playwright.config.ts                 # Playwright Chromium test runner configuration
├── vitest.config.ts                     # Vitest unit & integration test configuration
├── package.json                         # Scripts & dependencies
└── tsconfig.json                        # Strict TypeScript configuration
```

---

## Getting Started

### Prerequisites
- **Node.js**: `>= 18.18.0` (LTS recommended)
- **pnpm**: `>= 9.0.0` (Install via `npm install -g pnpm` or `corepack enable pnpm`)

### Installation & Local Setup

1. **Clone the repository:**
   ```bash
   git clone https://github.com/siddharthg-7/FLW-pm-internship.git
   cd FLW-pm-internship
   ```

2. **Install dependencies:**
   ```bash
   pnpm install --frozen-lockfile
   ```

3. **Initialize Environment Variables:**
   ```bash
   cp .env.example .env.local
   ```
   *Note:* By default, `.env.example` is configured for zero-dependency local SQLite development (`DATABASE_PROVIDER="sqlite"`).

4. **Run the Development Server:**
   ```bash
   pnpm dev
   ```
   Open [http://localhost:3000](http://localhost:3000) to view the application.

---

### Database Operations

The repository provides tailored scripts for both database engines:

```bash
# Generate Prisma Client for SQLite (Local Dev)
pnpm db:generate:sqlite

# Generate Prisma Client for PostgreSQL (Production)
pnpm db:generate:postgres

# Apply SQLite Migrations (Local Dev)
pnpm db:migrate:dev

# Deploy PostgreSQL Migrations (Production Safe)
pnpm db:migrate:deploy

# Verify Schema Parity between SQLite and PostgreSQL
pnpm db:verify:parity

# Seed Database with Realistic Opportunities and Sample Profiles
pnpm db:seed
```

---

## Validation & Quality Gates

The project enforces strict automated quality gates. Every release must pass all verification checks with zero errors and zero warnings:

```bash
# 1. Run Vitest Unit & Integration Suites (178 Tests)
pnpm test

# 2. Run Playwright Browser Automation Suites in Chromium (8 Journeys)
pnpm test:e2e

# 3. Verify Strict TypeScript Compilation (Zero Type Errors)
pnpm tsc --noEmit

# 4. Verify ESLint Compliance (Zero Warnings or Errors)
pnpm next lint

# 5. Verify Dual-Engine Database Schema Parity
pnpm db:verify:parity

# 6. Verify Next.js Production Build & Static Optimization (15 Routes)
pnpm next build
```

---

## Roadmap & Engineering Status

| Phase | Milestone Objective | Status | Key Deliverable |
| :---: | :--- | :---: | :--- |
| **5.4A–B** | Product Scope & Domain Modeling | ✅ Completed | [`docs/PHASE_5_4B_ARCHITECTURE.md`](docs/PHASE_5_4B_ARCHITECTURE.md) |
| **5.4C–D** | Backend Security & Concurrency Audit | ✅ Completed | [`docs/PHASE_5_4D_SECURITY_AUDIT.md`](docs/PHASE_5_4D_SECURITY_AUDIT.md) |
| **5.5A** | Login, Registration & Session Persistence | ✅ Completed | [`docs/PHASE_5_5A_INTEGRATION_REPORT.md`](docs/PHASE_5_5A_INTEGRATION_REPORT.md) |
| **5.5B** | Student Profile & Academic Directory | ✅ Completed | National University & AICTE Polytechnic Directory |
| **5.5C** | Database-Driven Internship Discovery | ✅ Completed | [`docs/PHASE_5_5C_DISCOVERY_INTEGRATION_REPORT.md`](docs/PHASE_5_5C_DISCOVERY_INTEGRATION_REPORT.md) |
| **5.5D** | Complete Search, Filters & Saved Internships | ✅ Completed | [`docs/PHASE_5_5D_SEARCH_BOOKMARKS_REPORT.md`](docs/PHASE_5_5D_SEARCH_BOOKMARKS_REPORT.md) |
| **5.5E** | Functional Admin Portal & Provenance Workflow | ✅ Completed | [`docs/PHASE_5_5E_ADMIN_PORTAL_REPORT.md`](docs/PHASE_5_5E_ADMIN_PORTAL_REPORT.md) |
| **5.6A** | Full End-to-End Testing & Integration Hardening | ✅ Completed | [`docs/PHASE_5_6A_E2E_INTEGRATION_REPORT.md`](docs/PHASE_5_6A_E2E_INTEGRATION_REPORT.md) |
| **5.6B** | Production PostgreSQL Provisioning & Infrastructure | ⏳ **In Progress** | Managed PostgreSQL connection, pooler & health checks |
| **5.6C** | Cloud Deployment, Telemetry & Monitoring | 📋 Upcoming | Staging/Production release & uptime observability |

---

## Git & Contribution Discipline

This project adheres to rigorous software engineering and version control standards:
- **Conventional Commits:** Standardized prefixes (`feat:`, `test:`, `fix:`, `refactor:`, `chore:`, `docs:`).
- **Atomic Commits:** Changes are scoped to single concerns with passing quality gates before committing.
- **Credential Protection:** Secrets, API keys, database binaries (`*.db`), and generated test artifacts are strictly `.gitignore`'d and never committed.
- **Definition of Done:** A phase or feature is marked complete only after full functional verification, comprehensive automated testing, zero TypeScript/ESLint warnings, and documentation updates.

---

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
