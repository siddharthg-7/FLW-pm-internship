# PHASE 3: Dependency Audit & Optimization

Read:

* master-instrcution.md
* docs/AUDIT_REPORT.md
* docs/PHASE_2_REPORT.md

The application now passes TypeScript, ESLint and production build verification.

Your task is to optimize the dependency ecosystem.

## TASK 1: Dependency Inventory

Inspect package.json and pnpm-lock.yaml.

For every dependency, identify:

* Package name.
* Current installed version.
* Purpose.
* Whether it is directly imported.
* Whether it is required by configuration.
* Whether it is a transitive dependency.
* Whether it is genuinely necessary.

Categorize dependencies into:

1. Essential dependencies.
2. Development dependencies.
3. Potentially unused dependencies.
4. Duplicate or overlapping dependencies.
5. Outdated dependencies.
6. Dependencies requiring further investigation.

## TASK 2: Verify Previously Identified Dependencies

Investigate:

* @remix-run/react
* @sveltejs/kit
* svelte
* vue
* vue-router
* tailwindcss-animate
* autoprefixer

Do not assume these packages are unused.

Search the complete repository, including configuration files and scripts.

## TASK 3: Lockfile Investigation

The previous commit introduced approximately 3,030 additional lines in pnpm-lock.yaml.

Investigate:

* Why the lockfile changed.
* Whether package versions changed unexpectedly.
* Whether unnecessary packages were introduced.
* Whether the lockfile is consistent with package.json.
* Whether frozen installation remains reproducible.

Document your findings.

## TASK 4: Dependency Cleanup

Remove only dependencies that are conclusively unnecessary.

Rules:

* Do not upgrade everything to the latest version.
* Do not change the Next.js major version.
* Do not migrate Tailwind versions.
* Do not introduce new UI frameworks.
* Do not remove dependencies based only on package names.
* Preserve existing functionality.

If Tailwind v4 and legacy plugins coexist, investigate compatibility before modifying anything.

## TASK 5: CSS Duplication

Investigate:

styles/globals.css

and

app/globals.css

Determine whether they are genuinely duplicates.

Check all imports and identify the canonical stylesheet.

Remove the duplicate only if safe.

## TASK 6: Validation

Run:

pnpm install --frozen-lockfile
pnpm exec tsc --noEmit
pnpm lint
pnpm build

Also inspect the application for dependency-related runtime failures.

## TASK 7: Documentation

Create:

docs/PHASE_3_REPORT.md

Include:

1. Dependency inventory.
2. Dependencies removed.
3. Dependencies retained.
4. Lockfile investigation.
5. CSS cleanup.
6. Files modified.
7. Validation results.
8. Remaining technical debt.

## GIT

Review the entire diff.

Commit using:

chore: optimize dependencies and clean project configuration

Only commit if all relevant validations pass.
