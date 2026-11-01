# Phased Architecture Migration Plan
**Project:** PM Internship Scheme Recommendation Platform (`FLW-pm-internship`)  
**Phase:** 4 – Architecture Engineering & System Design  
**Author:** Senior Software Engineer (AI Pair Programmer)  
**Date:** November 2, 2026  
**Status:** Migration Blueprint (Planning Phase – No Code Modified Yet)  

---

## 1. Migration Principles

To avoid breaking working functionality, migration will follow these strict engineering constraints:
1. **Incremental, Single-Concern Tasks:** Never restructure the entire repository in one sweeping operation. Each migration sub-phase must focus on a single domain or layer.
2. **Backwards Compatibility:** Public routes must retain their exact URLs throughout migration using Next.js route groups (`(public)`).
3. **Continuous Verification:** Every file relocation or refactoring must immediately pass:
   - `pnpm exec tsc --noEmit`
   - `pnpm lint`
   - `pnpm build`
4. **Git Discipline:** Every completed step must produce an isolated, logical Git commit with clear diff explanations.

---

## 2. File Relocation & Refactoring Matrix

Below is the definitive catalog of all existing repository files and their target destinations in the modular monolith:

| Current File Location | Proposed Target Location | Architectural Reason | Affected Consumers | Potential Breaking Changes | Verification Step |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`app/page.tsx`** | `app/(public)/page.tsx` | Route group encapsulation for public marketing views. | Root layout (`app/layout.tsx`) | None (Route groups do not alter `/` URL). | `pnpm build` (verify `/` prerender) |
| **`app/about/page.tsx`** | `app/(public)/about/page.tsx` | Group public informational routes; convert to Server Component. | Header links | None (URL remains `/about`). | `pnpm build` (verify `/about` prerender) |
| **`app/faq/page.tsx`** | `app/(public)/faq/page.tsx` | Group public FAQ route; isolate accordion client boundary. | Header links | None (URL remains `/faq`). | `pnpm build` (verify `/faq` prerender) |
| **`app/success-stories/page.tsx`** | `app/(public)/success-stories/page.tsx` | Group public testimonials; render as Server Component. | Header links | None (URL remains `/success-stories`). | `pnpm build` |
| **`app/support/page.tsx`** | `app/(public)/support/page.tsx` | Group public support contact form. | Header links | None (URL remains `/support`). | `pnpm build` |
| **`app/login/page.tsx`** | `app/(auth)/login/page.tsx` | Group authentication workflows under `(auth)`. | Header, redirect guards | None (URL remains `/login`). | `pnpm build` |
| **`app/register/page.tsx`** | `app/(auth)/register/page.tsx` | Group registration workflow under `(auth)`. | Login page, Header | None (URL remains `/register`). | `pnpm build` |
| **`app/forgot-password/page.tsx`** | `app/(auth)/forgot-password/page.tsx` | Group credential recovery workflows. | Login page | None (URL remains `/forgot-password`). | `pnpm build` |
| **`app/admin/page.tsx`** | `app/admin/page.tsx` *(Retained at location)* | Keep protected `/admin` route; extract table UI to `features/administration/components`. | Admin portal links | None. | `pnpm build` |
| **`app/admin/loading.tsx`** | `app/admin/loading.tsx` | Upgrade from `return null` to structured skeleton UI. | Admin route | None. | Verify loading transition |
| **`components/hero-section.tsx`** | `features/landing/components/hero-section.tsx` | Co-locate landing-specific presentation with landing domain. | `app/page.tsx` | Import path update | `pnpm exec tsc --noEmit` |
| **`components/stats-section.tsx`** | `features/landing/components/stats-section.tsx` | Co-locate stats presentation with landing domain. | `app/page.tsx` | Import path update | `pnpm exec tsc --noEmit` |
| **`components/features-section.tsx`** | `features/landing/components/features-section.tsx` | Co-locate feature grid with landing domain. | `app/page.tsx` | Import path update | `pnpm exec tsc --noEmit` |
| **`components/internship-form.tsx`** | `features/recommendations/components/internship-form.tsx` | Module-scope candidate questionnaire to recommendation feature. | `app/page.tsx` | Import path update | `pnpm exec tsc --noEmit` |
| **`components/internship-filter.tsx`** | `features/internships/components/internship-filter.tsx` | Module-scope filtering sidebar to internship search feature. | `app/page.tsx` | Import path update | `pnpm exec tsc --noEmit` |
| **`components/internship-card.tsx`** | `features/internships/components/internship-card.tsx` | Module-scope listing card to internship feature. | `results-section.tsx` | Import path update | `pnpm exec tsc --noEmit` |
| **`components/results-section.tsx`** | `features/recommendations/components/results-section.tsx` | Module-scope recommendation display to recommendation feature. | `app/page.tsx` | Import path update | `pnpm exec tsc --noEmit` |
| **`components/header.tsx`** | `components/layouts/header.tsx` | Elevate header to global layout component. | Root layout / pages | Import path update | `pnpm exec tsc --noEmit` |
| **`components/language-switcher.tsx`** | `components/shared/language-switcher.tsx` | Classify as shared cross-cutting utility. | Header component | Import path update | `pnpm exec tsc --noEmit` |
| **`lib/recommendation-engine.ts`** | `lib/services/recommendation.service.ts` | Elevate to server-side business service with weighted algorithm. | API routes | Decouple client-only simulateAPICall | Unit test execution |
| **`lib/internship-data.ts`** | `prisma/seed.ts` & `lib/repositories/internship.repository.ts` | Transition static mock arrays to database seed data and repository methods. | Recommendation service | Decouple hardcoded array | `pnpm build` |
| **`hooks/use-recommendations.tsx`** | `features/recommendations/hooks/use-recommendations.tsx` | Co-locate recommendation fetching hook with recommendation feature. | `app/page.tsx` | Import path update | `pnpm exec tsc --noEmit` |
| **`hooks/use-language.tsx`** | `hooks/use-language.tsx` *(Retained at location)* | Cross-cutting application hook for internationalization. | All components | None. | `pnpm exec tsc --noEmit` |

