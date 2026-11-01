# Product Domain Model & Business Logic Specification
**Project:** PM Internship Scheme Recommendation Platform (`FLW-pm-internship`)  
**Phase:** 4 – Architecture Engineering & System Design  
**Author:** Senior Software Engineer (AI Pair Programmer)  
**Date:** November 2, 2026  
**Status:** Domain Model Blueprint (Planning Phase)  

---

## 1. Domain Decomposition & Boundaries

The PM Internship Scheme platform comprises five primary business domains:

```mermaid
classDiagram
    class User {
        +String id
        +String email
        +String passwordHash
        +Role role
        +DateTime createdAt
    }

    class StudentProfile {
        +String id
        +String userId
        +String fullName
        +String phone
        +String college
        +String degree
        +String specialization
        +Int yearOfStudy
        +Float cgpa
        +String city
        +String state
        +String pinCode
        +String[] skills
        +String[] interests
    }

    class PartnerOrganization {
        +String id
        +String name
        +String sector
        +String type
        +String website
        +Boolean verified
    }

    class Internship {
        +String id
        +String organizationId
        +String title
        +String sector
        +WorkMode type
        +String location
        +Int stipendMonthly
        +String duration
        +String[] requiredEducation
        +String[] requiredSkills
        +Float minCgpa
        +Int vacancies
        +DateTime deadline
        +Boolean active
    }

    class Application {
        +String id
        +String studentId
        +String internshipId
        +ApplicationStatus status
        +DateTime appliedAt
        +String notes
    }

    class RecommendationLog {
        +String id
        +String studentId
        +Json queryParams
        +String[] matchedInternshipIds
        +DateTime createdAt
    }

    User "1" -- "1" StudentProfile: has profile
    User "1" -- "*" Application: submits
    PartnerOrganization "1" -- "*" Internship: lists
    Internship "1" -- "*" Application: receives
    StudentProfile "1" -- "*" RecommendationLog: generates
```

---

## 2. Core Business Domains & Responsibilities

### 2.1 Student Management Domain (`features/student/`)
- **Responsibilities:** Candidate profile creation, academic record verification, skills intake, resume attachments, application history tracking, and saved internship preferences.
- **Key Invariants:**
  - A student must have a validated email and phone number.
  - CGPA must be a valid float between $0.0$ and $10.0$ (or percentage equivalent).
  - A student cannot apply more than once to the same internship listing.

### 2.2 Internship Management Domain (`features/internships/`)
- **Responsibilities:** Government partner listings, sector categorization, stipend validation, geographic location tagging, eligibility criteria definition, and application deadlines.
- **Key Invariants:**
  - Stipend must comply with PM Internship Scheme minimum guidelines.
  - Required education must map to recognized university degrees (B.Tech, B.Sc, B.Com, BBA, BCA, etc.).
  - Applications cannot be submitted for internships where `deadline < CURRENT_TIMESTAMP` or `active == false`.

### 2.3 Recommendation Engine Domain (`features/recommendations/`)
- **Responsibilities:** Analyzing student profile parameters against all open internships, executing qualification filtering, calculating multi-factor weighted match scores, ranking matches, and generating explainable match rationales.

### 2.4 Administration & Governance Domain (`features/administration/`)
- **Responsibilities:** Scheme metrics aggregation (total placements, partner distribution, geographic reach), partner onboarding verification, candidate application status updates (Shortlisted, Interview, Placed, Rejected), and compliance auditing.

### 2.5 Authentication & Identity Domain (`features/authentication/`)
- **Responsibilities:** Secure credential registration, session token issuance (JWT or encrypted HTTP-only session cookies), password hashing via bcrypt, and RBAC token payload signing.

---

## 3. The Weighted Recommendation Algorithm Specification

The existing prototype relied on a simplistic scoring model with `Math.random()` variations and limited mock data. The production recommendation engine uses a **two-stage hybrid algorithm**:

### Stage 1: Hard Eligibility Filtering (Binary Gate)
Before calculating relevance scores, candidates must pass non-negotiable scheme eligibility filters. Any internship failing a hard gate is immediately assigned a score of `0` and disqualified:

1. **Education Level Gate:** Does the student's degree match `internship.requiredEducation` or is the position open to `"Any Graduate"`? If neither, reject.
2. **Academic Merit Gate:** If `internship.minCgpa` is defined, does `student.cgpa >= internship.minCgpa`? If not, reject.
3. **Application Deadline Gate:** Is `internship.deadline >= today`? If expired, reject.

