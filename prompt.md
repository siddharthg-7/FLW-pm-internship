# PHASE 5.5E — FUNCTIONAL ADMIN PORTAL

Project:
`C:\project-self-1\FLW-pm-internship`

Previous commit:
`dd0615d`

## PRIMARY OBJECTIVE

Transform the existing static Admin Portal into a fully functional administrative interface connected to the real database.

Administrators must be able to manage internship opportunities throughout their lifecycle.

This is an implementation task.

Do not return only a plan.

Preserve the existing design system and UI wherever possible.

Do not rebuild working authentication, student discovery or recommendation functionality.

---

# STAGE 1 — COMPLETE ADMIN ARCHITECTURE AUDIT

Inspect:

- `app/admin/`
- `features/admin/`
- `features/internships/`
- `features/authentication/`
- `features/security/`
- Prisma SQLite and PostgreSQL schemas
- Existing admin Server Actions
- Existing audit logging implementation
- Existing internship verification fields
- Existing database seed records

Identify:
1. Existing administrator functionality.
2. Existing authorization checks.
3. Existing CRUD operations.
4. Existing verification mechanisms.
5. Existing audit log capabilities.
6. Missing functionality.

Reuse existing backend operations.

Do not duplicate authorization or create competing database models.

---

# STAGE 2 — ADMIN AUTHORIZATION

Every administrative page and mutation must independently verify:

- Valid authenticated session.
- Active account.
- ADMIN role.

Requirements:

1. Unauthenticated users must not access administrative data.
2. Students must not access administrative data.
3. Students must not invoke admin Server Actions.
4. Middleware must not be the only security boundary.
5. Every Server Action must call the existing `requireAdmin()` authorization guard.
6. Authorization failures must not expose sensitive database information.
7. Audit all administrative mutations.

Test authorization at the database and Server Action boundaries.

Do not rely on an HTTP 200 response as proof of authorization.

Public registration must remain restricted to STUDENT.

Do not introduce public admin registration.

---

# STAGE 3 — ADMIN DASHBOARD

Connect the existing dashboard to real database information.

Display useful metrics such as:

- Total opportunities.
- Published opportunities.
- Pending verification.
- Verified opportunities.
- Archived opportunities.
- Expired opportunities.

Only display metrics supported by actual database queries.

Do not use fabricated student counts, placement statistics or organization partnerships.

Add:
- Loading states.
- Empty states.
- Error states.
- Useful dashboard navigation.

---

# STAGE 4 — INTERNSHIP MANAGEMENT

Implement complete opportunity management.

## A. Create Internship

Create a functional internship form supporting existing domain fields:

- Title.
- Organization.
- Description.
- Responsibilities.
- Required skills.
- Location.
- State.
- Work mode.
- Engagement type.
- Work schedule.
- Organization type.
- Duration.
- Compensation.
- Education eligibility.
- Academic year eligibility.
- Application deadline.
- Application URL.
- Source organization.
- Source URL.
- Source type.

Use existing domain models.

Validate all submitted values on the server.

Do not accept arbitrary database fields from the browser.

New opportunities must not automatically become verified.

## B. Edit Internship

Allow administrators to:
- Update descriptions.
- Correct eligibility information.
- Update compensation.
- Update deadlines.
- Correct application URLs.
- Update source information.

Record important changes in the audit log.

## C. View Internship

Create a detailed administrative view.

Display:
- All opportunity information.
- Source provenance.
- Verification status.
- Publication status.
- Creation and modification dates.
- Audit history.

## D. Archive Internship

Allow administrators to archive invalid, expired or withdrawn opportunities.

Requirements:
- Confirm before archiving.
- Preserve historical records.
- Preserve bookmark relationships where appropriate.
- Record the administrator and reason.
- Prevent archived opportunities from appearing as active recommendations.

Avoid destructive deletion unless there is a clearly justified data-retention requirement.

---

# STAGE 5 — VERIFICATION WORKFLOW

Implement a separate verification workflow.

Possible statuses should reflect the existing domain model.

At minimum, support:

1. UNVERIFIED
2. PENDING_REVIEW
3. VERIFIED
4. REJECTED

If the existing schema uses different enum names, preserve and extend the existing model rather than introducing incompatible duplicate statuses.

Verification requirements:

- Administrator reviews the source.
- Administrator checks the application URL.
- Administrator records verification evidence.
- Administrator records verification timestamp.
- Administrator identity is preserved.
- Administrator can reject a listing with a reason.
- Rejected listings cannot be presented as verified.
- Verification can be revoked if the source becomes invalid.

