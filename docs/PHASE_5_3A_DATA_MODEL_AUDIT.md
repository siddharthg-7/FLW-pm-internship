# Phase 5.3A: Data Model Audit & Canonical Contracts Specification

**Milestone:** Phase 5.3A — Internship and Student Data Model Alignment  
**Status:** Architectural Review & Audit Proposal (No Application Code Modified)  
**Date:** 2026-11-05  

---

## 1. Existing Data Model Audit

A comprehensive review of entity types and data structures across the application revealed four disparate, partially overlapping representations:

### 1.1 Current Internship Representations
- **`features/internships/types/internship.ts`**:
  ```typescript
  export type WorkMode = "remote" | "onsite" | "hybrid"
  export interface Internship {
    id: string
    title: string
    organization: string
    location?: string
    type: WorkMode                     // Conflates work mode with employment type
    workMode?: WorkMode
    requiredEducation?: string[]
    mandatoryEducation?: string[]
    preferredEducation?: string[]
    requiredSkills?: string[]
    sector?: string
    description?: string
    duration?: string
    stipend?: string
    applicationDeadline?: string
  }
  ```
- **`lib/internship-data.ts` (Actual Seed Records)**:
  - 6 hardcoded opportunities.
  - Fields present on all 6 items: `id`, `title`, `organization`, `location`, `type` (`"onsite"` | `"remote"` | `"hybrid"`), `requiredEducation`, `requiredSkills`, `sector`, `description`, `duration`, `stipend`.
  - Fields **absent** from all 6 items: `applicationDeadline`, `mandatoryEducation`, `preferredEducation`, `workMode`, `employmentType`, `organizationType`, `eligibleAcademicYears`, `applyUrl`.

### 1.2 Current Student Representations
The student domain is currently fragmented into three disconnected schemas:
1. **Registration Profile (`StudentRegistrationData` in `features/student/types/student.ts`)**:
   - 16 fields: `fullName`, `dateOfBirth`, `gender`, `contactNumber`, `emailId`, `address`, `city`, `state`, `pinCode`, `collegeName`, `degree`, `specialization`, `currentYear`, `enrollmentNumber`, `academicPerformance`.
   - *Problem*: Has degree and college, but **zero skills, zero sector interests, and zero location/work-mode preferences**.
2. **Recommendation Form Profile (`RecommendationProfile` in `features/recommendations/types/recommendation.ts`)**:
   - 4 single-select strings: `education`, `skills`, `interest`, `location`.
   - *Problem*: Forces student to pick exactly 1 skill and 1 interest; requires all 4 fields to submit; completely disconnected from the student's registration record.
3. **Admin Student Record (`StudentRecord` in `features/student/types/student.ts`)**:
   - 14 fields: `id`, `name`, `email`, `phone`, `college`, `degree`, `specialization`, `year`, `cgpa`, `city`, `state`, `status`, `appliedInternships`, `registrationDate`.
   - *Problem*: Uses divergent field names (`name` vs `fullName`, `year` vs `currentYear`, `cgpa` vs `academicPerformance`).

---

## 2. Identified Inconsistencies & Gaps

### 2.1 Conflated Work Dimensions
- `Internship.type` is currently typed as `"remote" | "onsite" | "hybrid"`. This represents **work mode**, not employment type.
- In `components/internship-filter.tsx`, the filter for "Internship Mode" uses options `"partTime"` and `"fullTime"` (representing **commitment/hours**).
- Consequently, selecting "Part-time" in the filter UI searches for substring matches against `"remote"`, `"onsite"`, or `"hybrid"`, which always fails.

### 2.2 Unbacked "Phantom" Filters
- `InternshipFilterState` defines `orgType: string[]` (`"startup" | "mnc" | "ngo"`) and `eligibility: string[]` (`"firstYear" | "secondYear" | "finalYear" | "freshGraduates"`).
- In `components/results-section.tsx` (lines 35–65), the filter loop **completely ignores `filters.orgType` and `filters.eligibility`** because the `Internship` entity has no corresponding fields.
- Students can check checkboxes in the UI that have zero effect on results.

### 2.3 Absence of Provenance & External Application Links
- Under Product Direction A (**Internship Discovery Platform**), students explore opportunities on our portal and apply via official external organization portals.
- Currently, `Internship` has no `applyUrl` or `officialApplicationUrl`. Clicking "Apply Now" triggers a mock JavaScript `alert("Applying for internship: " + id)`.
- There is no provenance tracking (source organization, source listing URL, last verified timestamp, or listing status).

### 2.4 Calendar Date Rollover Defect
- Standard JavaScript `new Date("2026-02-30T23:59:59.999+05:30")` does not return `NaN`; it silently normalizes February 30 to March 2.
- A syntactically valid ISO string can represent an impossible calendar date, masking invalid deadline entries.

---

## 3. Proposed Canonical Internship Contract

