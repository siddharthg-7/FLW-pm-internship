# Engineering Audit & Architecture Assessment
**Project:** PM Internship Scheme Recommendation Platform (`FLW-pm-internship`)  
**Phase:** 1 – Repository Inspection, Architectural Assessment, and Migration Strategy  
**Auditor:** Senior Software Engineer (AI Pair Programmer)  
**Date:** November 1, 2026  
**Status:** Completed  

---

## Table of Contents
1. [Executive Summary](#1-executive-summary)
2. [Step 1: Repository Inspection & Current State](#2-step-1-repository-inspection--current-state)
3. [Step 2: Architectural Assessment](#3-step-2-architectural-assessment)
4. [Step 3: Product & Functional Assessment](#4-step-3-product--functional-assessment)
5. [Step 4: Technical Debt & Verification Findings](#5-step-4-technical-debt--verification-findings)
6. [Step 5: Security & Compliance Audit](#6-step-5-security--compliance-audit)
7. [Step 6: Recommended Target Architecture](#7-step-6-recommended-target-architecture)
8. [Step 7: Proposed Clean Folder Structure](#8-step-7-proposed-clean-folder-structure)
9. [Step 8: Phased Migration Roadmap](#9-step-8-phased-migration-roadmap)
10. [Step 9: Educational Walkthrough & Mentorship Notes](#10-step-9-educational-walkthrough--mentorship-notes)
11. [Step 10: Recommended Next Engineering Task](#11-step-10-recommended-next-engineering-task)

---

## 1. Executive Summary

This repository was initialized as an automated export from Vercel's `v0.app` generator (Project name: `my-v0-project`, Chat ID: `SMc3rfqbC3y`). While it presents a polished visual landing page and UI mockups tailored to the **PM Internship Scheme**, an in-depth engineering audit reveals that **no production software architecture, backend API, database layer, or security controls currently exist**.

The current application is entirely client-side, running in-memory calculations over six hardcoded mock internship entries. Crucially, compilation errors and linting checks have been intentionally silenced in configuration (`next.config.mjs`), masking critical runtime bugs (including fatal crashes when filtering search results or invoking translation keys).

This document provides a factual, evidence-based audit of every subsystem in the repository, followed by an actionable, non-disruptive migration blueprint to transform this prototype into a maintainable, high-performance, and secure enterprise-grade platform.

---

## 2. Step 1: Repository Inspection & Current State

### 2.1 Core Technology Stack & Versions
| Subsystem | Technology | Configured Version | Installed Version | Evaluation |
| :--- | :--- | :--- | :--- | :--- |
| **Runtime / Framework** | Next.js (App Router) | `14.2.16` | `14.2.16` | Modern, stable App Router baseline. |
| **UI Library** | React | `^18` | `18.0.0` | React 18 concurrent mode. |
| **Language** | TypeScript | `^5` | `5.0.2` | Configured with `strict: true`, but type checking is disabled at build. |
| **Package Manager** | pnpm | `10.26.2` | `10.26.2` | Lockfile v9 (`pnpm-lock.yaml`). |
| **Styling Engine** | Tailwind CSS / PostCSS | `^4.1.9` / `^8.5` | `4.1.9` / `8.5.0` | Hybrid Tailwind v4 setup with conflicting v3 plugins. |
| **UI Component Primitives** | Radix UI (shadcn/ui) | Multiple (1.1.x - 2.x) | Various | 22 Radix packages installed; only 6 utilized. |
| **Backend Framework** | None | None | None | No backend server or Next.js route handlers (`/api/*`). |
| **Database & ORM** | None | None | None | In-memory static array in `lib/internship-data.ts`. |
| **Authentication** | None | None | None | Mock forms logging to `console.log`. |
| **Testing Framework** | None | None | None | Zero automated tests (no Jest, Vitest, Cypress, or Playwright). |

### 2.2 Dependency Audit & Package Bloat
Inspection of `package.json` revealed severe package bloat and conflicting library inclusions:

1. **Dead / Irrelevant Multi-Framework Inclusions:**
   - `@remix-run/react`: `2.17.0` (Remix framework runtime inside a Next.js project!)
   - `@sveltejs/kit`: `2.38.1` & `svelte`: `5.38.10` (Svelte runtime inside Next.js!)
   - `vue`: `3.5.21` & `vue-router`: `4.5.1` (Vue runtime inside Next.js!)
   *Impact:* Injected automatically by v0 generator templates; adds unnecessary lockfile overhead and potential dependency resolution conflicts.
2. **Tailwind Version Conflict:**
   - DevDependencies contain `@tailwindcss/postcss: ^4.1.9` and `tailwindcss: ^4.1.9` (Tailwind v4 alpha/beta).
   - Dependencies contain `tailwindcss-animate: ^1.0.7` and `autoprefixer: ^10.4.20` (Tailwind v3 legacy plugins).
   - In `postcss.config.mjs`, only `@tailwindcss/postcss` is loaded.
3. **Unused Component Libraries:**
   - Packages installed but completely unreferenced in source code: `cmdk`, `vaul`, `recharts`, `date-fns`, `embla-carousel-react`, `input-otp`, `react-day-picker`, `react-resizable-panels`, `sonner`, `@radix-ui/react-slider`, `@radix-ui/react-context-menu`, `@radix-ui/react-menubar`, `@radix-ui/react-navigation-menu`, `@radix-ui/react-hover-card`, `@radix-ui/react-collapsible`.

### 2.3 Route & Page Inventory
All existing routes are client components marked with `"use client"`:

| Route Path | Source File | Type | Purpose | Current Implementation Status |
| :--- | :--- | :--- | :--- | :--- |
| `/` | `app/page.tsx` | Client Page | Landing page, matching questionnaire, and results view | Interactive UI; uses client-side simulated algorithm |
| `/about` | `app/about/page.tsx` | Client Page | Information regarding PM Internship Scheme | Static UI presentation |
| `/faq` | `app/faq/page.tsx` | Client Page | Frequently asked questions accordion | Static UI presentation |
| `/success-stories` | `app/success-stories/page.tsx` | Client Page | Testimonials and placement statistics | Static UI presentation with mock data |
| `/support` | `app/support/page.tsx` | Client Page | Support contact form and agency details | Form only logs submission to browser console |
| `/login` | `app/login/page.tsx` | Client Page | Student portal authentication | Form only logs credentials to browser console |
| `/register` | `app/register/page.tsx` | Client Page | Student onboarding registration | Form only logs data to console; **no password field exists** |
| `/forgot-password` | `app/forgot-password/page.tsx` | Client Page | Password recovery request | Mock state toggle, no email dispatch service |
| `/admin` | `app/admin/page.tsx` | Client Page | Administrative dashboard for scheme coordinators | Mock table with 4 hardcoded students, no auth guard |
| `/admin/loading` | `app/admin/loading.tsx` | Loading UI | Loading skeleton for admin page | Returns `null` |
| `*` (Not Found) | `app/not-found.tsx` | Client Error Page | 404 handler | Contains anti-pattern `href="javascript:history.back()"` |

### 2.4 Existing Business Logic & Data Flow
Currently, business logic is confined to two files:
1. `lib/internship-data.ts`: Contains a static array of six internship listings and static dropdown option lists (`educationOptions`, `skillsOptions`, `sectorOptions`, `locationOptions`).
2. `lib/recommendation-engine.ts`:
   - A static class `RecommendationEngine` containing `calculateScore()` and `getRecommendations()`.
   - Scoring points: Education match (+40 or +25 for 'Any Graduate'), Skills match (+30), Sector match (+20), Location/Remote match (+10/+8/+5), Multiple skills bonus (+5 per match).
   - Randomization flaw: `score += Math.random() * 5` introduces non-deterministic score variations for the exact same query.
   - Simulation method: `simulateAPICall()` executes `await new Promise((resolve) => setTimeout(resolve, 1500))` to artificially mimic network latency.
3. `hooks/use-recommendations.tsx`: React hook that wraps the static `simulateAPICall` with `loading` and `error` state.

---

## 3. Step 2: Architectural Assessment

```mermaid
flowchart TD
    subgraph Current Architecture [CURRENT ARCHITECTURE - Monolithic Client-Side Prototype]
        Browser["User Browser (Single Tier)"]
        Browser --> NextApp["Next.js App Router (All 'use client')"]
        NextApp --> FormState["React State (useState)"]
        FormState --> RecEngine["Client-Side RecEngine (in-memory)"]
        RecEngine --> MockData["Hardcoded 6 Internships (lib/internship-data.ts)"]
        NextApp --> MockAdmin["Unprotected /admin with Hardcoded Students"]
        NextApp --> MockAuth["Mock Login / Register (console.log only)"]
    end
```

### Architectural Findings:
1. **Zero Separation of Concerns:**
   Frontend presentation, filtering algorithms, mock database storage, and state management all reside in the browser runtime.
2. **Missing Backend Tier:**
   There are no server-side route handlers (`app/api/...`), server actions, microservices, or external API integrations.
3. **State Volatility:**
   Because there is no persistent storage or database connection, refreshing the browser erases all user profile entries, selected filters, and simulated applications.
4. **Unprotected Administrative Functionality:**
   The administrative dashboard (`/admin`) is completely public. A direct link is visible in the top navigation header (`components/header.tsx`), allowing any visitor full access to simulated candidate records.
5. **Duplicate Stylesheet Overhead:**
   The repository contains two identical 125-line global CSS files:
   - `app/globals.css` (imported by `app/layout.tsx`)
   - `styles/globals.css` (orphaned duplicate, unreferenced)

---

## 4. Step 3: Product & Functional Assessment

The mission of this platform is to **help Indian students discover, match with, and apply for opportunities under the prestigious Prime Minister's Internship Scheme**.

| Feature Requirement | Current Implementation Status | Evaluation & Gap Analysis |
| :--- | :--- | :--- |
| **Student Profile Intake** | Partially Implemented | Intake form (`components/internship-form.tsx`) collects Education, Skills, Sector, and Location as single dropdown selections. It does not support multi-skill selection or resume uploading. |
| **Internship Matching Engine** | Partially Implemented / Flawed | Basic rule-based point scoring works in memory, but uses non-deterministic `Math.random()` and is limited to 6 static items. Real PM Internship requirements demand qualification checks, quotas, affirmative action/district priorities, and stipend verification. |
| **Search, Filter & Sorting** | Present as UI / **BROKEN** | UI controls exist in `components/internship-filter.tsx`, but attempting to filter crashes the app due to `t(...)` function call errors and missing property references (`internship.requirements`). |
| **Student Registration** | UI Placeholder Only | Form collects personal and college information, but has **no password/credential setup**, performs no validation, and merely executes `console.log`. |
| **Student Authentication** | UI Placeholder Only | Login page accepts email/password, but has no backend verification, JWT/session issuance, or state persistence. |
| **Application Submission** | UI Placeholder Only | Clicking "Apply Now" triggers a browser `alert("Applying for internship: STU001")`. No application record is created or linked to the student. |
| **Admin Portal** | UI Placeholder Only | Displays 4 static student records. Search is client-side only. "Add New Internship", "Export", "Filter", "View", and "Generate Report" buttons have no event handlers. |
| **Multilingual Support** | Partially Implemented | Translation dictionaries for English (`en`), Hindi (`hi`), Telugu (`te`), and Bengali (`bn`) exist in `lib/translations.json`, with browser language detection in `hooks/use-language.tsx`. However, syntax errors in several components prevent filters from rendering. |
| **Scheme Analytics** | UI Placeholder Only | Hardcoded statistics ("50,000+ Students", "5,124 Partners") displayed without backend metric aggregation. |

---

## 5. Step 4: Technical Debt & Verification Findings

During repository inspection, we executed native toolchain checks (`pnpm install --frozen-lockfile`, `npx tsc --noEmit`, and `pnpm run build`) to empirically verify the code quality.

### 5.1 The "Silent Failure" Build Configuration
In `next.config.mjs`, build validation has been explicitly suppressed:
```javascript
/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: {
    ignoreDuringBuilds: true, // Hides all linting errors
  },
  typescript: {
    ignoreBuildErrors: true, // Forces production build to pass despite fatal type errors
  },
  images: {
    unoptimized: true,
  },
}
```
**Why this is dangerous:** It allows broken code that cannot run in production to be deployed without failing the CI/CD pipeline.

### 5.2 Compile-Time Errors Uncovered via `tsc --noEmit`
When running TypeScript compilation without build suppression, the compiler produced fatal errors across multiple files:

#### Bug 1: Translation Function Call Mismatch (Fatal Crash)
- **Files:** `components/internship-filter.tsx` (Lines 80, 93, 101, 107-111, 118, 120, 137, 139, 156, etc.) and `components/results-section.tsx` (Lines 113, 135, 146, 149).
- **Error:** `error TS2349: This expression is not callable. Type '{ title: string; ... }' has no call signatures.`
- **Root Cause:** In `hooks/use-language.tsx`, `t` is defined as an object:
  ```typescript
  const t = translations[language] as Translations
  return <LanguageContext.Provider value={{ language, setLanguage, t }}>{children}</LanguageContext.Provider>
  ```
  However, in `internship-filter.tsx` and `results-section.tsx`, code was written as if `t` were an i18next-style translation function:
  ```typescript
  // BROKEN CODE:
  {t("filters.title")}
  {t("filters.sortBy")}
  {t("loading")}
  ```
- **Runtime Consequence:** Clicking "Filter" or navigating to results throws `TypeError: t is not a function`, crashing the React render tree.

#### Bug 2: Missing Property Access on `ScoredInternship`
- **File:** `components/results-section.tsx` (Line 68)
- **Error:** `error TS2339: Property 'requirements' does not exist on type 'ScoredInternship'.`
- **Code:**
  ```typescript
  if (filters.skills.length > 0) {
    const skillMatch = filters.skills.some((skill) =>
      internship.requirements.toLowerCase().includes(skill.toLowerCase()),
    )
    if (!skillMatch) return false
  }
  ```
- **Root Cause:** In `lib/internship-data.ts`, the interface defines `requiredSkills: string[]` and `requiredEducation: string[]`. There is no `requirements` string property.
- **Runtime Consequence:** Evaluating `internship.requirements.toLowerCase()` evaluates `undefined.toLowerCase()`, immediately throwing `TypeError: Cannot read properties of undefined (reading 'toLowerCase')`.

#### Bug 3: Unhandled Undefined Stipend
- **File:** `components/results-section.tsx` (Lines 43-44, 49-51, 56-57, 91-92)
- **Error:** `error TS18048: 'internship.stipend' is possibly 'undefined'.`
- **Root Cause:** `stipend?: string` is optional on `Internship`, but sorting and filtering methods directly call `.includes()` and `.replace()` without null checks.

#### Bug 4: ThemeProvider Children Typing Mismatch
- **File:** `components/theme-provider.tsx` (Line 9)
- **Error:** `error TS2339: Property 'children' does not exist on type 'ThemeProviderProps'.`
- **Root Cause:** In newer versions of `next-themes`, `ThemeProviderProps` does not explicitly declare `children: React.ReactNode` in strict mode.

#### Bug 5: Radix Slot / Button Ref Incompatibility
- **File:** `components/ui/button.tsx` (Line 51)
- **Error:** `error TS2322: Type 'LegacyRef<HTMLButtonElement>' is not assignable to type 'Ref<HTMLElement>'.`
- **Root Cause:** Typings mismatch between `@types/react@18.0.0` and `@radix-ui/react-slot@1.1.1`.

### 5.3 Additional Code Quality Findings
1. **Unconfigured Linter:** Running `pnpm run lint` prompts for initial ESLint setup. No `.eslintrc.json` or `eslint.config.js` exists in the repository.
2. **Leftover Debug Artifacts:** Active `console.log("[v0] ...")` statements in production components (`components/stats-section.tsx`, `components/internship-filter.tsx`, `app/login/page.tsx`, `app/register/page.tsx`, `app/support/page.tsx`).
3. **Invalid Anchor Navigation:** In `app/not-found.tsx`:
   ```typescript
   <Link href="javascript:history.back()">Go Back</Link>
   ```
   Executing pseudo-protocol URLs inside Next.js `<Link>` components violates accessibility standards and triggers Next.js router warnings.

---

## 6. Step 5: Security & Compliance Audit

| Security Vector | Assessment | Risk Level | Recommended Remediation |
| :--- | :--- | :--- | :--- |
| **Authentication & Session Management** | No authentication system exists. Forms do not verify passwords or tokens. | **CRITICAL** | Implement session-based or JWT authentication (e.g., Auth.js / NextAuth or iron-session) with bcrypt password hashing. |
| **Authorization & Access Control** | `/admin` is completely public. There is no role verification (`STUDENT` vs `ADMIN`). | **CRITICAL** | Protect routes in `middleware.ts` using role-based guards (RBAC). Require valid admin session for `/admin` and API endpoints. |
| **Data Validation & Sanitization** | Inputs in registration and support pages are unvalidated on client/server. | **HIGH** | Introduce Zod validation schemas for all form inputs and backend API contracts. |
| **PII Data Exposure** | Mock admin page displays mock student names, phone numbers, and emails in client bundle. | **MEDIUM** | In production, ensure student PII is restricted to authenticated, authorized administrators with audit logging. |
| **CSRF / Rate Limiting** | No API endpoints exist yet, but future endpoints will be exposed without rate limiting. | **HIGH** | Implement route middleware with CSRF protection and rate limiting (e.g., Upstash or in-memory token bucket). |

---

## 7. Step 6: Recommended Target Architecture

We recommend a **Modular Monolith** built entirely within Next.js 14 App Router. This avoids the operational complexity, network latency, and deployment overhead of microservices, while providing clean architectural separation of concerns.

```mermaid
flowchart TD
    subgraph ClientLayer [Presentation Tier (Client & Server Components)]
        UI_Home["Landing & Search UI"]
        UI_Student["Student Dashboard & Applications"]
        UI_Admin["Protected Admin Portal"]
    end

    subgraph SecurityLayer [Security & Routing Tier]
        Middleware["Next.js Middleware (RBAC, Session, Route Protection)"]
    end

    subgraph APILayer [API & Route Handlers Tier (/app/api/*)]
        API_Auth["/api/auth/* (NextAuth / Auth.js)"]
        API_Internships["/api/internships (Search, Filter, CRUD)"]
        API_Recommendations["/api/recommendations (Rule & Score Engine)"]
        API_Applications["/api/applications (Apply, Track Status)"]
        API_Admin["/api/admin (Metrics, Student Management)"]
    end

    subgraph DomainLayer [Domain & Service Tier (/lib/services/*)]
        Svc_Rec["Recommendation Service (Weighted Multi-Factor)"]
        Svc_Internship["Internship Management Service"]
        Svc_Application["Application Workflow Service"]
        Svc_Student["Student Profile Service"]
    end

    subgraph DataLayer [Data Persistence Tier (/lib/db/*)]
        Prisma["Prisma ORM (Schema & Migrations)"]
        Database[("PostgreSQL / SQLite (Database)")]
    end

    ClientLayer --> Middleware
    Middleware --> APILayer
    APILayer --> DomainLayer
    DomainLayer --> DataLayer
    DataLayer --> Database
```

### Architectural Rationale:
1. **Why Modular Monolith over Microservices?**
   The PM Internship Scheme is a cohesive domain. Splitting into separate backend services (e.g. Node + Python + Go microservices) would introduce distributed transaction challenges, cross-origin complexity, independent CI/CD pipelines, and server provisioning costs. A Next.js modular monolith keeps everything in a single, type-safe TypeScript repository.
2. **Why Server-Side Recommendation Engine?**
   Evaluating candidate profiles against thousands of PM Internship scheme listings cannot happen in browser memory. Running recommendations on the server allows pre-filtering via SQL indexes, secure scoring algorithms, and zero client bundle overhead.
3. **Why Prisma ORM?**
   Prisma provides declarative schema modeling, type-safe database queries, automated SQL migrations, and seamless support for PostgreSQL (production) or SQLite (fast local development during exams).

---

## 8. Step 7: Proposed Clean Folder Structure

Below is the proposed reorganization that cleanly separates presentation, business logic, API endpoints, and data access without breaking Next.js App Router conventions:

```
FLW-pm-internship/
├── app/                                 # App Router (Routing & Presentation Layer)
│   ├── (auth)/                          # Route Group: Authentication
│   │   ├── login/page.tsx
│   │   ├── register/page.tsx
│   │   └── forgot-password/page.tsx
│   ├── (public)/                        # Route Group: Public Marketing & Info
│   │   ├── about/page.tsx
│   │   ├── faq/page.tsx
│   │   ├── success-stories/page.tsx
│   │   └── support/page.tsx
│   ├── admin/                           # Protected Admin Portal
│   │   ├── page.tsx
│   │   ├── internships/page.tsx
│   │   └── students/page.tsx
│   ├── student/                         # Protected Student Portal
│   │   ├── dashboard/page.tsx
│   │   └── applications/page.tsx
│   ├── api/                             # Server-side API Route Handlers
│   │   ├── auth/[...nextauth]/route.ts
│   │   ├── recommendations/route.ts
│   │   ├── internships/route.ts
│   │   ├── applications/route.ts
│   │   └── admin/stats/route.ts
│   ├── globals.css                      # Single, canonical global stylesheet
│   ├── layout.tsx                       # Root layout with providers
│   └── page.tsx                         # Main landing page
├── components/                          # UI Components (Presentation Layer)
│   ├── ui/                              # Atomic primitives (shadcn/ui)
│   │   ├── button.tsx
│   │   ├── card.tsx
│   │   ├── input.tsx
│   │   └── ...
│   ├── common/                          # Shared cross-cutting components
│   │   ├── header.tsx
│   │   ├── footer.tsx
│   │   └── language-switcher.tsx
│   ├── features/                        # Domain-specific feature modules
│   │   ├── recommendations/             # Internship matching components
│   │   │   ├── internship-form.tsx
│   │   │   ├── internship-card.tsx
│   │   │   ├── internship-filter.tsx
│   │   │   └── results-section.tsx
│   │   ├── landing/                     # Landing page sections
│   │   │   ├── hero-section.tsx
│   │   │   ├── stats-section.tsx
│   │   │   └── features-section.tsx
│   │   └── admin/                       # Admin components
│   │       ├── student-table.tsx
│   │       └── stats-overview.tsx
├── lib/                                 # Core Infrastructure & Business Logic
│   ├── db/                              # Database layer
│   │   ├── prisma.ts                    # Prisma client singleton
│   │   └── schema.prisma                # Database schema
│   ├── services/                        # Domain Services (Pure Business Logic)
│   │   ├── recommendation.service.ts    # Deterministic matching algorithm
│   │   ├── internship.service.ts        # Database queries for internships
│   │   └── application.service.ts       # Application submission workflow
│   ├── validations/                     # Zod Input Validation Schemas
│   │   ├── auth.schema.ts
│   │   ├── profile.schema.ts
│   │   └── internship.schema.ts
│   ├── i18n/                            # Internationalization
│   │   ├── translations.json
│   │   └── i18n-helpers.ts
│   └── utils.ts                         # Class merging & general utilities
├── hooks/                               # Custom React Hooks
│   ├── use-language.tsx
│   └── use-recommendations.tsx
├── prisma/                              # Prisma migrations & seed scripts
│   ├── schema.prisma
│   └── seed.ts
├── docs/                                # Project Engineering Documentation
│   ├── AUDIT_REPORT.md                  # This audit document
│   └── ARCHITECTURE.md                  # System design specifications
├── middleware.ts                        # Route protection & role enforcement
├── next.config.mjs                      # Next.js configuration (strict checking enabled)
├── package.json                         # Cleaned dependencies
└── tsconfig.json                        # Strict TypeScript configuration
```

---

## 9. Step 8: Phased Migration Roadmap

To protect working code and prevent unintended regressions, implementation should proceed in disciplined, incremental phases:

```mermaid
flowchart LR
    P1["Phase 1: Audit (Complete)"] --> P2["Phase 2: Build & Type Stabilization"]
    P2 --> P3["Phase 3: Database & Domain Modeling"]
    P3 --> P4["Phase 4: Backend API & Recommendation Engine"]
    P4 --> P5["Phase 5: Auth & Role Security"]
    P5 --> P6["Phase 6: Student Workflow & Admin Portal"]
    P6 --> P7["Phase 7: Testing & CI/CD"]
```

### Phase Breakdown:
1. **Phase 1: Engineering Audit & Baseline Architecture** *(Current Phase - Complete)*
   - Deliver comprehensive audit report.
   - Establish baseline project instructions and git discipline.
2. **Phase 2: Dependency Cleanup & Type Safety Stabilization** *(Recommended Next Task)*
   - Purge phantom framework packages (`@remix-run/react`, `@sveltejs/kit`, `svelte`, `vue`, `vue-router`).
   - Reconcile Tailwind dependencies.
   - Fix compilation errors in `components/internship-filter.tsx`, `components/results-section.tsx`, `components/theme-provider.tsx`, and `components/ui/button.tsx`.
   - Remove `styles/globals.css` duplicate.
   - Re-enable strict TypeScript and ESLint checking in `next.config.mjs` to verify zero build errors.
3. **Phase 3: Database Schema & Domain Modeling**
   - Initialize Prisma ORM.
   - Define data models: `User`, `StudentProfile`, `Internship`, `Application`, `PartnerOrganization`.
   - Create seed scripts with realistic PM Internship Scheme opportunities (sectors: Smart Cities, Energy, IT, Healthcare, Finance, Rural Development).
4. **Phase 4: Recommendation Engine & Backend API**
   - Migrate scoring logic to `lib/services/recommendation.service.ts`.
   - Build server route handler `POST /api/recommendations` with Zod validation.
   - Add unit tests for matching algorithm (test cases for exact qualification match, skill bonus, sector priority).
5. **Phase 5: Authentication & Authorization**
   - Setup NextAuth.js / Auth.js with password hashing.
   - Protect `/admin` and `/student/*` routes using `middleware.ts`.
   - Add registration form password field and validation.
6. **Phase 6: Student & Admin Portals**
   - Wire student application submission flow to persistent database.
   - Wire admin internship management (create, update, view applicants).
7. **Phase 7: Testing & CI/CD**
   - Add Vitest for unit testing.
   - Add GitHub Actions CI workflow for automated linting, type-checking, and testing.

---

## 10. Step 9: Educational Walkthrough & Mentorship Notes

*Written specifically to support academic preparation and software engineering learning:*

### 1. How Data Currently Flows (And Why It Fails)
Currently, when a user selects their degree and clicks "Get Recommendations":
1. The DOM event triggers `handleSubmit` in `components/internship-form.tsx`.
2. This invokes `getRecommendations()` from the `useRecommendations()` hook.
3. The hook calls `RecommendationEngine.simulateAPICall()`, which waits 1.5 seconds (`setTimeout`) and runs a JavaScript loop over a local array.
4. The scored array is stored in the React component's local memory (`useState`).
5. **The Failure Point:** When `HomePage` renders `ResultsSection`, the component attempts to display translation text using `{t("loading")}` or `{t("topMatches")}`. Because `t` is a JavaScript object rather than a function, the JavaScript engine halts with an unhandled `TypeError`, crashing the browser window.

### 2. How the Target Architecture Fixes This
In the target architecture:
1. The form submits a validated JSON payload to the server endpoint `POST /api/recommendations`.
2. The server endpoint validates the input using a Zod schema (`ProfileSchema.parse(body)`). If invalid, it returns HTTP 400 with exact error details.
3. The server calls `RecommendationService`, which queries the database for active internships matching the student's eligibility criteria.
4. The server returns HTTP 200 with typed, scored results.
5. React renders the results safely. If the page is reloaded, the student's applications and profile remain securely stored in the database.

### 3. How to Debug TypeScript & Build Issues Locally
To debug this application without relying on the browser:
- Run `npx tsc --noEmit` in your terminal. This invokes the TypeScript compiler in check-only mode. It scans all `.ts` and `.tsx` files and outputs the exact line numbers where types or function signatures do not match.
- Never set `ignoreBuildErrors: true` in production code. A passing TypeScript compile is your best guarantee against runtime crashes during demonstrations or evaluations.

---

## 11. Step 10: Recommended Next Engineering Task

### Proposed Task: **Phase 2 – Dependency Cleanup & Build Stabilization**
Before writing any database queries or backend routes, we must stabilize the foundational codebase so that it compiles with 100% strict type safety:

1. **Remove Unused Phantom Dependencies:**
   - Uninstall `@remix-run/react`, `@sveltejs/kit`, `svelte`, `vue`, and `vue-router`.
2. **Fix Translation & Property Errors:**
   - Correct the translation syntax in `components/internship-filter.tsx` and `components/results-section.tsx` to read object properties (`t.filters.title`, `t.loading`, etc.) rather than calling `t(...)`.
   - Update `components/results-section.tsx` to safely inspect `requiredSkills` instead of non-existent `requirements`.
   - Fix optional `stipend` null-checks.
3. **Consolidate Stylesheets:**
   - Remove the unreferenced duplicate `styles/globals.css`.
4. **Enforce Build Integrity:**
   - Remove `ignoreBuildErrors: true` and `ignoreDuringBuilds: true` from `next.config.mjs`.
   - Verify that `npx tsc --noEmit` and `pnpm run build` pass cleanly with zero errors.

*No application code modifications have been made in this phase, adhering strictly to Phase 1 constraints.*
