# Phase 5.5C — Real Internship Discovery and Database Integration

Project:
`C:\project-self-1\FLW-pm-internship`

## Main Objective

Transform the current homepage from a mock internship discovery interface into a functioning database-driven internship discovery platform.

The existing backend, recommendation engine, student profile, authentication and database foundation must be reused.

Preserve the existing frontend design.

Do not redesign the homepage unnecessarily.

This is an execution task, not a planning-only task.

---

## Stage 0 — Security and Previous Feature Audit

Before implementation:

1. Rotate the previously exposed data.gov.in API key.
2. Update the local `.env.local` with the newly generated key.
3. Never print the key in terminal output or commit it.
4. Inspect whether the application actually uses this API key.
5. If the key is not needed, remove the unused configuration.
6. Audit `features/student/data/academic-directory.ts`.
7. Identify which institution records have authoritative source evidence.
8. Do not label an institution officially recognized without supporting evidence.
9. Clearly distinguish verified, unverified and user-submitted institutions.
10. Add tests for the new institution API and searchable combobox.

Do not claim comprehensive national coverage without evidence.

---

## Stage 1 — Audit Existing Internship Architecture

Inspect:

- `app/page.tsx`
- `features/internships/`
- `features/recommendations/`
- `features/student/`
- Prisma opportunity models
- Internship seed data
- Existing recommendation adapter
- Existing search and filtering components
- Existing bookmark Server Actions

Identify:
- Which internship data is stored in the database.
- Which data is still hardcoded.
- Which UI controls are disconnected.
- Which existing functions can be reused.

Do not duplicate existing models or business logic.

---

## Stage 2 — Real Internship Listing

Replace the homepage's hardcoded internship array and simulated API calls with real database queries.

Requirements:

1. Fetch opportunities from the database.
2. Display real opportunity information.
3. Show title, organization, location, work mode, engagement type, stipend and deadline where available.
4. Display verification status accurately.
5. Display source information where available.
6. Display an appropriate empty state.
7. Handle loading and database errors.
8. Never display invented student counts, placements or success metrics.

Seed data must have truthful provenance.

Synthetic examples must never appear as verified real opportunities.

---

## Stage 3 — Internship Search and Filters

Implement functional search and filters.

Support the existing domain fields:

- Keyword
- Skills
- Location
- State
- Work mode
- Engagement type
- Work schedule
- Organization type
- Compensation
- Education eligibility
- Application deadline
- Verification status

Important:

Only implement filters supported by actual database fields.

Do not introduce phantom filters.

Ensure multiple filters work together correctly.

Add pagination or another suitable strategy if the dataset grows.

---

## Stage 4 — Recommendation Integration

Connect the existing deterministic recommendation engine to real database opportunities.

Requirements:

1. Use the authenticated student's persisted profile.
2. Use persisted skills, interests and preferences.
3. Preserve the existing eligibility states:
   - ELIGIBLE
   - INELIGIBLE
   - UNKNOWN
4. Keep eligibility separate from relevance scoring.
5. Do not invent missing student information.
6. Do not silently treat unknown eligibility as eligible.
7. Preserve deterministic scoring.
8. Display why an opportunity was recommended.
9. Allow unauthenticated users to browse public opportunities.
10. Prompt unauthenticated users to log in when personalized recommendations are requested.

Do not modify recommendation weights without documenting the reason and updating tests.

---

## Stage 5 — Internship Details

Create a dedicated internship details page.

Suggested route:

`/internships/[id]`

Display:

- Internship title
- Organization
- Description
- Responsibilities
- Required skills
- Education requirements
- Location
- Work mode
- Duration
- Compensation
- Deadline
- Source
- Verification information
- Application instructions

Use only fields that exist or are added with proper validation.

Provide an external application button.

Security requirements:
- Only allow safe HTTPS application URLs.
- Clearly distinguish verified official links from unverified links.
- Do not claim that an HTTPS URL is automatically trustworthy.
- Never redirect to arbitrary user-supplied unsafe URLs.

---

## Stage 6 — Bookmark Integration

Connect the existing persistent bookmark action to the internship cards.

Requirements:

- Authenticated students can bookmark opportunities.
- Students can remove bookmarks.
- Bookmark state reflects database state.
- Bookmarks persist across sessions.
- Unauthenticated users receive a login prompt.
- Students cannot modify another student's bookmarks.

---

## Stage 7 — Testing

Add tests for:

1. Database internship retrieval.
2. Empty internship catalog.
3. Search by keyword.
4. Combined filters.
5. Education eligibility.
6. Deadline handling.
7. Recommendation integration.
8. Unknown eligibility.
9. Internship detail retrieval.
10. Invalid internship ID.
11. Safe and unsafe application URLs.
12. Bookmark creation.
13. Bookmark removal.
14. Cross-student bookmark isolation.
15. Institution directory API search.
16. Institution type and state filtering.
17. Custom institution selection.

Run the complete test suite.

Also run:

- `pnpm tsc --noEmit`
- ESLint
- `pnpm next build`
- Database schema parity validation

If browser automation is available, test the complete discovery journey.

Do not claim browser verification unless it was performed.

---

## Stage 8 — Documentation and Git

Create:

`docs/PHASE_5_5C_DISCOVERY_INTEGRATION_REPORT.md`

Include:
- Architecture changes.
- Database queries implemented.
- Search and filter behavior.
- Recommendation integration.
- Internship details.
- Bookmark behavior.
- Security considerations.
- Tests and results.
- Remaining limitations.

Review the full Git diff.

Commit:

`feat(internships): implement database-driven internship discovery`

Push to:

`origin/main`

---

## Completion Criteria

The phase is complete only when:

1. Homepage displays real database opportunities.
2. Search and filters work.
3. Internship detail pages work.
4. Recommendations use persisted student information.
5. Bookmarking persists in the database.
6. External application links follow the safety policy.
7. Existing authentication and authorization remain intact.
8. New tests pass.
9. Production build succeeds.

Do not replace one mock dataset with another mock dataset.

Do not mark unverified opportunities as verified.

Do not stop after writing documentation.

**Execute the implementation and provide an honest completion report.**