We propose consolidating `Internship` into a strictly typed, dimensionally separated entity under `features/internships/types/internship.ts`:

```typescript
export type WorkMode = "remote" | "onsite" | "hybrid"
export type EmploymentType = "internship" | "full_time" | "part_time"
export type OrganizationType = "government" | "corporate" | "startup" | "ngo" | "other"
export type AcademicYearRequirement = "1st Year" | "2nd Year" | "3rd Year" | "Final Year" | "Fresh Graduate" | "Any"
export type ListingStatus = "active" | "expired" | "archived" | "draft"
export type VerificationStatus = "official_government" | "partner_verified" | "community_curated" | "unverified"

export interface ListingProvenance {
  sourceOrganization: string            // Original publisher (e.g. "Ministry of Corporate Affairs")
  sourceUrl?: string                    // Link to official announcement / Gazette notification
  officialApplicationUrl: string       // Official portal apply link (e.g. "https://pminternship.mca.gov.in/...")
  lastVerifiedAt?: string               // ISO timestamp of last manual or automated check
  verificationStatus: VerificationStatus
}

export interface Internship {
  // Identity & Core Metadata
  id: string
  title: string
  organization: string
  organizationType: OrganizationType
  description: string
  sector: string

  // Location & Working Arrangements
  workMode: WorkMode
  location?: string                     // City / State (optional for remote roles)

  // Engagement Terms
  employmentType: EmploymentType       // Defaults to "internship"
  duration: string                      // e.g. "6 months"
  stipend?: string                      // e.g. "₹15,000/month" or "Unpaid"

  // Educational & Skill Criteria (Strictly Separated)
  mandatoryEducation?: string[]         // Hard gate for Eligibility Engine (e.g. ["B.Tech CS"])
  preferredEducation?: string[]         // Relevance scoring factor (never causes ineligibility)
  requiredSkills?: string[]             // [] = Open to all; undefined = Unspecified/Unavailable
  eligibleAcademicYears?: AcademicYearRequirement[]

  // Schedule & Lifecycle
  applicationDeadline?: string         // ISO date (YYYY-MM-DD or full ISO)
  postedAt?: string                    // ISO timestamp
  updatedAt?: string                   // ISO timestamp
  status: ListingStatus

  // Provenance & Source Truth
  provenance: ListingProvenance

  // Backwards-Compatibility Alias
  type: WorkMode                        // Mirrors workMode to prevent breaking legacy UI
  requiredEducation?: string[]          // Mirrors mandatoryEducation for legacy consumers
}
```

---

## 4. Proposed Canonical StudentProfile Contract

We propose unifying student data under `features/student/types/student.ts`, keeping sensitive personal demographics separate from the recommendation search profile:

```typescript
export interface AcademicProfile {
  collegeName?: string
  degree: string                        // e.g. "B.Tech", "B.Sc", "B.Com"
  specialization?: string              // e.g. "Computer Science", "Botany"
  currentYear?: AcademicYearRequirement // e.g. "3rd Year", "Final Year"
  academicScore?: number               // Optional CGPA or percentage (0–100 or 0–10)
}

export interface StudentPreferences {
  preferredLocations?: string[]         // e.g. ["Karnataka", "Delhi"]
  preferredWorkModes?: WorkMode[]       // e.g. ["remote", "hybrid"]
  preferredEmploymentTypes?: EmploymentType[]
  expectedMinStipend?: number          // Optional minimum monthly stipend filter
}

export interface StudentProfile {
  id?: string
  academic: AcademicProfile
  skills?: string[]                     // [] = explicitly no skills; undefined = incomplete profile
  interests?: string[]                  // Primary sector interests (e.g. ["Technology", "Healthcare"])
  preferences?: StudentPreferences
}
```

### Privacy & Non-Discrimination Guardrail
- Sensitive attributes (`gender`, `dateOfBirth`, `address`, `pinCode`) collected during registration for scheme documentation **must never be present in the recommendation profile or scoring algorithm**.

---

## 5. Recommendation Engine Integration & Scoring Coverage

### 5.1 Explicit Scoring Coverage Metric
To address the risk of students misinterpreting a score derived from incomplete data (e.g., getting 100/100 when only skills were provided), `RecommendationScoreBreakdown` is extended with:

```typescript
export interface ScoringCoverage {
  availableComponents: number           // e.g. 1
  totalComponents: number               // 4 (skills, education, location, interest)
  coverageRatio: number                 // 0.25 (25%)
  summary: string                       // "Score based on 1 of 4 profile criteria"
}

export interface RecommendationScoreBreakdown {
  totalScore: number
  coverage: ScoringCoverage             // Concrete, non-heuristic coverage metric
  skills: ComponentScore
  education: ComponentScore
  location: ComponentScore
  interest: ComponentScore
  availableWeightSum: number
}
```

