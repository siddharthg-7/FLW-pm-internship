# Phase 5.4A Product Experience & Functional Audit Report

## Executive Summary

Phase 5.4 marks the transition of **FLW PM Internship** from a modular algorithmic prototype into a usable, coherent **Internship Discovery Platform (Product Direction A)**. While Phase 5.2 and Phase 5.3 established deterministic recommendation scoring, strict calendar validation, and clean domain contracts, this audit reveals critical functional and workflow gaps:

1. **Zero Persistence**: All student registrations, login attempts, recommendation profiles, and admin actions are transient in-memory states or console logs.
2. **Disconnected Student Journey**: Registration collects academic data (`degree`, `currentYear`, `specialization`, `CGPA`), but the home page discovery form is completely disconnected, forcing manual re-entry and permitting only one skill at a time.
3. **No Dedicated Browsing or Detail Pages**: There is no `/internships` catalog or `/internships/[id]` detail route; discovery is locked behind the landing page form.
4. **Unprotected, Non-Functional Admin Portal**: `/admin` is publicly accessible without authentication and contains static mock tables with dead buttons.
5. **Application Link Distinction**: The audit confirms that valid HTTPS unverified links should remain accessible with transparent warnings rather than being disabled, preventing artificial restriction of legitimate opportunities.

This report establishes the baseline capabilities, audits the student and administrator journeys, classifies functional gaps, outlines persistence requirements, and recommends an embedded relational backend architecture for Phase 5.4B–5.4D.

---

## 1. Complete Application Route & Component Audit

The current application comprises 10 routes and 12 prerendered static pages:

| Route | File Path | Current Status | Implemented Functionality | Gaps & Placeholder Elements |
| :--- | :--- | :---: | :--- | :--- |
| `/` | `app/page.tsx` | Partial | Hero, Stats, 4-field Recommendation Form, Results Section, Filter Drawer | Discovery is trapped behind the form. Refreshing clears results. `handleApply` uses `alert()`. |
| `/about` | `app/about/page.tsx` | Static | Information about PM Internship Scheme | Static text only; no interactive components. |
| `/admin` | `app/admin/page.tsx` | Mock | 4 mock stats, 4 mock students table, search box | **Unprotected route**. All tabs (`internships`, `analytics`) and buttons (`Add Internship`, `View`, `Edit`, `Export`) are non-functional placeholders. |
| `/faq` | `app/faq/page.tsx` | Static | Accordion of frequently asked questions | Functional UI accordion. |
| `/forgot-password` | `app/forgot-password/page.tsx` | Mock | Email input form | Submitting logs to console and shows static success message; no email service. |
| `/login` | `app/login/page.tsx` | Mock | Email & password form | Submitting logs to console; no auth verification, no redirect, no session token. |
| `/register` | `app/register/page.tsx` | Mock | 2-step form (Basic + Educational details) | Submitting logs to console; no password field, no account creation, no redirect to discovery. |
| `/success-stories` | `app/success-stories/page.tsx` | Static | Testimonial cards | Static content. |
| `/support` | `app/support/page.tsx` | Mock | Support ticket form + contact channels | Submitting logs to console; no ticket created. |
| `/_not-found` | `app/not-found.tsx` | Functional | Standard 404 page | Functional fallback. |

> [!NOTE]
> Noticeably absent from the routing architecture:
> - `/internships` (Dedicated searchable, filterable catalog)
> - `/internships/[id]` (Detailed view for prerequisites, company profile, and eligibility reasons)
> - `/profile` or `/student/dashboard` (Student profile management, skills editor, and saved bookmarks)

---

## 2. Student Journey Audit

```mermaid
flowchart TD
    A["1. Registration (/register)"] -->|Data Lost on Navigate| B["2. Login (/login)"]
    B -->|No Session / Redirect| C["3. Profile (/profile) - MISSING"]
    C -.->|Disconnected Form| D["4. Landing Form (/)"]
    D -->|In-Memory Transient State| E["5. Recommendation Results"]
    E -->|Filtered via Drawer| F["6. Filtered Matches"]
    F -->|No Detail Page| G["7. External Apply"]
    G -->|window.open + alert()| H["Official / External Portal"]

    style C fill:#ffcccc,stroke:#ff0000,stroke-width:2px
    style H fill:#d4edda,stroke:#28a745,stroke-width:2px
```

