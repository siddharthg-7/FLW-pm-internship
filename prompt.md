# Phase 5.5A — Connect Login and Registration to the Real Backend

## Project
`C:\project-self-1\FLW-pm-internship`

## Objective
Connect the existing Login and Registration UI to the implemented backend Server Actions.

This is an implementation task, not a planning or documentation-only task.

**Preserve the existing UI design. Do not redesign the pages or introduce unnecessary dependencies.**

## Stage 1 — Inspect Before Editing

Inspect:
- `app/login/page.tsx`
- `app/register/page.tsx`
- Authentication Server Actions under `features/authentication/actions/`
- Authentication validation schemas
- Existing response and error types
- Session and cookie implementation
- Existing tests and test utilities

Understand the actual Server Action contracts before connecting the forms.

Do not invent new backend functions if existing ones already satisfy the requirement.

## Stage 2 — Implement Login

Connect the existing login form to `loginAction`.

Requirements:
1. Submit email and password to the real Server Action.
2. Display meaningful validation errors.
3. Display a generic invalid-credentials message without revealing whether an account exists.
4. Prevent repeated submissions while processing.
5. Show a loading state.
6. Redirect successfully authenticated students to the appropriate student landing page.
7. Handle rate limiting using the actual backend response.
8. Never log passwords, session tokens, or sensitive form data.
9. Preserve the existing visual design and responsive layout.

## Stage 3 — Implement Registration

Connect the existing registration form to `registerAction`.

Requirements:
1. Preserve the existing student and academic information fields.
2. Add password and confirm-password inputs.
3. Enforce the existing minimum 15-character password policy.
4. Display password requirements clearly.
5. Validate password confirmation.
6. Validate all required fields on the server as well as the client.
7. Handle duplicate email addresses and other validation errors.
8. Prevent duplicate submissions.
9. Show loading and success states.
10. On successful registration, redirect to `/login?registered=true` unless the existing backend supports a secure automatic-login flow.

Public registration must never allow users to select the ADMIN role.

## Stage 4 — Security Review

Verify:
- Passwords are never logged or exposed in responses.
- Authentication errors do not disclose sensitive account information.
- Existing Argon2id password hashing remains unchanged.
- Existing rate limiting remains active.
- Session cookies retain their existing security configuration.
- Registration cannot create administrator accounts.
- No client-side code can bypass server-side validation.

Do not weaken existing security controls to make the UI integration easier.

## Stage 5 — Testing

Add or update tests for:

### Login
- Valid credentials.
- Invalid credentials.
- Empty fields.
- Rate-limited requests.
- Successful redirect.
- Session cookie issuance.

### Registration
- Valid registration.
- Duplicate email.
- Password shorter than 15 characters.
- Password confirmation mismatch.
- Missing required fields.
- Attempt to submit an ADMIN role.

Also verify:
- No password or sensitive-data console logs.
- No TypeScript errors.
- No ESLint errors.
- Existing automated tests still pass.
- Production build succeeds.

If browser automation is available, test both flows in the browser against the local database.

Do not claim browser verification if only unit tests were executed.

## Stage 6 — Documentation and Git

Update the relevant implementation documentation.

Then:
1. Review the complete Git diff.
2. Remove temporary debugging code.
3. Confirm no secrets or environment files are committed.
4. Commit the completed work.
5. Push to `origin/main`.

Suggested commit:

`feat(auth): connect login and registration UI to backend`

## Completion Report

Provide:

1. Files changed.
2. Features implemented.
3. Tests added.
4. Exact test results.
5. TypeScript, lint and build results.
6. Browser testing results, if performed.
7. Commit hash and push status.
8. Remaining limitations.

Clearly distinguish:
- Implemented and tested.
- Implemented but not integration-tested.
- Not implemented.

Do not mark Phase 5.5A complete if either form still uses mock behavior or console logging instead of the real backend.

**Execute the changes. Do not stop after producing a plan.**