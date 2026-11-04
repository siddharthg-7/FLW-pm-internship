# Phase 5.2 — Recommendation Engine Engineering Report

**Date:** 2026-11-03  
**Status:** Complete  
**Milestone:** Phase 5.2 — Deterministic Recommendation Engine & Eligibility Verification  

---

## 1. Executive Summary

Phase 5.2 transforms the recommendation system from a client-side prototype containing non-deterministic jitter and unverified assumptions into an explainable, deterministic, independently testable business-logic engine. 

The new engine enforces a strict architectural boundary between **Eligibility Evaluation (Mandatory Gatekeeper)** and **Relevance Scoring (Multi-Dimensional Ranking)**, eliminates all sources of non-determinism (`Math.random()`), introduces dynamic weight normalization for missing data, accurately handles skill coverage without naive substring matching, and introduces 24 comprehensive unit tests covering all required edge cases.

---

## 2. Problems Identified in Previous Implementation

Prior to this phase, an audit of `lib/recommendation-engine.ts` and associated consumers revealed six major algorithmic flaws:

1. **Non-Deterministic Score Jitter (`Math.random()`)**:
   - A hardcoded diversity bonus injected `Math.random() * 5` into the score calculation, causing identical student profiles to receive fluctuating match percentages and unstable rankings across page reloads.
2. **Conflation of Mandatory Eligibility and Relevance**:
   - The engine lacked any concept of eligibility states. An applicant possessing an irrelevant degree could receive an inflated score through skill or location matches and get recommended above an arbitrary threshold (`score > 15`), despite being disqualified by the employer's mandatory requirements.
3. **Flawed Skill Matching & Double-Counting**:
   - Student skills were captured as a single string option, while internship requirements were arrays.
   - The engine rewarded exact matches and then re-awarded points via loose substring matching (`toLowerCase().includes()`), double-counting skills and risking false positives (e.g., matching "Java" to "JavaScript", "C" to "C++", or "SQL" to "NoSQL").
4. **Arbitrary Points for Missing Information**:
   - Missing or unspecified fields (such as degree or sector) received arbitrary hardcoded points (e.g., 25 points for general education fit) instead of treating the component as unavailable.
5. **Brittle Location & Remote Flexibility**:
   - Remote opportunities were treated as a second-class fallback (`else if remote: +8`) only when the physical location mismatched, penalizing remote roles that should have been location-independent.
6. **Artificial Latency**:
   - An artificial 1500ms delay (`setTimeout`) was hardcoded into the business logic class (`simulateAPICall`), unnecessarily delaying client feedback.

---

## 3. New Architecture & Core Design Decisions

The recommendation subsystem was refactored under `features/recommendations/` into three focused service modules:

```
features/recommendations/
├── types/
│   ├── recommendation.ts         # Canonical contracts (Profile, Eligibility, Scores, Explanations)
│   └── index.ts
├── services/
│   ├── eligibility-engine.ts     # Mandatory eligibility gatekeeper & IST deadline clock
│   ├── scoring-engine.ts         # Required-skill coverage, dynamic normalization, explanations
│   └── recommendation-service.ts   # Facade: coordinates, partitions, and deterministically ranks
└── __tests__/
    └── recommendation-engine.test.ts # Vitest suite (24 tests passing)
```

### Key Architectural Decisions

1. **Separation of Eligibility and Relevance**:
   - **Eligibility Engine**: Acts as a strict gatekeeper evaluating mandatory prerequisites only. Returns `ELIGIBLE`, `INELIGIBLE`, or `UNKNOWN`.
   - **Scoring Engine**: Evaluates relevance (0–100%) independently of eligibility. An ineligible opportunity is never made eligible by a high relevance score.
2. **Mandatory Qualifications vs. Preferred Qualifications**:
   - Mandatory degree requirements (`mandatoryEducation` or `requiredEducation`) determine eligibility.
   - Preferred qualifications (`preferredEducation`) are strictly evaluated within the scoring engine for education relevance and **never cause ineligibility**.
