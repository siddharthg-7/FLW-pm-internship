# TASKS.md — Implementation Backlog
> Checkpoint Stage: Stage 1 Completed | Stage 2 Completed | Stage 3 Completed | Stage 4 Ready  
> Last updated: 2026-11-24  

---

## 🏁 Stage 1: Repository Audit & Core Fixes (COMPLETED)

- [x] **Audit Core Systems**: 178 tests verified passing, dual Prisma engines checked, middleware analyzed.
- [x] **Purge Stale Code**: Deleted orphaned `i18n/request.ts` (stopped Webpack extractor conflicts).
- [x] **Student Dashboard (`app/student/page.tsx`)**: Built server-side protected student landing hub with live scored recommendations.
- [x] **Session-Aware Header (`components/header.tsx`)**: Displays authenticated student badge, "My Matches", "Saved", and "Sign Out" actions.
- [x] **Real Password Reset (`app/forgot-password/page.tsx`)**: Connected UI to real HMAC OTP server actions (`requestPasswordResetAction`, `resetPasswordWithOtpAction`).
- [x] **Hero Visual Stacking**: Preserved `DotField` at `z-0` behind `WavyRippleBackground` at `z-[1]` with `pointer-events-none`.
- [x] **Verification Gates**: Strict TypeScript compilation passing (0 errors); all 178 Vitest tests passing.
- [x] **Checkpoint Commit**: Created and pushed empty commit `0b6d2e0` to `origin/main`.

---

## 🎯 Stage 2: Problem Validation & Product Direction (COMPLETED)
> See full specification in [`docs/STAGE_2_PROBLEM_VALIDATION.md`](file:///c:/project-self-1/FLW-pm-internship/docs/STAGE_2_PROBLEM_VALIDATION.md) and conversation artifact.

- [x] **Task 2.1 — User Persona & Qualification Mapping**:
  * Formalized 3 core student personas: Ramesh (Polytechnic Mechanical Diploma), Priya (General B.Com graduate), and Ankit (Non-premier BCA technical graduate), plus administrative curator Sunita.
- [x] **Task 2.2 — Deterministic vs. AI Boundary Specification**:
  * Locked statutory eligibility (Age 21-24, education qualification equivalence, income ceiling < ₹8L, non-IIT/IIM/IISc exclusion) to 100% deterministic rule calculation.
  * AI strictly designated for multilingual localization (Gemini 2.5 Flash for 27 languages) and fuzzy query taxonomy expansion.
- [x] **Task 2.3 — Competitive & Alternative Benchmark**:
  * Benchmarked against official MCA portal (`pminternship.mca.gov.in`), commercial job boards (Internshala, Unstop), and informal social alerts.
  * Established core differentiator: 100% verified corporate CIN provenance, zero ad spam, instant pre-application eligibility calculation.
- [x] **Task 2.4 — 4-Quadrant Assumption Validation**:
  * Validated statutory rules and mobile-first demographic reality.
  * Discarded unverified assumptions: generative conversational search, resume ATS scoring, and recruiter direct messaging.
- [x] **Task 2.5 — End-to-End User Journey Specification**:
  * Mapped 4 core workflows: Anonymous Discovery, Authenticated Personalization & Bookmarking, Pre-Flight Official Application Redirection, and Administrative Provenance Verification.
- [x] **Task 2.6 — Anti-Complexity Scope Lock**:
  * Explicitly locked out ATS resume builder, video interview screening, private paid listings, and automated MCA web scraping.
- [x] **Task 2.7 — Stage 2 Deliverable Artifact & Decision Gate**:
  * Documented in `docs/STAGE_2_PROBLEM_VALIDATION.md` and user artifact; submitted for user sign-off.

---

## 🔬 Stage 3: Open-Source Research Backlog (COMPLETED)
> See full specification in [`docs/STAGE_3_OPEN_SOURCE_RESEARCH.md`](file:///c:/project-self-1/FLW-pm-internship/docs/STAGE_3_OPEN_SOURCE_RESEARCH.md).

- [x] **Task 3.1 — Resend SDK / Nodemailer Evaluation**:
  * Benchmarked SMTP socket vs. HTTPS REST API dispatch for 6-digit cryptographic OTP tokens; retained test console transport with production adapter interface.
- [x] **Task 3.2 — HeroUI v3 & React Aria Components Integration**:
  * Evaluated accessible compound UI components (Card, Select, Modal, Tabs) and resolved SSR hydration vulnerabilities.
- [x] **Task 3.3 — Client/Server Search & Filtering Performance**:
  * Benchmarked in-memory client filtering (< 20ms) vs. repeated database queries (120–350ms); designed hybrid single-fetch cache pattern.
- [x] **Task 3.4 — Zod Schema Validation & DPDP Compliance**:
  * Formalized Digital Personal Data Protection (DPDP Act 2023) standards: masked Aadhaar (`XXXX-XXXX-9821`), age boundaries, and immutable audit logs.
- [x] **Task 3.5 — Stage 3 Technology Decision Matrix**:
  * Compiled formal technology evaluation report in `docs/STAGE_3_OPEN_SOURCE_RESEARCH.md`.

---

## 🚀 Stage 4: Implementation & Polish (UPCOMING)

- [ ] **Task 4.1 — HeroUI v3 Compound Components Integration**:
  * Implement accessible opportunity cards and filters across the student dashboard and search views.
- [ ] **Task 4.2 — Pre-Flight Official Portal Checklist Modal**:
  * Display a pre-application checklist verifying Aadhaar linkage, bank DBT readiness, and required documents before redirecting to `pminternship.mca.gov.in`.
- [ ] **Task 4.3 — DPDP Masked Data & Student Profile Controls**:
  * Implement explicit data minimization and privacy badges across student registration and profile views.
