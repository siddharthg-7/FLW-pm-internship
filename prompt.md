# Phase 5.5D — Complete Internship Discovery Experience

Project:
`C:\project-self-1\FLW-pm-internship`

## Objective

Complete the internship discovery experience by implementing missing filters, improving search, and providing a dedicated saved-internships experience.

The database-driven discovery functionality already exists.

Extend the existing implementation. Do not rebuild it.

Preserve the current UI design and component architecture.

This is an execution task.

## Stage 1 — Audit Existing Functionality

Inspect:

- `features/internships/services/internship-service.ts`
- `features/internships/actions/`
- `app/page.tsx`
- `app/internships/[id]/page.tsx`
- `components/internship-card.tsx`
- `components/internships/`
- `features/student/actions/`
- `features/student/lib/profile.ts`
- Prisma opportunity and bookmark models

Create an internal gap analysis identifying:
- Existing working filters.
- Missing filters.
- Existing bookmark functionality.
- Missing saved-internship UI.
- Any remaining mock data or disconnected controls.

Do not duplicate existing functionality.

## Stage 2 — Complete Search and Filtering

Implement only filters supported by actual database fields.

Audit and support where available:

1. Keyword search.
2. Skills.
3. Location.
4. State.
5. Work mode.
6. Engagement type.
7. Work schedule.
8. Organization type.
9. Compensation range.
10. Education eligibility.
11. Academic year eligibility.
12. Application deadline.
13. Verification status.

Requirements:

- Multiple filters must work together.
- Search should be case-insensitive.
- Empty filters must not restrict results.
- Invalid filter values must be rejected or safely ignored.
- Do not silently treat missing database values as matches.
- Add pagination or an equivalent scalable strategy.
- Add useful sorting, including deadline and relevance where supported.
- Preserve existing recommendation-engine behavior.

Do not create filters that have no meaningful underlying data.

## Stage 3 — Better Search Experience

Improve the existing search UI:

- Search by internship title, organization, skills and location.
- Show active filters.
- Provide a clear-all-filters action.
- Display the number of matching results.
- Preserve search state when navigating between relevant pages.
- Show meaningful empty states.
- Show loading and error states.

Avoid excessive database queries on every keystroke. Use an appropriate debounce or submission strategy.

## Stage 4 — Saved Internships Page

Create a dedicated page, preferably:

`/student/saved`

Requirements:

- Display the authenticated student's saved internships.
- Use actual database bookmark records.
- Reuse existing bookmark actions.
- Allow removing saved internships.
- Link to internship details.
- Display an empty state when nothing is saved.
- Handle deleted, archived or expired opportunities appropriately.
- Ensure bookmarks remain persistent across sessions.

Only authenticated students may access this page.

## Stage 5 — Bookmark Consistency

Verify that bookmark state is consistent across:

- Homepage internship cards.
- Recommendation results.
- Internship details pages.
- Saved internships page.

Requirements:

- Adding a bookmark updates the interface.
- Removing a bookmark updates the interface.
- Refreshing the page preserves the correct state.
- Students cannot change another student's bookmarks.
- Guests receive an appropriate login prompt.

Avoid inconsistent optimistic UI states when a server action fails.

## Stage 6 — Browser Testing

If Playwright or another browser automation tool is available, test:

1. Guest searches internships.
2. Guest applies multiple filters.
3. Student logs in.
4. Student sees personalized recommendations.
5. Student bookmarks an internship.
6. Student opens Saved Internships.
7. Student removes a bookmark.
8. Student refreshes the page.
9. Student opens an internship detail page.
10. Student uses the external application link.

Record any issues discovered and fix them.

Do not claim browser testing if it was not performed.

## Stage 7 — Automated Testing

Add tests for:

- Every implemented filter.
- Multiple simultaneous filters.
- Invalid filter values.
- Empty search results.
- Pagination.
- Sorting.
- Saved internship retrieval.
- Bookmark addition and removal.
- Bookmark consistency.
- Expired or archived opportunities.
- Cross-student isolation.
- Unauthorized access to saved internships.

Run the full test suite.

Also execute:

- `pnpm tsc --noEmit`
- ESLint
- `pnpm next build`
- `pnpm db:verify:parity`

## Stage 8 — Documentation and Git

Create:

`docs/PHASE_5_5D_SEARCH_BOOKMARKS_REPORT.md`

Include:
- Existing features reused.
- New features implemented.
- Filters supported.
- Tests and results.
- Browser verification.
- Known limitations.

Review the Git diff.

Commit:

`feat(discovery): complete internship search filters and saved opportunities`

Push to:

`origin/main`.

## Completion Criteria

The phase is complete only when:

- Search works against real database records.
- Supported filters work together.
- Pagination and sorting work.
- Saved internships have a dedicated page.
- Bookmark state remains consistent across pages.
- Authorization is enforced server-side.
- Tests pass.
- Production build succeeds.

Do not replace real data with mock data.

Do not stop after creating a plan.

Execute the implementation and provide an honest completion report.