3. **Partitioned Recommendation Output**:
   - `RecommendationResult` partitions opportunities into:
     - `eligible`: Confirmed eligible listings shown in the primary view.
     - `requiresVerification`: Opportunities with `UNKNOWN` eligibility (e.g., student degree not provided), presented with an explicit verification warning.
     - `ineligible`: Disqualified or expired listings, excluded from recommendations with transparent rejection reasons preserved.

---

## 4. Scoring Methodology & Mathematical Formulation

### 4.1 Required-Skill Coverage

Replacing loose substring searches, skill relevance is computed via normalized exact matching:

$$\text{SkillScore} = \frac{|\text{Matching Required Skills}|}{|\text{Total Required Skills}|} \times w_{\text{skills}}$$

- **Anti-Substring Protection**: Strict canonical token equality ensures `"Java"` $\ne$ `"JavaScript"`, `"C"` $\ne$ `"C++"`, `"SQL"` $\ne$ `"NoSQL"`, and `"React"` $\ne$ `"ReactiveX"`.
- **Curated Alias Dictionary**: Resolves standard industry synonyms (`js` $\rightarrow$ `javascript`, `reactjs` $\rightarrow$ `react`, `nodejs` $\rightarrow$ `node.js`, `py` $\rightarrow$ `python`, `golang` $\rightarrow$ `go`, `postgres` $\rightarrow$ `postgresql`, `ml` $\rightarrow$ `machine learning`).
- **Explicitly Empty vs. Missing**:
  - `requiredSkills: []` $\rightarrow$ Explicitly open to all candidates ($100\%$ skill coverage).
  - `requiredSkills: undefined` $\rightarrow$ Component marked `UNAVAILABLE` and excluded from scoring calculation.
  - `skills: []` $\rightarrow$ Student explicitly lists no skills ($0\%$ coverage if requirements exist).
  - `skills: undefined` $\rightarrow$ Profile incomplete; component marked `UNAVAILABLE`.

### 4.2 Dynamic Weight Normalization for Missing Data

To prevent awarding arbitrary neutral points or falsely penalizing missing data:
Let $C = \{\text{skills}, \text{education}, \text{location}, \text{interest}\}$ with provisional nominal weights:
- $w_{\text{skills}} = 40$
- $w_{\text{education}} = 30$
- $w_{\text{location}} = 15$
- $w_{\text{interest}} = 15$
- $\sum_{c \in C} w_c = 100$

Let $C_{\text{avail}} \subseteq C$ be the subset of components where **both** the student and the internship supply valid evaluation data. The available weight sum is:

$$W_{\text{avail}} = \sum_{c \in C_{\text{avail}}} w_c$$

For each available component $c \in C_{\text{avail}}$ with raw match ratio $r_c \in [0, 1]$:
$$\text{EffectiveWeight}_c = \frac{w_c}{W_{\text{avail}}} \times 100$$
$$\text{PointsEarned}_c = r_c \times \text{EffectiveWeight}_c$$
$$\text{TotalScore} = \sum_{c \in C_{\text{avail}}} \text{PointsEarned}_c$$

If $W_{\text{avail}} = 0$, $\text{TotalScore} = 0$, and the explanation explicitly indicates insufficient data.

---

## 5. Eligibility Methodology & Deadline Clock

### 5.1 Controlled Clock & IST Timezone
- The eligibility function accepts an injected reference timestamp:
  `evaluateEligibility(profile, internship, referenceDateInput?: Date | string)`
- Date-only deadlines (`YYYY-MM-DD`) are interpreted in Indian Standard Time (IST, UTC+05:30) at the end of the specified day (`23:59:59.999+05:30`).
- If `referenceDate > deadlineEndOfDay`, the listing is marked `INELIGIBLE`.
- Invalid deadline strings are flagged as unavailable in the explanation and are **never automatically expired**.

### 5.2 Degree Equivalence
Degrees are normalized and mapped via canonical equivalence groups (e.g., `btech_cs` equates `"B.Tech Computer Science"`, `"B.Tech CS"`, `"B.E. Computer Science"`, and `"Bachelor of Technology in Computer Science"`). Non-equivalent degrees (e.g., BCA vs. B.Tech) are distinct unless the opportunity accepts `"Any Graduate"`.

