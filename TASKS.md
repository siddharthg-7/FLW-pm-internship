# TASKS.md — Implementation Backlog
> Checkpoint Stage: Stage 1 Completed & Verified (Commit `0b6d2e0`) | Stage 2 In Progress  
> Last updated: 2026-11-21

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

## 📋 Stage 2: Problem Validation & Product Direction TO-DO List

- [ ] **Task 2.1 — User Persona & Qualification Mapping**:
  * Map specific target student personas: Polytechnic Diploma (Mechanical, Electrical, Civil), Non-Engineering Graduates (B.Com, B.Sc, B.A.), and Professional Tech (BCA, B.Tech).
  * Document their specific discovery bottlenecks (language, location constraints, stipend expectations, eligibility anxiety).

- [ ] **Task 2.2 — Deterministic vs. AI Boundary Specification**:
  * Formalize what MUST be deterministic: Statutory eligibility criteria (Age 21–24, Degree equivalence, Academic year, Deadline).
  * Formalize what AI/ML enhances: Multilingual translation (Gemini API for 27 languages) and fuzzy skill alias mapping (e.g. `py` → `python`).
  * Explicitly reject conversational chatbots that risk hallucinating government guidelines.

- [ ] **Task 2.3 — Competitive & Alternative Benchmark**:
  * Benchmark against the Official MCA portal (`pminternship.mca.gov.in`), commercial portals (Internshala, Unstop), and informal channels (Telegram/WhatsApp alerts).
  * Identify exact competitive differentiators: 100% verified provenance, zero course ads, deterministic eligibility-first matching.

- [ ] **Task 2.4 — 4-Quadrant Assumption Validation**:
  * Separate items into: (1) Verified Facts, (2) Reasonable Assumptions, (3) Unverified Hypotheses (to discard), (4) Hard Technical Constraints.

- [ ] **Task 2.5 — End-to-End User Journey Specification**:
  * Map the 4 primary flows: Anonymous Discovery, Authenticated Student Personalization, Bookmark Management, and Administrative Provenance Verification.

- [ ] **Task 2.6 — Anti-Complexity Scope Lock**:
  * Define what will NOT be built (No internal ATS, no resume upload parsers, no candidate-recruiter messaging).

- [ ] **Task 2.7 — Stage 2 Checkpoint Sign-Off**:
  * Present the validated product direction for final user decision before advancing to Stage 3 (Open-Source Research).