### Step-by-Step Breakdown

| Journey Step | Current State | Partially Implemented | Broken / Missing | Data Lost | Persistence Needed |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **1. Registration** | Mock Form | Full UI for personal & academic inputs | No password field; form submit only does `console.log`; no account created; no redirect. | All registration details lost immediately. | User account, hashed password, personal record, academic record. |
| **2. Login** | Mock Form | Email and password inputs | No credential verification; no JWT/session cookie; header nav remains unauthenticated. | Session state lost immediately. | Session token, last login timestamp. |
| **3. Profile Management** | Missing | `StudentProfile` domain model exists in code | No UI route (`/profile`) exists. Student cannot view saved profile, update skills, or set preferences. | N/A (cannot be viewed or edited). | Persistent Student Profile, Skills, Interests, Preferences. |
| **4. Discovery & Recommendations** | Partial | Home page form (`components/internship-form.tsx`) | Completely disconnected from registration data. Requires all 4 fields (blocks incomplete profiles). Allows selecting only 1 skill. | Recommendations lost on page reload (F5). | Saved recommendations, student preference mapping. |
| **5. Filtering & Search** | Functional | Filter drawer binds to 5 domain criteria | Works only on current recommendations array. No free-text keyword search across listings. | Filter state resets on navigate back. | Filter preference persistence (optional). |
| **6. Listing Inspection** | Incomplete | Summary cards (`InternshipCard`) | No detail view (`/internships/[id]`). Students cannot read full descriptions, host org details, or contact information. | N/A | Cached listing metadata. |
| **7. External Application** | Functional | External link opens with `noopener noreferrer` | `handleApply` fires browser `alert()`. No bookmarking, no "Saved" list, no application click tracking. | Click history lost. | Saved/Bookmarked internships, external click logs. |

---

## 3. Administrator Journey Audit

```mermaid
flowchart TD
    Admin["Administrator"] -->|No Password/Role Check| Portal["Admin Portal (/admin)"]
    Portal --> Tab1["Tab 1: Student Database"]
    Portal --> Tab2["Tab 2: Internship Management"]
    Portal --> Tab3["Tab 3: Analytics Dashboard"]

    Tab1 --> MockStudents["4 Hardcoded Students (STU001-STU004)<br>View/Edit/Export buttons inactive"]
    Tab2 --> PlaceholderInt["Empty State Card<br>'Add New Internship' button inactive"]
    Tab3 --> PlaceholderAna["Empty State Card<br>'Generate Report' button inactive"]

    style Portal fill:#fff3cd,stroke:#ffeeba,stroke-width:2px
    style MockStudents fill:#f8d7da,stroke:#f5c6cb,stroke-width:1px
    style PlaceholderInt fill:#f8d7da,stroke:#f5c6cb,stroke-width:1px
    style PlaceholderAna fill:#f8d7da,stroke:#f5c6cb,stroke-width:1px
```

### Findings on Administrative Capabilities:
1. **Zero Access Control**: Navigating to `/admin` grants direct access. There is no admin login, no password challenge, and no session gate.
2. **Fake Metrics**: The overview cards (50,247 students, 5,124 companies, etc.) are static strings not computed from any data source.
3. **Hardcoded Student Table**: Displays 4 static students. Search box only filters these 4 items. Newly registered students never appear. `View`, `Edit`, `Filter`, and `Export` buttons have no click handlers.
4. **Dead Internship Management**: The "Internship Management" tab renders an empty placeholder card with an `"Add New Internship"` button that has no event listener and opens no modal. Admins cannot create, edit, verify, or archive listings.
5. **No Duplicate Detection UI**: While `validateAndDeduplicateInternships()` exists in TypeScript, administrators have no interface to inspect collisions or manage listing sources.

---

## 4. Functional Gaps Classification

