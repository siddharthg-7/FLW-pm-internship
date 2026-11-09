# FLW PM Internship — Runtime Stabilization + Phase 5.5D

Repository:
`C:\project-self-1\FLW-pm-internship`

Previous commit:
`83b886b`

## PART A — Verify and Stabilize the SQLite Runtime Fix

Before starting new features, verify the latest SQLite changes.

### 1. Inspect the changes

Inspect:
- `next.config.mjs`
- `lib/db/sqlite.ts`
- The modified `bindings.js`
- `.gitignore`
- Prisma database initialization
- Authentication Server Actions

Determine whether modifying the internal `bindings.js` dependency file is necessary.

Do not retain a direct dependency modification simply because it makes the current development server work.

If the modification is inside `node_modules`:
- Identify the package and exact version.
- Determine whether the Webpack external configuration fixes the original problem independently.
- Remove the dependency modification if it is unnecessary.
- If a patch is genuinely required, use a reproducible package-manager patch mechanism rather than an untracked manual edit.

### 2. Test actual registration

Use a fresh test email address.

Execute the complete flow:

1. Open `/register`.
2. Submit valid student details.
3. Confirm the Server Action executes successfully.
4. Confirm the User record is created.
5. Confirm StudentProfile is created.
6. Confirm AcademicProfile is created.
7. Confirm the transaction does not create partial records on failure.
8. Confirm redirect to `/login?registered=true`.
9. Log in with the newly registered account.
10. Confirm a valid authenticated session is created.
11. Log out and confirm the session is invalidated.

Also test duplicate email registration.

Never print passwords, API keys, or session tokens.

### 3. Verify runtime stability

Restart the development server after applying changes.

Test:
- `/register`
- `/login`
- `/`
- `/student/profile`
- `/admin`

Record actual HTTP results and Server Action outcomes.

A successful page response is not sufficient evidence that its backend actions work.

Run the existing test suite, TypeScript, ESLint and production build.

Do not continue if registration still fails.

---

# PART B — Phase 5.5D: Complete Search, Filters and Saved Internships

After Part A passes, continue implementation.

## Stage 1 — Audit Existing Functionality

Inspect:
- `features/internships/services/internship-service.ts`
- `features/internships/actions/`
- `app/page.tsx`
- `app/internships/[id]/page.tsx`
- `components/internship-card.tsx`
- `features/student/actions/`
- `features/student/lib/profile.ts`
- Prisma opportunity and bookmark models.

Identify existing functionality and missing functionality.

Reuse existing services and components.

Do not rebuild working features.

## Stage 2 — Complete Search and Filtering

Support the following filters where actual database fields exist:

1. Keyword
2. Skills
3. Location
4. State
5. Work mode
6. Engagement type
7. Work schedule
8. Organization type
9. Compensation range
10. Education eligibility
11. Academic year eligibility
12. Application deadline
13. Verification status

Requirements:
- Multiple filters must work together.
- Search must be case-insensitive.
- Empty filters must not restrict results.
- Invalid filter values must be safely rejected.
- Missing data must not be silently treated as a match.
- Add pagination.
- Add relevant sorting options.
- Preserve deterministic recommendation behavior.

Do not create filters unsupported by the data model.

## Stage 3 — Improve Search Experience

Implement:
- Active filter indicators.
- Clear-all-filters control.
- Matching result count.
- Useful empty states.
- Loading and error states.
- Search-state preservation through URL query parameters where appropriate.
- Debouncing or form submission to avoid excessive database queries.

Preserve the existing visual design.

## Stage 4 — Saved Internships Page

Create:

`/student/saved`

Requirements:
- Authentication required.
- Display the current student's actual saved internships.
- Reuse existing bookmark actions.
- Allow removal of saved opportunities.
- Link to internship detail pages.
- Display an empty state.
- Handle expired, archived or deleted opportunities appropriately.

Never accept a browser-provided student ID as proof of ownership.

## Stage 5 — Bookmark Consistency

Verify bookmark behavior across:
- Homepage cards.
- Recommendation results.
- Internship detail pages.
- Saved internships page.

Ensure:
- Bookmark additions persist.
- Bookmark removals persist.
- Refreshing preserves the correct state.
- Failed Server Actions restore the correct UI state.
- Cross-student access remains impossible.

## Stage 6 — Browser Testing

If browser automation is available, test this exact journey:

1. Guest searches opportunities.
2. Guest applies multiple filters.
3. Student logs in.
4. Student views recommendations.
5. Student bookmarks an opportunity.
6. Student opens Saved Internships.
7. Student removes a bookmark.
8. Student refreshes.
9. Student opens an internship detail page.
10. Student uses an eligible external application link.

Capture and fix runtime errors.

Do not claim browser testing if it was not performed.

## Stage 7 — Automated Testing

Add tests covering:
- Every implemented filter.
- Combined filters.
- Invalid filter values.
- Empty results.
- Pagination.
- Sorting.
- Saved internship retrieval.
- Bookmark creation and removal.
- Bookmark consistency.
- Expired and archived opportunities.
- Cross-student isolation.
- Unauthorized saved-page access.

Run:

- `pnpm test`
- `pnpm tsc --noEmit`
- ESLint
- `pnpm next build`
- `pnpm db:verify:parity`

## Stage 8 — Documentation and Git

Create:

`docs/PHASE_5_5D_SEARCH_BOOKMARKS_REPORT.md`

Document:
- SQLite runtime fix verification.
- Any dependency patch retained or removed and why.
- Search and filter functionality.
- Saved internships implementation.
- Tests and exact results.
- Browser testing.
- Remaining limitations.

Review the full Git diff.

Commit:

`feat(discovery): complete internship search filters and saved opportunities`

Push to `origin/main`.

## Completion Rules

Do not mark the phase complete unless:

1. Registration successfully creates database records.
2. Login works using the registered account.
3. The SQLite runtime fix survives a fresh development-server restart.
4. Search and filters operate on real database records.
5. Saved internships persist.
6. Server-side authorization is enforced.
7. Tests pass.
8. Production build succeeds.

Clearly separate implemented, tested and unverified functionality.

**Execute the work. Do not return only a plan.**