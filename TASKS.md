# TASKS.md — Implementation Backlog
> Updated: 2026-11-17

## 🔴 Critical — Fix First

- [ ] **C1** Delete `i18n/request.ts` (stale next-intl artifact)
- [ ] **C2** Create `app/student/page.tsx` — student dashboard (profile + saved + search)
- [ ] **C3** Create `app/student/saved/page.tsx` — saved/bookmarked internships list
- [ ] **C4** Verify session cookie name consistency in `auth-cookie.ts` and middleware
- [ ] **C5** Add `GEMINI_API_KEY` presence check in `app/api/translate/route.ts`

## ⚠️ High — Next Sprint

- [ ] **H1** Wire forgot-password OTP to Resend email
- [ ] **H2** Personalize homepage for authenticated students
- [ ] **H3** Fix footer year (hardcoded `2024` → `new Date().getFullYear()`)
- [ ] **H4** Create student profile edit page (`/student/profile`)
- [ ] **H5** Add empty-state / onboarding message to admin internship list

## 🟡 Medium — Polish

- [ ] **M1** Add `loading.tsx` for root route skeleton
- [ ] **M2** Run `pnpm build` clean
- [ ] **M3** Run full `pnpm test` suite — ensure 178 still green
- [ ] **M4** Run `pnpm tsc --noEmit` clean
- [ ] **M5** Git commit + push all changes

## ✅ Done

- [x] English as default locale at `/`
- [x] 27-language i18n system
- [x] Admin Edge UX Gate in middleware
- [x] Argon2id auth (login, register, session)
- [x] Neon PostgreSQL schema + migration
- [x] Hero section with DotField WebGL
- [x] Radial gradient home background
- [x] Glassmorphic header + stats + features sections
- [x] Production build successful
- [x] 178 tests passing