HTTPS alone must never count as verification.

Distinguish:
- Source exists.
- Organization identity checked.
- Application URL checked.
- Opportunity details checked.

Do not claim independent verification when only a URL has been inspected.

---

# STAGE 6 — LISTING MANAGEMENT INTERFACE

Implement functional admin pages or tabs for:

- Overview.
- All opportunities.
- Pending verification.
- Verified opportunities.
- Archived opportunities.
- Audit logs.

Add:
- Search.
- Filters.
- Sorting.
- Pagination.
- Status badges.
- Confirmation dialogs.
- Success and error notifications.

Every visible button must perform its intended action.

Remove dead controls and mock data.

---

# STAGE 7 — AUDIT LOG

Use the existing persistent audit log system.

Record:

- Administrator ID.
- Action type.
- Target opportunity ID.
- Timestamp.
- Relevant before/after changes.
- Verification or rejection reason.
- Archive reason.

Requirements:

- Audit entries must survive administrator account deletion.
- Ordinary administrators must not be able to modify historical audit records.
- Avoid logging passwords, tokens or unnecessary personal data.
- Failed authorization attempts must not produce successful mutation records.

---

# STAGE 8 — DATA QUALITY AND SECURITY

Verify:

1. Unsafe application URLs are rejected.
2. Required fields cannot be bypassed.
3. Duplicate or malformed records are handled.
4. Invalid enum values are rejected.
5. Dates are validated correctly.
6. Expired opportunities are handled consistently.
7. Students cannot modify listings.
8. Students cannot alter verification status.
9. Administrators cannot bypass server-side validation.
10. Existing student bookmarks remain consistent after listing updates.

Do not introduce mock opportunities to make the dashboard look populated.

---

# STAGE 9 — TESTING

Add automated tests for:

### Authorization
- Guest accessing admin page.
- Student accessing admin page.
- Student invoking admin actions.
- Administrator accessing admin page.
- Deactivated administrator.
- Invalid session.

### Opportunity management
- Create opportunity.
- Invalid opportunity submission.
- Edit opportunity.
- Archive opportunity.
- Invalid application URL.
- Invalid deadline.
- Missing required fields.

### Verification
- Verify opportunity.
- Reject opportunity.
- Revoke verification.
- Missing verification evidence.
- Non-admin verification attempt.

### Audit
- Successful mutation creates audit entry.
- Audit entry records administrator identity.
- Audit history survives administrator deletion.
- Students cannot access audit logs.

### Student-facing consistency
- Newly published opportunity appears in discovery.
- Unpublished opportunity is not publicly discoverable.
- Archived opportunity is excluded from active recommendations.
- Verified status is displayed correctly.

Run the complete existing test suite.

Also execute:

- `pnpm test`
- `pnpm tsc --noEmit`
- ESLint
- `pnpm next build`
- `pnpm db:verify:parity`

---

# STAGE 10 — BROWSER TESTING

If browser automation is available, test the complete workflow:

1. Log in as administrator.
2. Open Admin Dashboard.
3. Create an internship.
4. Confirm it is not automatically verified.
5. Open pending verification.
6. Review its source information.
7. Verify it with evidence.
8. Publish it.
9. Log out.
10. Log in as a student.
11. Find the published internship.
12. Open its detail page.
13. Bookmark it.
14. Log back in as administrator.
15. Edit the internship.
16. Archive it.
17. Confirm it no longer appears in active discovery.
18. Inspect its audit history.

Also test unauthorized access using a student account.

Do not claim browser testing if it was not performed.

---

# STAGE 11 — DOCUMENTATION AND GIT

Create:

`docs/PHASE_5_5E_ADMIN_PORTAL_REPORT.md`

Document:
- Admin architecture.
- Authorization boundaries.
- Opportunity management.
- Verification workflow.
- Audit logging.
- Database changes.
- Tests and exact results.
- Browser testing.
- Remaining limitations.

Review the entire Git diff.

Commit:

`feat(admin): implement internship management and verification portal`

Push to:

`origin/main`.

---

# COMPLETION CRITERIA

Phase 5.5E is complete only when:

1. Admin authorization is enforced server-side.
2. Administrators can create and edit opportunities.
3. Administrators can verify and reject opportunities.
4. Administrators can publish and archive opportunities.
5. Audit history is persistent.
6. Student discovery reflects publication and verification status correctly.
7. No administrative controls remain mock or disconnected.
8. Tests pass.
9. Production build succeeds.

Distinguish implemented, tested and unverified functionality.

Do not claim production readiness merely because the build succeeds.

**Execute the implementation.**