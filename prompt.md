# PHASE 5.2: Recommendation Engine Engineering

## Context

Phase 5.1 is complete.

Commit: a46f934

The application currently has a client-side recommendation engine with hardcoded data and several algorithmic inconsistencies.

Read:

* master-instrcution.md
* docs/ARCHITECTURE.md
* docs/DOMAIN_MODEL.md
* docs/PHASE_5_1_REPORT.md

## OBJECTIVE

Transform the existing recommendation logic into a deterministic, independently testable business-logic module.

This milestone is about algorithm correctness, not database integration.

## TASK 1: Audit Existing Recommendation Logic

Inspect:

* lib/recommendation-engine.ts
* features/recommendations/types/
* features/internships/types/
* features/student/types/
* hooks/use-recommendations.tsx

Identify:

* Random scoring.
* Hardcoded weights.
* Inconsistent skill representations.
* Education matching problems.
* Location matching problems.
* Eligibility logic.
* Filter state inconsistencies.
* Unnecessary simulated network delays.

Document findings before modifying code.

## TASK 2: Define Canonical Contracts

Establish consistent types for:

StudentRecommendationProfile
InternshipEligibilityCriteria
EligibilityResult
RecommendationScore
ScoredInternship
RecommendationExplanation

Avoid duplicating existing types.

A student profile must support multiple skills and interests where appropriate.

Do not assume a single string represents all student skills.

## TASK 3: Eligibility Engine

Create a separately testable eligibility service.

It must distinguish:

ELIGIBLE
INELIGIBLE
UNKNOWN

Evaluate only explicitly defined mandatory criteria.

Handle:

* Missing academic information.
* Missing eligibility criteria.
* Expired deadlines.
* Education requirements.
* Minimum academic thresholds.

Do not invent PM Internship Scheme eligibility rules.

Keep scheme-specific rules separate from general internship eligibility rules.

## TASK 4: Deterministic Scoring Engine

Remove all Math.random() scoring adjustments.

Design independently testable scoring functions.

Separate:

* Skill matching.
* Education relevance.
* Location matching.
* Interest matching.

Do not finalize disputed weights without documenting the assumptions.

The scoring engine must:

* Produce reproducible results.
* Handle empty arrays.
* Handle missing information.
* Avoid division by zero.
* Normalize scores consistently.
* Explain how each score was calculated.

Do not penalize missing information as though it were a confirmed mismatch.

## TASK 5: Recommendation Ranking

Implement deterministic ranking.

Use:

1. Eligibility status.
2. Match score.
3. Application deadline.
4. Stable internship identifier as final tie-breaker.

Do not recommend expired internships.

Keep eligibility and relevance separate.

## TASK 6: Recommendation Explanations

Every recommendation should explain:

* Matching skills.
* Education relevance.
* Location compatibility.
* Interest alignment.
* Any unavailable matching information.

Do not describe a recommendation as AI-powered if it is currently a deterministic weighted scoring algorithm.

Call it a recommendation engine.

## TASK 7: Unit Testing

Introduce an appropriate testing framework only if one is not already present.

Test:

1. Exact skill matching.
2. Case-insensitive skill matching.
3. Empty skill lists.
4. Missing student information.
5. Education compatibility.
6. Location compatibility.
7. Expired internships.
8. Eligibility unknown.
9. Identical input produces identical output.
10. Stable tie-breaking.

Include edge cases.

## TASK 8: Integration

Preserve the existing UI and public routes.

Update existing recommendation consumers only where necessary.

Do not redesign the interface.

Do not introduce database functionality.

## TASK 9: Documentation

Create:

docs/PHASE_5_2_REPORT.md

Include:

* Previous algorithm problems.
* New architecture.
* Scoring methodology.
* Eligibility methodology.
* Test coverage.
* Remaining assumptions.
* Performance considerations.

## RESTRICTIONS

* No database.
* No authentication.
* No Prisma integration.
* No random scoring.
* No invented eligibility rules.
* No sensitive personal attributes used as scoring factors.
* No unnecessary dependencies.
* No large UI redesign.

## VALIDATION

Run:

pnpm exec tsc --noEmit

pnpm lint

pnpm build

Run the new unit tests.

Report actual results.

## GIT

Commit:

refactor: implement deterministic recommendation engine

Only commit after reviewing the diff and passing relevant checks.