### 5.3 Deterministic Ranking Precedence
Within each partition (`eligible`, `requiresVerification`):
1. **Match Score**: Descending (highest relevance first).
2. **Application Deadline**: Valid upcoming deadlines sorted earliest first; missing/invalid deadlines placed after valid deadlines.
3. **Stable Identifier**: `a.id.localeCompare(b.id)` as the absolute tie-breaker.

---

## 6. Test Suite & Verification Results

Unit tests were implemented using **Vitest** in `features/recommendations/__tests__/recommendation-engine.test.ts`.

### Test Summary (24 Tests Executed & Passed)

| Test ID | Test Scenario | Status |
| :--- | :--- | :--- |
| **T01** | Exact skill matching (100% coverage, 40/40 pts) | **PASSED** |
| **T02** | Case-insensitive and alias matching (`python`, `js`, `reactjs`) | **PASSED** |
| **T03** | Anti-substring verification (`Java` $\ne$ `JavaScript`, `SQL` $\ne$ `NoSQL`, `C` $\ne$ `C++`) | **PASSED** |
| **T04** | Explicitly empty `requiredSkills: []` awards full coverage | **PASSED** |
| **T05** | Missing student education normalizes remaining weights to 100 | **PASSED** |
| **T06** | Missing internship fields excluded from scoring | **PASSED** |
| **T07** | Degree normalization and equivalence checking | **PASSED** |
| **T08** | Missing student education returns `UNKNOWN` status | **PASSED** |
| **T09** | Expired deadline returns `INELIGIBLE` | **PASSED** |
| **T10** | Date-only deadline active on same day in IST returns `ELIGIBLE` | **PASSED** |
| **T11** | 100 consecutive executions produce bitwise-identical scores (reproducibility) | **PASSED** |
| **T12** | Identical scores and deadlines tie-break deterministically by ID ascending | **PASSED** |
| **T13** | Result partitioning (`eligible`, `requiresVerification`, `ineligible`) | **PASSED** |
| **T14** | Missing `requiredSkills: undefined` marks component as `UNAVAILABLE` | **PASSED** |
| **T15** | Explicitly empty `requiredSkills: []` gives full skill coverage | **PASSED** |
| **T16** | Missing student skills (`skills: undefined`) marks component as `UNAVAILABLE` | **PASSED** |
| **T17** | Explicitly empty student skills (`skills: []`) scores 0 coverage | **PASSED** |
| **T18** | Preferred degree mismatch never causes ineligibility | **PASSED** |
| **T19** | Internship without deadline does not outrank valid upcoming deadlines | **PASSED** |
| **T20** | Invalid deadline is flagged as unavailable and not automatically expired | **PASSED** |
| **T21** | Remote internship matches 100% even if student location is missing | **PASSED** |
| **T22** | Missing all scoring components yields score 0 and insufficient-data explanation | **PASSED** |
| **T23** | Custom scoring weights normalize correctly; negative/zero/non-finite weights throw errors | **PASSED** |
| **T24** | Backward compatibility: legacy single-string `RecommendationProfile` supported | **PASSED** |
| **T25** | Deduplication: input opportunities with duplicate IDs are deterministically deduplicated | **PASSED** |
| **T26** | Skill aliases consistency: alias dictionary contains no recursive or circular conflicts | **PASSED** |

### Verification Suite Outputs

- **Vitest Unit Test Suite**: `26 passed (1 test file, 26 tests) - 433ms`
- **TypeScript Typecheck (`pnpm exec tsc --noEmit`)**: `0 errors (Exit code 0)`
- **ESLint (`pnpm lint`)**: `✔ No ESLint warnings or errors (Exit code 0)`
- **Next.js Production Build (`pnpm build`)**: `12/12 static routes generated successfully (Exit code 0)`

---

## 7. Remaining Assumptions & Next Steps

1. **Provisional Weights**:
   - The $40 / 30 / 15 / 15$ distribution reflects provisional product assumptions. When student engagement data is collected in future milestones, these weights can be tuned based on user feedback.
2. **Upcoming Milestone (Phase 5.3)**:
   - Wire the UI to optionally surface the partitioned `requiresVerification` section with explicit student prompts (e.g. *"Complete your education details to confirm eligibility for 3 additional opportunities"*).