---

## 3. Step-by-Step Implementation Sequence

The migration will be carried out across future phases in the following strict order:

```mermaid
flowchart TD
    Step1["Step 1: Scaffolding Directory Structure (/features/*, /lib/services/*, /types/*)"]
    Step2["Step 2: Shared Types & Zod Schemas Extraction (/types/* & /lib/validations/*)"]
    Step3["Step 3: Business Logic Decoupling (RecommendationService & Repositories)"]
    Step4["Step 4: Presentation Feature Co-location (/features/* components & hooks)"]
    Step5["Step 5: Route Group Migration (/app/(public), /app/(auth), /app/(student))"]
    Step6["Step 6: Database & Prisma Integration (Models, Migrations, Seed)"]
    Step7["Step 7: Full Verification & Automated Tests"]

    Step1 --> Step2 --> Step3 --> Step4 --> Step5 --> Step6 --> Step7
```

### Milestone Details:
- **Milestone 4.1: Directory Scaffolding & Shared Types**  
  Create empty target directories without moving code. Move shared TypeScript interfaces from `lib/internship-data.ts` into `types/internship.ts` and `types/student.ts`. Re-export to avoid breaking existing imports.
- **Milestone 4.2: Domain Service Decoupling**  
  Extract recommendation math into `lib/services/recommendation.service.ts`. Add deterministic test cases with zero dependencies.
- **Milestone 4.3: Feature Co-location**  
  Move components into their respective `features/` folders one feature at a time, running `pnpm exec tsc --noEmit` after each move.
- **Milestone 4.4: Route Grouping**  
  Organize routes into `(public)` and `(auth)`. Verify that `next build` produces the exact same route endpoints.

---

## 4. Rollback & Disaster Recovery Strategy

Because each migration step will be executed on a clean git working tree and committed individually:
1. **Immediate Rollback:** If any step fails compilation or breaks a page during verification, the agent will execute `git restore .` to revert the uncommitted changes immediately.
2. **Commit Isolation:** Every commit will encompass only a single logical file move or refactor, allowing clean `git revert` operations without unwinding the entire project.
3. **Zero Data Loss:** No database or production data exists in this phase, eliminating data loss hazards.
