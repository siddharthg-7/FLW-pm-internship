# Stage 3: Open-Source Research & Technology Specification

**Project**: Prime Minister's Internship Scheme Recommendation & Discovery Platform (`FLW-pm-internship`)  
**Status**: Formalized & Approved for Implementation  
**Date**: November 2026  
**Scope Target**: Production Hardening, Accessible UI, Cryptographic OTP, Client/Server Search & DPDP Compliance  

---

## 1. Executive Summary

Following the completion and validation of **Stage 1 (Repository Audit & Core Fixes)** and **Stage 2 (Problem Validation & Product Direction)**, Stage 3 establishes the rigorous open-source architectural foundation for the platform's production capability.

This specification benchmarks, evaluates, and selects open-source tools across four technical domains:
1. **Cryptographic OTP & Email Dispatch** (Account recovery, session verification)
2. **HeroUI v3 & React Aria Componentry** (WCAG 2.1 AA accessible, compound design system)
3. **High-Performance Faceted Search & Indexing** (Sub-50ms deterministic query execution)
4. **Data Protection, Digital Privacy (DPDP Act 2023) & Zod Runtime Schemas**

---

## 2. Research Area 1: Cryptographic OTP & Email Dispatch

### Problem Statement
In Stage 1, password reset was migrated from an insecure stub to HMAC-SHA256 OTP verification in `features/authentication/actions/password-reset.ts`. In local development, the 6-digit numeric token is logged to a secure console mock. Production deployment requires reliable, authenticated SMTP/API dispatch without leaking OTP tokens or incurring latency spikes.

### Options Evaluated
| Criterion | Option A: Nodemailer (SMTP) | Option B: Resend SDK (HTTP API) | Option C: Console / Development Transport |
| :--- | :--- | :--- | :--- |
| **Transport Protocol** | TLS socket over Port 587/465 | HTTPS REST API (`POST /emails`) | In-memory log stream |
| **Cold-Start Impact** | TCP handshake + TLS negotiation (~300–600ms) | HTTP/2 keepalive via fetch (~80–150ms) | Instantaneous (<1ms) |
| **Bundle Footprint** | ~48 KB (CJS/Node runtime only) | ~12 KB (Universal fetch) | 0 KB |
| **Deliverability Tracking** | Manual delivery notifications | Webhook callbacks for bounce/spam | Console only |
| **Vercel / Serverless Fit** | May face socket timeouts under edge runtime | First-class edge and serverless runtime support | Universal |
| **License** | MIT | MIT | MIT |

### Architectural Decision
* **Development & Automated Tests (`NODE_ENV === 'development' | 'test'`)**: Retain the deterministic console mock (`[SECURITY ALERT - CONSOLE MOCK]`) so all 178 Vitest tests execute offline without network dependencies.
* **Production (`NODE_ENV === 'production'`)**: Introduce a pluggable email provider adapter interface (`EmailDispatchProvider`). If `RESEND_API_KEY` is present, route via Resend HTTP API; if `SMTP_HOST` is configured, fallback to Nodemailer; otherwise, log an administrative audit alert.
* **Cryptographic Token Lifecycle**:
  - OTP length: 6 numeric digits generated via `crypto.randomInt(100000, 999999)`.
  - Expiry: 10 minutes (600 seconds) strict TTL.
  - Storage: SHA-256 hash stored in SQLite/PostgreSQL `PasswordResetToken` table; cleartext is never persisted.
  - Rate Limiting: Maximum 3 attempts per IP per 15 minutes; account-level exponential backoff.

---

## 3. Research Area 2: HeroUI v3 & React Aria Componentry

### Problem Statement
The platform requires an accessible, high-performance UI system adhering to Government of India web accessibility guidelines (GIGW) and WCAG 2.1 Level AA. HeroUI v3 (`@heroui/react`) built on React Aria and Tailwind CSS v4 provides headless primitive behaviors with zero runtime layout thrashing.

### Options Evaluated
| Component | Native HTML / Custom CSS | Radix UI / Shadcn | HeroUI v3 (`@heroui/react`) |
| :--- | :--- | :--- | :--- |
| **Keyboard Accessibility** | Manual `aria-*` and keydown listeners | Automated React primitives | Native React Aria state machines |
| **Design Language** | Ad-hoc CSS rules | Tailwind v3 utility classes | Tailwind CSS v4 + OKLCH sovereign palette |
| **SSR Hydration Defense** | High risk of ID/attribute mismatch | Low risk with Client wrappers | Deterministic SSR ID generation |
| **Compound Composability** | Weak | High | High (Slots, Polymorphic `asChild`) |

