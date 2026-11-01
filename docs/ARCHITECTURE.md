# System Architecture Specification
**Project:** PM Internship Scheme Recommendation Platform (`FLW-pm-internship`)  
**Phase:** 4 – Architecture Engineering & System Design  
**Author:** Senior Software Engineer (AI Pair Programmer)  
**Date:** November 2, 2026  
**Status:** Architecture Blueprint (Planning Phase – No Application Code Modified)  

---

## 1. Architectural Vision & Principles

The Prime Minister's Internship Scheme connects eligible youth across India with top companies, public sector undertakings, and non-profit organizations. To support this mission reliably at scale, the software platform must be designed as a **maintainable, production-ready product**, not merely a collection of isolated web pages.

### Core Architectural Principles
1. **Modular Monolith Architecture:** A single, unified Next.js 14 codebase organized into cohesive, domain-driven feature modules. Avoids the operational tax and distributed network latency of microservices while providing strict separation of concerns.
2. **Separation of Presentation, Business Logic, and Data Access:** UI components must never contain direct database access, raw SQL/Prisma operations, or complex scoring algorithms.
3. **Defense-in-Depth Security:** Edge middleware provides route-level redirects, while API route handlers and domain services enforce independent authentication, authorization, and tenant validation.
4. **Deterministic, Transparent Matching:** The recommendation engine must evaluate candidate qualifications deterministically with auditable scoring, eliminating random offsets (`Math.random()`).
5. **Strict Type Safety & Contract-Driven Validation:** All boundary inputs (HTTP requests, form inputs, route parameters) must be validated using Zod schemas before reaching business services.

---

## 2. Existing vs. Proposed Target Architecture

### 2.1 Current Architecture (Client-Side Prototype)
Currently, all pages run as client-side React components (`"use client"`). Matching, filtering, mock candidate generation, and simulated network delays reside directly in browser component state.

```mermaid
flowchart TD
    subgraph Browser ["Client Runtime (Browser)"]
        UI["All Pages ('use client')"]
        LocalState["React State (useState)"]
        ClientEngine["lib/recommendation-engine.ts (In-Memory)"]
        MockData["lib/internship-data.ts (6 Hardcoded Records)"]
        
        UI --> LocalState
        LocalState --> ClientEngine
        ClientEngine --> MockData
    end
```

### 2.2 Proposed Target Architecture (Layered Modular Monolith)

```mermaid
flowchart TD
    subgraph Client ["Presentation Tier (Server & Client Components)"]
        PublicViews["Public Pages (Marketing, FAQ, About) - RSC"]
        StudentViews["Student Portal (Dashboard, Applications) - Client Islands"]
        AdminViews["Admin Dashboard (Analytics, Reviews) - Client Islands"]
    end

    subgraph Security ["Security & Routing Tier"]
        Middleware["Next.js Middleware (Session Check & Role Routing)"]
    end

    subgraph API ["API & Controller Tier (/app/api/v1/*)"]
        API_Auth["/api/v1/auth/*"]
        API_Internships["/api/v1/internships/*"]
        API_Recommendations["/api/v1/recommendations/*"]
        API_Applications["/api/v1/applications/*"]
        API_Admin["/api/v1/admin/*"]
    end

    subgraph Domain ["Domain & Feature Services (/features/* & /lib/services/*)"]
        Svc_Rec["Recommendation Service (Weighted Multi-Factor)"]
        Svc_Internship["Internship Management Service"]
        Svc_Student["Student Profile Service"]
        Svc_App["Application Workflow Service"]
        Svc_Auth["Authentication Service (NextAuth/Bcrypt)"]
    end

    subgraph Data ["Data Access & Repository Tier (/lib/repositories/*)"]
        Repo_Internship["Internship Repository"]
        Repo_Student["Student Repository"]
        Repo_Application["Application Repository"]
        PrismaORM["Prisma Client ORM"]
        Database[("PostgreSQL / SQLite Database")]
    end

    Client --> Middleware
    Middleware --> API
    API --> Domain
    Domain --> Data
    Data --> PrismaORM
    PrismaORM --> Database
```

---

## 3. Server and Client Boundaries

In Next.js 14 App Router, every component is by default a **React Server Component (RSC)** unless explicitly declared with `"use client"`. The current repository marks every page with `"use client"`, which increases the JavaScript bundle size and slows initial page load.

### 3.1 Boundary Optimization Strategy

| Page / Component | Current Strategy | Proposed Target Strategy | Rationale |
| :--- | :--- | :--- | :--- |
| `app/about/page.tsx` | `"use client"` | **Server Component (RSC)** | Completely static content. Zero client-side interactivity or state needed. |
| `app/faq/page.tsx` | `"use client"` | **RSC + Client Island** | Page shell and FAQ data are rendered on the server; only the `<Accordion>` interactive toggle is a client island. |
| `app/success-stories/page.tsx` | `"use client"` | **Server Component (RSC)** | Static testimonials rendered on server with zero client JS payload. |
| `app/page.tsx` (Landing) | `"use client"` | **RSC Shell + Client Form** | Hero, Stats, and Features render as fast static HTML; only `<InternshipForm>` and `<ResultsSection>` are client islands. |
| `app/admin/page.tsx` | `"use client"` | **Server Data Load + Client Island** | Candidate lists and metrics are fetched on the server with user session verification; search/filter inputs run in a client island. |
| `components/internship-form.tsx` | `"use client"` | **Client Component** | Genuinely requires client-side event handlers, state bindings, and validation feedback. |
| `components/internship-filter.tsx` | `"use client"` | **Client Component** | Genuinely requires client-side interactive sliders, checkboxes, and immediate filter state propagation. |

---

## 4. Data Flow Architecture