```
┌─────────────────────────────────────────────────────────────────────────┐
│                           CLASSIFIED GAPS                               │
├─────────────────────────────────────────────────────────────────────────┤
│ [CRITICAL] C1: Total Absence of Backend Persistence                     │
│ [CRITICAL] C2: Disconnect between Registration and Recommendation Form   │
│ [CRITICAL] C3: Unprotected Public Access to /admin                      │
│ [CRITICAL] C4: Non-Functional Admin Listing Management                  │
├─────────────────────────────────────────────────────────────────────────┤
│ [HIGH]     H1: Missing Dedicated /internships Catalog Route             │
│ [HIGH]     H2: Missing /internships/[id] Detail Route                   │
│ [HIGH]     H3: Transient Recommendation State Lost on Reload            │
│ [HIGH]     H4: Missing Student /profile Management View                 │
│ [HIGH]     H5: Single-Skill Dropdown Restriction in UI Form             │
├─────────────────────────────────────────────────────────────────────────┤
│ [MEDIUM]   M1: Browser alert() Callbacks on Application Click           │
│ [MEDIUM]   M2: Non-Functional Login and Support Forms                   │
│ [MEDIUM]   M3: Missing Mobile Navigation Drawer in Header               │
│ [MEDIUM]   M4: Static Mock Statistics on Landing and Admin Pages        │
│ [MEDIUM]   M5: Inability to Bookmark / Save Opportunities               │
├─────────────────────────────────────────────────────────────────────────┤
│ [LOW]      L1: Outdated Copyright Year (2024) in Footer                 │
│ [LOW]      L2: Dead Export and Filter Buttons in Admin Table            │
│ [LOW]      L3: Lack of Accessible Toast Feedback Notifications         │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## 5. Persistence Requirements

To transform FLW PM Internship into a functional product without adding an overengineered ATS, the following entities must be persisted:

```mermaid
erDiagram
    STUDENT ||--|| ACADEMIC_PROFILE : has
    STUDENT ||--o| STUDENT_PREFERENCES : configures
    STUDENT ||--o{ SAVED_INTERNSHIP : bookmarks
    INTERNSHIP ||--o{ SAVED_INTERNSHIP : saved_by
    ADMINISTRATOR ||--o{ LISTING_AUDIT_LOG : audits
    INTERNSHIP ||--o{ LISTING_AUDIT_LOG : logged_in

    STUDENT {
        string id PK
        string email UK
        string passwordHash
        string fullName
        string contactNumber
        string city
        string state
        datetime createdAt
    }

    ACADEMIC_PROFILE {
        string id PK
        string studentId FK
        string collegeName
        string degree
        string specialization
        string currentYear
        float academicScore
    }

    STUDENT_PREFERENCES {
        string id PK
        string studentId FK
        string[] skills
        string[] interests
        string[] preferredLocations
        string[] preferredWorkModes
        string[] preferredWorkSchedules
        int expectedMinStipend
    }

    INTERNSHIP {
        string id PK
        string title
        string organization
        string organizationType
        string description
        string sector
        string workMode
        string location
        string engagementType
        string workSchedule
        string duration
        int stipendAmount
        string stipendPeriod
        boolean isPaid
        string[] mandatoryEducation
        string[] preferredEducation
        string[] requiredSkills
        string[] eligibleAcademicYears
        string applicationDeadline
        string status
        string sourceOrganization
        string sourceType
        string sourceUrl
        string officialApplicationUrl
        string verificationStatus
        string lastVerifiedAt
        datetime createdAt
        datetime updatedAt
    }

    SAVED_INTERNSHIP {
        string id PK
        string studentId FK
        string internshipId FK
        datetime savedAt
    }

    ADMINISTRATOR {
        string id PK
        string email UK
        string passwordHash
        string role
        datetime createdAt
    }
```

---

## 6. Backend Architecture Recommendation

### Architecture Evaluation

| Criterion | Option A: In-Memory / LocalStorage | Option B: Embedded SQLite via Prisma (Recommended) | Option C: Hosted PostgreSQL / Supabase |
| :--- | :--- | :--- | :--- |
| **Setup Overhead** | None | Low (integrated into workspace, zero cloud setup) | High (requires external credentials & network provisioning) |
| **Persistence Integrity** | None (wiped across browsers/devices) | Full ACID compliance on local disk | Full ACID compliance on cloud |
| **Developer Experience** | Fragile client mocking | Type-safe Prisma Client matching existing domain types | Type-safe, but dependent on external network |
| **Production Migration** | Requires full rewrite | Seamless (swap `provider = "sqlite"` to `"postgresql"` in `schema.prisma`) | Direct |
| **Suitability for Phase 5.4** | Inadequate | **Optimal** | Overkill for functional prototype stage |

### Recommended Stack: Embedded SQLite with Prisma ORM
- **Engine**: SQLite file stored locally at `prisma/dev.db`.
- **Client**: Generated TypeScript Prisma client integrated into server actions / API route handlers.
- **Session Auth**: Lightweight session cookie via standard Web Crypto API / JWT (HTTP-only cookies).
- **Migration Path**: The Prisma schema directly mirrors our Phase 5.3B domain models (`features/internships/types` and `features/student/types`). When deploying to production (Phase 6), the database provider can be swapped to PostgreSQL without changing domain logic.

---

## 7. Application-Link & External Verification Policy

Following the Phase 5.3B sign-off feedback, the application link policy is clarified:

> [!IMPORTANT]
> **Core Principle: Communicate Uncertainty Rather than Disabling Legitimate Links**
> A valid HTTPS link proves neither that the destination belongs to the claimed organization nor that the opportunity is genuine. However, automatically disabling every unverified listing impairs discovery. The platform must display transparent indicators while permitting access:

1. **Missing Destination URL**: The `Apply` button is disabled with label `"Application link pending verification"`.
2. **Invalid or Unsafe URL Scheme** (e.g. `javascript:`, `data:`): Rejected by `isValidExternalUrl()`; button is disabled.
3. **Valid HTTPS URL, Unverified Source**:
   - Button is **enabled** with label `"Apply via External Portal"`.
   - Card displays an `"Unverified Source"` badge.
   - External click opens the portal in a new tab (`target="_blank"` with `rel="noopener noreferrer"`).
   - An advisory disclaimer alerts the student that the link was community-sourced or not independently verified.
4. **Valid HTTPS URL, Independently Verified**:
   - Button is **enabled** with label `"Apply on Official Portal"`.
   - Card displays `"Verified Official"` badge with `ShieldCheck` icon.

---

## 8. Prioritized Implementation Roadmap

### Stage 5.4A: Product Experience and Functional Audit (Completed)
- Completed audit report (`docs/PHASE_5_4A_PRODUCT_AUDIT.md`).
- Alignment on persistence requirements and student journey.

### Stage 5.4B: Student Onboarding and Profile Management
1. Initialize Prisma with SQLite (`prisma/schema.prisma`) matching canonical domain types.
2. Build functional student registration (`/register`) with password hashing and session creation.
3. Build student authentication (`/login` and `/logout`) with session cookies and reactive Header state.
4. Create dedicated `/profile` route enabling students to view and update:
   - Educational details (`college`, `degree`, `specialization`, `year`, `CGPA`).
   - Multiple skills (tag-picker UI).
   - Work mode, location preferences, and expected stipend.

### Stage 5.4C: Internship Discovery, Browsing & Recommendations
1. Create dedicated `/internships` catalog route with pagination, free-text search, and multi-attribute filters.
2. Create dedicated `/internships/[id]` detail page rendering full listing metadata, host organization details, and transparent scoring breakdown.
3. Connect the logged-in student profile to the recommendation engine automatically on `/` and `/internships`.
4. Enable bookmarking/saving internships (`SavedInternship`).

### Stage 5.4D: Application Workflow & Administration
1. Replace browser `alert()` with an external application modal displaying provenance details, verified status badges, and external destination URLs.
2. Implement admin authentication gate for `/admin`.
3. Build administrative listing management:
   - Create and edit internships with structured compensation and provenance inputs.
   - Lifecycle management (`active`, `archived`, `draft`).
   - Expired listing indicators.
   - Duplicate collision reporting via UI.

---

## 9. Conclusion & Readiness

The Phase 5.4A audit confirms that FLW PM Internship has sound domain and recommendation foundations, but suffers from fragmented user journeys and zero backend persistence. Adopting an embedded SQLite/Prisma architecture in Phase 5.4B will close these functional gaps cleanly, making the application usable end-to-end without introducing unnecessary operational overhead.