### Selected HeroUI v3 Architecture
1. **Interactive Cards (`@heroui/react/card`)**: Utilized in student recommendation listings and company provenance badges (`VerifiedCompanyBadge`).
2. **Accessible Modals (`@heroui/react/modal`)**: Utilized for pre-application pre-flight checklists before redirecting to `pminternship.mca.gov.in`.
3. **Compound Filters (`@heroui/react/select`, `@heroui/react/tabs`)**: Segmenting internships by Qualification (Polytechnic, ITI, General Degree, Computing), Sector, and District.
4. **Hydration Protection Guarantee**: Static spoke and coordinate definitions implemented in [components/ui/scheme-logo.tsx](file:///c:/project-self-1/FLW-pm-internship/components/ui/scheme-logo.tsx) to prevent floating-point mismatches between server V8 and client V8.

---

## 4. Research Area 3: Client/Server Search & Filtering Performance

### Problem Statement
The platform must enable sub-50ms multi-facet filtering (stipend, district, sector, qualification) across 500+ active corporate opportunities.

### Options Evaluated
| Search Strategy | Architecture | Latency (500 items) | Offline / PWA Support | Server Load |
| :--- | :--- | :--- | :--- | :--- |
| **Full Server Round-Trip** | Server Actions / Next.js API | 120ms – 350ms (network dependent) | None | High (hits database per keystroke) |
| **miniSearch (Client In-Memory)** | In-memory prefix inverted index | **8ms – 18ms** | Full offline search | Zero server hits after initial load |
| **Fuse.js (Client Fuzzy)** | Bitap fuzzy distance | 25ms – 60ms | Full offline search | Zero server hits |
| **Hybrid Cache + In-Memory** | SWR / React Query cached dataset + local filter | **< 15ms** | Full cached offline search | Minimized (1 query per session) |

### Architectural Decision
* **Hybrid Discovery Pattern**:
  - Initial dataset (500 curated corporate listings) is loaded once upon visiting `/internships` or the discovery section.
  - Active filtering (district, qualification equivalence, stipend range, mode) runs purely in client-side memory using the deterministic scoring engine (`features/recommendations/lib/recommendation-engine.ts`).
  - Search queries execute with sub-20ms responsiveness with zero server round-trips.

---

## 5. Research Area 4: Zod Runtime Schema Validation & DPDP Act Compliance

### Statutory Privacy Requirements (Digital Personal Data Protection Act, 2023)
The platform handles sensitive student information:
- Full Legal Name
- Date of Birth & High School Marksheet details
- Mobile Number & Email Address
- Annual Family Income (< ₹8,00,000 statutory limit)
- Aadhaar Linkage Status

### Compliance Implementation Specifications
1. **Masked Aadhaar Representation**:
   - The platform **never** stores raw 12-digit Aadhaar numbers.
   - UI exclusively displays verification status and masked references: `XXXX-XXXX-9821`.
2. **Strict Zod Runtime Validation**:
   - `StudentRegistrationSchema`: Enforces statutory age boundary (21 <= age <= 24).
   - `AcademicProfileSchema`: Rejects prohibited qualifications (IIT, IIM, IISc, NLU, MBBS, MD, CA, CS).
   - `FamilyIncomeSchema`: Strictly rejects annual income declarations >= ₹8,00,000.
3. **Audit Immutability**:
   - Administrative edits, verification approvals, and status changes are permanently recorded in `AuditLog` with actor ID, timestamp, and client IP hash.

---

## 6. Stage 3 Technology Decision Matrix

| Technology | Role in Platform | Selected Choice | Version | Key Justification |
| :--- | :--- | :--- | :--- | :--- |
| **UI Framework** | Component System | HeroUI v3 (`@heroui/react`) | `v3.0.0+` | React Aria accessibility, Tailwind v4 OKLCH token support |
| **Motion & Scroll** | Entrance Animations | Vanilla `IntersectionObserver` + CSS | Web API | Zero JS runtime overhead, respects `prefers-reduced-motion` |
| **Validation** | Runtime Schema Enforcer | Zod | `v3.23+` | TypeScript type inference, zero-trust server action validation |
| **Auth Cryptography**| Password Hashing | `@node-rs/argon2` | Argon2id | OWASP recommended password hashing algorithm |
| **Session Cryptography**| Token Hashing | Node.js `crypto` | SHA-256 | High entropy 256-bit CSPRNG tokens |
| **Database ORM** | Schema & Migrations | Prisma ORM | `v5.22+` | Type-safe queries, SQLite/PostgreSQL portability |
| **Multilingual AI** | Translation Fallback | Gemini 2.5 Flash (`@google/genai`) | `v0.1+` | Native 27 Indian language translation with in-memory fallback |
| **Test Framework** | Unit & Integration E2E | Vitest | `v5.1+` | Sub-second test execution across 12 test suites (178 tests) |

---

## 7. Next Action Steps (Transitioning to Stage 4)

1. **Sprint 4.1**: Upgrade dashboard opportunity cards to HeroUI v3 accessible card patterns.
2. **Sprint 4.2**: Implement in-memory client search indexing for instant multi-facet filtering.
3. **Sprint 4.3**: Integrate DPDP data minimization badges and pre-flight application checklist modal.
