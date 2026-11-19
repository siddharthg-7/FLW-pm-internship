# PROJECT_AUDIT.md
> Living document — updated as the project evolves.  
> Last updated: 2026-11-17

---

## 1. Original Problem Statement

> Students (undergraduates, diploma holders, recent graduates) across India have no unified, verifiable, AI-assisted discovery platform for the **Prime Minister's Internship Scheme** opportunities published by central government, PSUs, and large corporates. The existing approach requires students to monitor multiple portals, decode eligibility requirements manually, and apply without guidance.

---

## 2. Refined Problem Statement

**Who**: Indian students aged 18–25, majority Tier-2/3 city, regional-language speakers, low digital fluency.

**Pain points**:
1. Opportunities scattered across NSDC, company websites, state portals — no single source of truth.
2. Eligibility mismatch discovered only after applying (wasted effort).
3. No stipend benchmarking or quality signal (spam/fake listings).
4. Language barrier — most portals English-only.
5. No persistent profile to avoid re-entering data.

**Our differentiator**:
- AI-powered eligibility matching before showing results.
- 27-language support via Gemini translation.
- Admin-verified opportunity badges (trust signal).
- Offline-first design assumption (slow connections).

---

## 3. Existing Architecture

```
Next.js 14 App Router (TypeScript)
├── app/                    — Route pages (login, register, admin, student, internships, etc.)
├── components/             — UI components (Header, Hero, Admin portal, etc.)
├── features/               — Domain modules (auth, internships, recommendations, security, student, admin)
├── hooks/                  — React hooks (use-language, use-recommendations)
├── lib/                    — Shared libraries (db, ai, storage, languages)
├── middleware.ts            — i18n routing + admin Edge UX gate
├── messages/               — 27 JSON translation dictionaries
├── prisma/                 — Dual-schema (SQLite dev, PostgreSQL prod)
└── scripts/                — Bootstrap, test, translate utilities
```

**Database**: Prisma ORM → SQLite (dev) / Neon PostgreSQL (prod)  
**Auth**: Custom argon2id + HMAC sessions (no NextAuth)  
**i18n**: Custom middleware rewrite (no next-intl plugin)  
**AI**: Gemini API for translation, Neon AI Gateway for future LLM features

---

## 4. Identified Issues

### Critical 🔴
| # | Issue | Location | Impact |
|---|-------|----------|--------|
| C1 | `i18n/request.ts` is a stale `next-intl` artifact — still imports `next-intl/server` but `withNextIntl` was removed from `next.config.mjs`. Causes potential build confusion. | `i18n/request.ts` | Build risk |
| C2 | Student dashboard (`/student`) route has **no page.tsx** — returns 404 after login | `app/student/` | Broken post-login UX |
| C3 | `app/page.tsx` is `"use client"` — prevents server-side session pre-fetch; students land on generic home even when logged in | `app/page.tsx` | Missing personalization |
| C4 | Admin session cookie name mismatch: middleware checks `__Host-flw-session` in prod | `features/authentication/lib/auth-cookie.ts` | Auth bypass risk |
| C5 | No GEMINI_API_KEY validation at startup — translation endpoint silently fails if key missing | `app/api/translate/route.ts` | Silent failure |

### High ⚠️
| # | Issue | Location | Impact |
|---|-------|----------|--------|
| H1 | No student profile view/edit page — students can register but cannot view or update their profile | `app/student/` | Dead end after registration |
| H2 | No saved internships page — `app/student/saved/page.tsx` is a placeholder | `app/student/saved/` | Broken bookmark UX |
| H3 | Homepage `InternshipForm` submits as guest — authenticated students don't get pre-filled profile data | `app/page.tsx` | Poor UX for returning users |
| H4 | Footer says "© 2024" — hardcoded wrong year | `app/page.tsx` L150 | Minor credibility issue |
| H5 | Forgot-password page exists but OTP email sending is not wired to a real email provider | `app/forgot-password/` | Feature appears broken |

### Medium 🟡
| # | Issue | Location | Impact |
|---|-------|----------|--------|
| M1 | `DATABASE_PROVIDER` env switching (sqlite/postgresql) is fragile | `lib/db/index.ts` | Prod deployment risk |
| M2 | `NEXT_LOCALE` cookie path set to `/` without `HttpOnly` — readable by JS | `middleware.ts` | Minor security note |
| M3 | No loading.tsx for `/` — first contentful paint shows no skeleton | — | UX |
| M4 | 15-character password minimum is non-standard UX friction | `app/register/page.tsx` | Conversion drop |

---

## 5. Technology Decisions

| Concern | Choice | Reason |
|---------|--------|--------|
| Email OTP | Resend SDK | Simple, free tier sufficient |
| Session cookies | `__Host-` prefix in prod | Strongest same-site security |
| Rate limiting | In-memory (dev) + Upstash Redis (prod) | Already implemented |

---

## 6. Implementation Progress

| Task | Status |
|------|--------|
| Delete stale `i18n/request.ts` | ✅ Done |
| Fix student dashboard (`/student/page.tsx`) | 🔄 In Progress |
| Fix saved internships (`/student/saved/page.tsx`) | 🔄 In Progress |
| Fix homepage footer year | ⬜ TODO |
| Run full test suite | ⬜ TODO |

---

## 7. Testing Results

- **Unit + Integration**: 178 tests (last verified before context compaction)
- **E2E**: Playwright config present, not run
- **Type-check**: Clean (pre-compaction)

---

## 8. Remaining Limitations

1. Email OTP not connected to real SMTP/Resend — forgot-password UX is broken
2. No resume/document upload functionality (future scope)
3. No real-time internship data scraping — data is manually curated via admin portal
4. Mobile performance of DotField WebGL hero not benchmarked