### 5.2 UI Presentation Rule
In `components/internship-card.tsx`:
- Never render `score` in isolation (e.g. `95% Match`).
- Render alongside coverage context:
  `95% Match · Evaluated on 3 of 4 criteria`
- When `coverage.coverageRatio < 0.5`, badge is styled neutrally (amber/gray) rather than bright green, signaling to the student that completing their profile will refine their matches.

---

## 6. Validation Strategy (Leveraging Existing Zod)

### 6.1 Validation Infrastructure Inspection
Inspection of `package.json` confirms:
- **`zod: "3.25.67"` is already installed.**
- `@hookform/resolvers: "^3.10.0"` is already installed.
- **Zero new npm packages are required.**

### 6.2 Strict Ingestion Schemas
We will implement runtime validation schemas under `features/internships/validations/` and `features/student/validations/`:
1. **Calendar Date Validation with Leap-Year & Month Bounds**:
   ```typescript
   export function isValidCalendarDate(year: number, month: number, day: number): boolean {
     if (month < 1 || month > 12 || day < 1 || day > 31) return false
     const isLeapYear = (year % 4 === 0 && year % 100 !== 0) || (year % 400 === 0)
     const daysInMonth = [31, isLeapYear ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
     return day <= daysInMonth[month - 1]
   }
   ```
2. **Duplicate Internship ID Detection**:
   - In place of silent `continue` skipping, `validateInternshipCollection(internships)`:
     - Scans for colliding IDs.
     - If colliding records have identical content: deduplicates with an informational diagnostic.
     - If colliding records have mismatched content: throws `DuplicateInternshipIdError("Duplicate ID 'X' detected with conflicting data")`.

---

## 7. Filter Alignment Strategy (Pruning vs. Backing)

To eliminate phantom filters:

| UI Filter | Backing Data in Canonical Model | Phase 5.3 Action |
| :--- | :--- | :--- |
| **Stipend Range** | `internship.stipend` | Retain & standardize to numeric monthly values. |
| **Skill Requirement** | `internship.requiredSkills` | Retain (exact multi-skill match). |
| **Work Mode** | `internship.workMode` (`remote`, `onsite`, `hybrid`) | Rename filter key from `mode` to `workMode`. Align options to `["remote", "onsite", "hybrid"]`. Remove unbacked `"partTime"`/`"fullTime"` options from work mode. |
| **Organization Type** | `internship.organizationType` | Backed by new canonical field (`"government" \| "corporate" \| "startup" \| "ngo"`). Wire filter logic in `results-section.tsx`. |
| **Eligible Academic Year**| `internship.eligibleAcademicYears` | Backed by new canonical field (`"1st Year"`, etc.). Wire filter logic in `results-section.tsx`. |

---

## 8. Migration & Backwards-Compatibility Assessment

| Area | Potential Risk | Mitigation Strategy |
| :--- | :--- | :--- |
| **Legacy Form** (`components/internship-form.tsx`) | Expects 4 required fields. | Normalizer helper transforms legacy single-string `RecommendationProfile` into canonical `StudentProfile`. |
| **Mock Dataset** (`lib/internship-data.ts`) | Missing `provenance`, `workMode`, `organizationType`. | Update seed records with authentic government/NGO provenance URLs and explicit work modes. |
| **Filter Component** (`components/internship-filter.tsx`) | Expects legacy filter state keys. | Provide unified `InternshipFilterState` supporting both legacy `type` and canonical `workMode`. |
| **Card Presentation** (`components/internship-card.tsx`) | Clicking "Apply" shows alert. | Update button to render external link `<a href={internship.provenance.officialApplicationUrl} target="_blank">` with an external link icon. |

---

## 9. Proposed Implementation Sequence

### Stage 5.3A (Current Milestone — Specifications & Contracts)
- [x] Complete comprehensive data model audit.
- [x] Specify canonical `Internship` and `StudentProfile` contracts.
- [x] Specify `ScoringCoverage` contract and calendar validation logic.
- [ ] **Await User Review & Approval** before touching application code.

### Stage 5.3B (Next Milestone — Implementation & Wiring)
1. **Types & Schemas**: Update `features/internships/types/internship.ts` and `features/student/types/student.ts` with Zod validation.
2. **Seed Data Enrichment**: Enrich `lib/internship-data.ts` with official `provenance`, `workMode`, `mandatoryEducation`, and `applicationDeadline`.
3. **Engine Integration**: Wire `scoringCoverage` into `RecommendationScoreBreakdown` and update calendar date parser in `eligibility-engine.ts`.
4. **UI Integration**:
   - Update `components/internship-card.tsx` to display official apply link and scoring coverage.
   - Update `components/internship-filter.tsx` and `components/results-section.tsx` to back `workMode`, `orgType`, and `eligibility`.
5. **Testing & Verification**: Add test cases for impossible calendar dates (`2026-02-30`, etc.), duplicate ID error detection, and coverage calculation.