### 4.1 Recommendation Engine Pipeline
The core value proposition of the PM Internship platform is matching candidates with high-relevance opportunities based on government criteria, education, skills, location, and sector interests.

```mermaid
flowchart TD
    A["Student Profile Input (Degree, Skills, Location, Sector)"] --> B["Zod Schema Validation (profile.schema.ts)"]
    B --> C["Hard Eligibility Gate (Disqualifies ineligibles: Degree, Min CGPA)"]
    C --> D["Multi-Factor Weighted Scoring Engine"]
    
    subgraph ScoringWeights ["Weighted Scoring (100% Total)"]
        D1["Skills Overlap (35%)"]
        D2["Educational Qualification (25%)"]
        D3["Location / Modality Match (15%)"]
        D4["Sector & Role Interest (15%)"]
        D5["Affirmative / Priority Category (10%)"]
    end
    
    D --> D1
    D --> D2
    D --> D3
    D --> D4
    D --> D5
    
    D1 & D2 & D3 & D4 & D5 --> E["Composite Score Calculation & Match Reasons Assembly"]
    E --> F["Deterministic Ranking & Tie-Breaking (Score DESC, Deadline ASC)"]
    F --> G["Typed Scored Results (/api/v1/recommendations)"]
```

#### Detailed Mathematical Formula:
$$\text{Total Score} = w_s \cdot S_{\text{skills}} + w_e \cdot S_{\text{education}} + w_l \cdot S_{\text{location}} + w_i \cdot S_{\text{interest}} + w_p \cdot S_{\text{priority}}$$

Where default initial weights are:
- $w_s = 0.35$ (Skills match ratio: $|\text{StudentSkills} \cap \text{RequiredSkills}| / |\text{RequiredSkills}|$)
- $w_e = 0.25$ (Education exact match = $1.0$, related field = $0.7$, general graduate = $0.4$)
- $w_l = 0.15$ (Same city/state = $1.0$, remote = $0.9$, hybrid same state = $0.75$, other = $0.2$)
- $w_i = 0.15$ (Sector of interest exact match = $1.0$, adjacent sector = $0.5$)
- $w_p = 0.10$ (First-generation learner, aspirational district quota, or affirmative category match)

### 4.2 Standard Mutation Pipeline (e.g., Application Submission)
```mermaid
sequenceDiagram
    autonumber
    actor Student as Student Browser
    participant API as Route Handler (/api/v1/applications)
    participant Auth as Session Guard
    participant Val as Zod Validator
    participant Svc as Application Service
    participant Repo as Application Repository
    participant DB as PostgreSQL Database

    Student->>API: POST /api/v1/applications { internshipId }
    API->>Auth: Validate JWT / Session Cookie
    Auth-->>API: Authorized (Student ID: usr_123)
    API->>Val: Validate payload against ApplicationSchema
    Val-->>API: Validated Data
    API->>Svc: applyForInternship(studentId, internshipId)
    Svc->>Repo: checkExistingApplication(studentId, internshipId)
    Repo-->>Svc: No prior application
    Svc->>Repo: checkInternshipOpen(internshipId)
    Repo-->>Svc: Status: ACTIVE, Vacancies > 0
    Svc->>Repo: createApplication({ studentId, internshipId, status: 'SUBMITTED' })
    Repo->>DB: INSERT INTO applications ...
    DB-->>Repo: Saved Record
    Repo-->>Svc: Application Entity
    Svc-->>API: Result { success: true, applicationId }
    API-->>Student: HTTP 201 Created
```

---

## 5. Security & Authorization Architecture

### 5.1 Defense-in-Depth Model
A common security vulnerability in Next.js applications is relying exclusively on `middleware.ts` for route protection. Because edge middleware can be bypassed by misconfigured matchers or internal rewrites, our architecture enforces security across three distinct layers:

1. **Layer 1: Perimeter Middleware (`middleware.ts`):**
   - Inspects session token on incoming requests.
   - Redirects unauthenticated visitors attempting to access `/admin/*` or `/student/*`.
2. **Layer 2: API Route Handler Session Verification:**
   - Every API handler under `/api/v1/*` extracts the authenticated session:
     ```typescript
     const session = await getServerSession(authOptions);
     if (!session || session.user.role !== 'ADMIN') {
       return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
     }
     ```
3. **Layer 3: Domain Service Tenant Isolation:**
   - Services verify that students can only inspect and modify their own applications:
     ```typescript
     if (application.studentId !== currentUserId && currentUserRole !== 'ADMIN') {
       throw new UnauthorizedError('Cannot access another candidate application');
     }
     ```

### 5.2 Role-Based Access Control (RBAC)
- **`STUDENT`:** Can create/update personal profile, browse internships, request recommendations, submit applications, view application status.
- **`ADMIN`:** Can create/update/archive internships, review candidate applications, view aggregate program metrics, download export reports.
- **`PARTNER_ORG` (Future):** Can view applicants to their organization's specific postings and schedule interviews.

---

## 6. Technical Risks & Mitigation Plan

| Risk Description | Severity | Likelihood | Mitigation Strategy |
| :--- | :--- | :--- | :--- |
| **Breaking Existing UI during Reorganization** | High | Low | Reorganize incrementally using Next.js route groups `(public)`, `(student)` which preserve 100% of existing URLs. |
| **Animation Incompatibility with Tailwind v4** | Medium | Low | Verify all Radix UI animation keyframes (`tw-animate-css`) using visual regression checks before touching styles. |
| **Recommendation Engine Latency at Scale** | High | Medium | Execute candidate qualification pre-filtering in database SQL indexes before calculating weighted mathematical scores on candidates. |
| **Data Leakage in Public Bundle** | High | Low | Move mock student data out of client components; serve data strictly through authenticated Server Components and secured API handlers. |