### Stage 2: Multi-Factor Weighted Scoring (Relevance Ranking)
Internships that pass Stage 1 are scored on a scale from $0.0$ to $100.0$ using the following weighted parameters:

$$\text{Composite Score} = (S_{\text{skills}} \cdot 0.35) + (S_{\text{education}} \cdot 0.25) + (S_{\text{location}} \cdot 0.15) + (S_{\text{interest}} \cdot 0.15) + (S_{\text{priority}} \cdot 0.10)$$

#### 1. Skills Match Score ($S_{\text{skills}}$, Weight = 35%)
Evaluates the semantic and exact overlap between student skills and position requirements:
$$S_{\text{skills}} = \frac{|\text{StudentSkills} \cap \text{RequiredSkills}|}{|\text{RequiredSkills}|} \times 100$$
*Bonus:* If a candidate possesses adjacent high-demand competencies (e.g., Python + SQL when only Python was requested), award up to $+10$ points (capped at $100$).

#### 2. Educational Specialization Score ($S_{\text{education}}$, Weight = 25%)
- Exact Degree + Specialization Match (e.g. B.Tech Computer Science ➔ Software Intern): $100$ pts.
- Exact Degree, General Field Match (e.g. B.Tech Mechanical ➔ Technical Operations): $75$ pts.
- General Eligible Degree (e.g. "Any Graduate"): $50$ pts.

#### 3. Location & Modality Score ($S_{\text{location}}$, Weight = 15%)
- Same City (Onsite / Hybrid): $100$ pts.
- Remote Modality (Any location): $90$ pts.
- Same State (Commutable Onsite / Hybrid): $75$ pts.
- Different State (Requires relocation): $40$ pts.

#### 4. Sector & Career Interest Score ($S_{\text{interest}}$, Weight = 15%)
- Primary Selected Sector of Interest: $100$ pts.
- Secondary / Related Sector: $60$ pts.
- Unrelated Sector: $20$ pts.

#### 5. Affirmative & Priority Metric ($S_{\text{priority}}$, Weight = 10%)
Reflecting the PM Internship Scheme's national mandate to uplift rural and underserved candidates:
- Candidate from Aspirational Districts (NITI Aayog designated): $100$ pts.
- First-Generation Higher Education Learner: $100$ pts.
- General Applicant: $50$ pts.

### Stage 3: Deterministic Ranking & Tie-Breaking
When candidates match multiple opportunities with identical scores, deterministic tie-breakers are applied:
1. `score DESC` (Highest composite score first).
2. `skillsMatchCount DESC` (Candidate with more verified skills first).
3. `deadline ASC` (Opportunities closing soonest given priority).
4. `id ASC` (Guarantees stable pagination order).

---

## 4. Contract-Driven Validation Schemas (Zod)

All domain mutations must be validated through strict Zod schemas before hitting business services:

### 4.1 Student Profile Schema
```typescript
import { z } from 'zod';

export const StudentProfileSchema = z.object({
  fullName: z.string().min(2, "Full name must be at least 2 characters"),
  email: z.string().email("Invalid email address"),
  phone: z.string().regex(/^[6-9]\d{9}$/, "Must be a valid 10-digit Indian mobile number"),
  college: z.string().min(3, "College name is required"),
  degree: z.string().min(2, "Degree is required"),
  specialization: z.string().min(2, "Specialization is required"),
  yearOfStudy: z.number().int().min(1).max(5),
  cgpa: z.number().min(0).max(10, "CGPA must be between 0 and 10"),
  city: z.string().min(2),
  state: z.string().min(2),
  pinCode: z.string().regex(/^\d{6}$/, "Must be a valid 6-digit PIN code"),
  skills: z.array(z.string()).min(1, "Select at least one skill"),
  interests: z.array(z.string()).min(1, "Select at least one sector of interest"),
});
```

### 4.2 Internship Creation Schema
```typescript
export const InternshipCreateSchema = z.object({
  title: z.string().min(3, "Title must be at least 3 characters"),
  organizationId: z.string().cuid(),
  sector: z.string().min(2),
  type: z.enum(["remote", "onsite", "hybrid"]),
  location: z.string().min(2),
  stipendMonthly: z.number().int().min(0),
  duration: z.string().min(1),
  requiredEducation: z.array(z.string()).min(1),
  requiredSkills: z.array(z.string()).min(1),
  minCgpa: z.number().min(0).max(10).optional(),
  vacancies: z.number().int().min(1),
  deadline: z.string().datetime(),
});
```
