# PHASE 2: Build Stabilization and Error Resolution

You are continuing development of the FLW PM Internship platform.

Phase 1 repository audit is complete.

Read:

* master-instrcution.md
* docs/AUDIT_REPORT.md

Your responsibility is to stabilize the existing application without changing its overall architecture or redesigning its UI.

## OBJECTIVE

Establish a reliable baseline where:

* TypeScript compilation succeeds.
* ESLint checks succeed.
* Next.js production build succeeds.
* Existing functionality works.
* Runtime errors are eliminated.

## TASK 1: Fix TypeScript Errors

Investigate all errors identified in the audit.

Priority files:

1. components/internship-filter.tsx
2. components/results-section.tsx
3. components/ui/button.tsx
4. components/theme-provider.tsx
5. hooks/use-language.tsx

Fix the underlying causes.

Do not use:

* @ts-ignore
* @ts-nocheck
* Excessive any types
* Artificial type assertions
* Disabled compiler checks

Ensure the translation hook has a consistent and correctly typed API.

Ensure the Internship interface and all components accessing it use consistent property names.

## TASK 2: Runtime Error Resolution

Investigate all potential runtime errors.

Check:

* Undefined properties.
* Missing object values.
* Incorrect function calls.
* Incorrect React component props.
* Invalid state handling.
* Empty datasets.
* Missing translations.
* Incorrect conditional rendering.

Fix verified issues.

## TASK 3: Build Configuration

Inspect next.config.mjs.

Remove:

typescript.ignoreBuildErrors: true

eslint.ignoreDuringBuilds: true

Do not introduce alternative mechanisms to suppress errors.

Review tsconfig.json and ESLint configuration.

Preserve appropriate strict TypeScript settings.

## TASK 4: Functional Verification

Verify the following existing functionality:

1. Landing page.
2. Student information form.
3. Internship recommendation generation.
4. Internship filtering.
5. Language switching.
6. Theme switching.
7. Internship detail views.
8. Admin page.
9. Registration page.
10. Not-found page.

Do not claim a feature works simply because the page renders.

Test the actual interactions where possible.

## TASK 5: Validation

Execute:

pnpm install --frozen-lockfile

pnpm exec tsc --noEmit

pnpm lint

pnpm build

Use the actual scripts available in package.json.

If a command fails:

* Identify the exact error.
* Explain its root cause.
* Fix the issue.
* Rerun the relevant validation.

Do not claim success without execution.

## RESTRICTIONS

* Do not introduce a database.
* Do not introduce authentication.
* Do not create API routes.
* Do not restructure the entire repository.
* Do not redesign the UI.
* Do not remove dependencies in bulk.
* Do not remove existing functionality.

## DELIVERABLES

Create:

docs/PHASE_2_REPORT.md

Include:

1. Problems identified.
2. Problems resolved.
3. Files modified.
4. Technical decisions.
5. Commands executed.
6. Actual test results.
7. Remaining issues.
8. Recommended next phase.

## GIT

Review all changes.

Create a meaningful commit:

fix: stabilize application and resolve TypeScript errors

Only commit after reviewing the diff and verifying the final working tree.

If validation cannot be completed, clearly report the reason instead of claiming success.
