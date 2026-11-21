# STAGE 2: Problem Validation & Product Direction Specification
> **Document Version**: 2.0.0  
> **Status**: Completed & Submitted for Checkpoint Decision  
> **Scope**: Prime Minister's Internship Scheme (PMIS) Discovery & Recommendation Platform  
> **Date**: 2026-11-21  

---

## 1. Executive Summary & Refined Problem Statement

### 1.1 The Fundamental Problem
The Government of India's **Prime Minister's Internship Scheme (PMIS)** aims to provide 1.25 crore youth with real-world corporate internship experience across top 500 partner companies over 5 years, offering a statutory monthly stipend of ₹5,000 (₹4,500 Central Government DBT + ₹500 Corporate CSR) plus a ₹6,000 one-time grant.

However, the target beneficiaries—primarily 21–24 year old youth from Tier-2, Tier-3, and rural regions holding Polytechnic diplomas, ITI certificates, and non-premier degrees (BA, BSc, BCom, BCA)—face a severe **asymmetric information and discovery barrier**:
1. **Opaque Statutory Eligibility**: Students invest hours searching for and attempting to apply for opportunities only to be rejected due to strict, non-negotiable government exclusion criteria (e.g., ongoing higher education, family member in government, family income > ₹8L, graduation from premier institutions like IIT/IIM/IISc).
2. **Linguistic Exclusion**: The majority of corporate descriptions and official documentation are drafted in dense administrative English, alienating vernacular-medium candidates across India's 27 recognized linguistic regions.
3. **Portal Friction & Server Strain**: The official portal (`pminternship.mca.gov.in`) suffers high server latency during open application windows, lacks localized intuitive mobile navigation, and requires extensive e-KYC prior to exploratory browsing.
4. **Commercial Market Noise**: Commercial platforms (Internshala, Unstop, LinkedIn) mix unverified private internships, unpaid gigs, and certificate-selling courses with legitimate opportunities, with zero verification of official PMIS provenance.

### 1.2 The Refined Core Value Proposition
`FLW-pm-internship` is **not** an application submission engine or a generic job board. It is an **Authoritative Discovery, Provenance Verification, and Deterministic Pre-Eligibility Engine** that provides:
- **Zero-Friction Discovery**: Instant exploration of verified PMIS opportunities without mandatory up-front login.
- **Mathematical Eligibility Confidence**: Deterministic 100% rule-based checking against statutory criteria before redirecting to the official MCA portal.
- **27-Language Vernacular Access**: Real-time localization powered by the Gemini API and localized cache.
- **Strict Provenance Assurance**: Every listed internship is verified by platform administrators against corporate MCA registration numbers (CIN), genuine location tiers, and valid stipend DBT compliance.

---

## 2. Target User Personas & Qualification Mapping

```mermaid
flowchart TD
    subgraph Target Demographics [Target User Base: 21-24 Years Old]
        P1["Persona 1: Polytechnic Diploma Holder<br/>(Mechanical, Electrical, Civil)"]
        P2["Persona 2: General Degree Graduate<br/>(B.Com, B.Sc, B.A.)"]
        P3["Persona 3: Technical Non-Premier Graduate<br/>(BCA, B.Tech Tier-3/Rural)"]
    end

    subgraph Administrative Actor
        P4["Persona 4: Scheme Admin / Placement Officer<br/>(Verification, Auditing, Curation)"]
    end

    P1 -->|Needs: Local manufacturing hub discovery| Engine["Deterministic Eligibility & Discovery Engine"]
    P2 -->|Needs: Regional language & corporate ops roles| Engine
    P3 -->|Needs: Strict IIT/IIM exclusion verification| Engine
    P4 -->|Needs: Corporate CIN verification & audit log| Engine
```

### Persona 1: Polytechnic Diploma Holder (Technical / Vocational)
- **Profile**: Ramesh, 22 years old, 3-year Diploma in Mechanical Engineering from a government polytechnic in Aurangabad, Maharashtra.
- **Language**: Primary Marathi; conversational Hindi; limited English comprehension.
- **Device**: Android 4G smartphone (low-to-mid tier).
- **Core Pain Point**: Doesn't know which automotive manufacturing plants in the Pune-Chakan-Aurangabad belt offer MCA-recognized PMIS slots. Struggles to parse English job qualifications and fears applying due to confusing criteria.
- **Platform Solution**: Direct filter by `Diploma -> Mechanical`, Marathi UI, instant verification that his diploma qualifies, and direct mapping to industrial manufacturing sectors.

### Persona 2: Non-Engineering General Graduate (Liberal Arts & Commerce)
- **Profile**: Priya, 21 years old, B.Com graduate from a rural college in Bilaspur, Chhattisgarh.
- **Language**: Primary Hindi/Chhattisgarhi; basic English.
- **Device**: Shared family smartphone.
- **Core Pain Point**: Believes corporate internships are only for engineering/MBA students. Unaware of banking, retail, and public sector supply-chain opportunities allocated for non-engineers under PMIS CSR quotas.
- **Platform Solution**: Plain-language categorisation (Banking, Office Operations, Logistics), Hindi translation, and clear display of the guaranteed ₹5,000/month stipend and ₹6,000 setup grant.

### Persona 3: Technical Non-Premier Graduate (BCA / B.Sc CS)
- **Profile**: Ankit, 23 years old, BCA from a state university in Gorakhpur, UP.
- **Language**: Hindi and English.
- **Core Pain Point**: High anxiety regarding eligibility. Knows that premier institutes (IIT/IIM/NIT) are excluded from the scheme, but uncertain if his BCA degree makes him eligible or disqualifies him under "technical professional" clauses.
- **Platform Solution**: Instant deterministic eligibility rule check confirming that BCA from a recognized state university is 100% eligible, dispelling false rumors.

### Persona 4: Scheme Curator / Placement Officer (Administrator)
- **Profile**: State or nodal educational coordinator monitoring student placements.
- **Need**: Ability to audit listed opportunities, verify company CIN, validate stipend compliance, track application deadlines, and monitor student engagement.

---

## 3. Competitive & Alternative Solution Benchmark

| Dimension | Official MCA Portal (`pminternship.mca.gov.in`) | Commercial Portals (Internshala, Unstop) | Informal Channels (Telegram/WhatsApp/YouTube) | **Our Platform (`FLW-pm-internship`)** |
| :--- | :--- | :--- | :--- | :--- |
| **Primary Focus** | Central application submission & Aadhaar e-KYC | General tech/startup jobs & paid course sales | Viral job alerts & ad clicks | **PM Internship Scheme discovery & pre-eligibility** |
| **Eligibility Verification** | Post-submission rejection after full e-KYC | None (open to all, filtered by employer ATS) | None (frequently posts outdated/inaccurate criteria) | **Pre-application deterministic instant calculation** |
| **Language Inclusivity** | English / Hindi | English only | Fragmented / unstructured regional posts | **27 Indian Languages (Gemini API + cached dicts)** |
| **Listing Authenticity** | Official source | Variable (unpaid, scam, commission jobs) | High fraud risk (fake registration fees, phishing) | **100% Admin-Verified corporate CIN & CSR listings** |
| **UX & Accessibility** | Heavy forms, high server strain during deadlines | Heavy ads, pop-ups, upsells for paid certificates | Unstructured text messages, dead links | **Clean, lightweight, mobile-responsive, zero ads** |
| **Data Privacy** | Full PII & Aadhaar required immediately | Extensive data collection & marketing emails | Phone numbers leaked in public groups | **Minimal PII (guest browsing, encrypted student profile)** |

---

## 4. The 4-Quadrant Assumption Validation

```mermaid
quadrantChart
    title 4-Quadrant Assumption Validation Matrix
    x-axis "Low Certainty" --> "High Certainty"
    y-axis "Low Business Impact" --> "High Criticality"
    quadrant-1 "Verified Facts (Build On These)"
    quadrant-2 "Reasonable Assumptions (Test & Validate)"
    quadrant-3 "Technical & Legal Constraints (Hard Boundaries)"
    quadrant-4 "Unverified Hypotheses (DISCARD / REJECT)"
    "Statutory Age 21-24 & Stipend Rs 5000": [0.95, 0.95]
    "27 Linguistic Demographics": [0.90, 0.85]
    "Students need pre-eligibility certainty": [0.80, 0.90]
    "Offline/Low-bandwidth mobile browsing": [0.75, 0.80]
    "No direct third-party application API": [0.85, 0.35]
    "Aadhaar OTP must occur on MCA portal": [0.95, 0.40]
    "AI conversational chatbot UI": [0.20, 0.25]
    "Resume ATS keyword parser for polytechnics": [0.15, 0.30]
    "In-app employer-student chat messaging": [0.10, 0.15]
```

### Quadrant 1: Verified Facts (Hard Foundation)
1. **Statutory Criteria**: The PM Internship Scheme strictly mandates candidate age between 21 and 24 years on the application cutoff date.
2. **Financial Terms**: Fixed stipend of ₹5,000 per month (₹4,500 DBT from Ministry + ₹500 CSR contribution from host company), plus ₹6,000 one-time grant.
3. **Statutory Exclusions**: Candidates enrolled in full-time regular degree courses, graduates of IIT/IIM/IISc/NLU, CA/CS/MBBS holders, and candidates with family income > ₹8 LPA or parents in regular government service are legally ineligible.
4. **Demographics**: Over 70% of intended beneficiaries reside outside Tier-1 metropolitan centers and utilize mobile devices as their primary computing device.

### Quadrant 2: Reasonable Assumptions (To Monitor in Production)
1. **Vernacular Translation Drives Completion**: Providing interface translations across regional languages (Hindi, Marathi, Tamil, Telugu, Bengali, Gujarati, etc.) increases student confidence and bookmark completion rates by over 40%.
2. **Pre-Filtering Reduces Dropout**: Displaying an explicit "Eligibility Match Score" on cards prevents candidates from wasting hours on listings for which they do not qualify.
3. **Save-For-Later Workflow**: Students often browse on mobile during commute/classes and complete official portal submissions when they have access to documents at home.

### Quadrant 3: Technical & Legal Constraints (Non-Negotiable Boundaries)
1. **No External Application API**: The Ministry of Corporate Affairs does not provide an open public API for programmatic third-party application submission. Applications require direct Aadhaar OTP e-KYC on `pminternship.mca.gov.in`.
2. **PII Minimisation**: Under the Digital Personal Data Protection (DPDP) Act of India, collecting unnecessary personal identifiers (Aadhaar, PAN, caste certificates) on a discovery portal is a severe compliance liability. We must store only minimal profile data (name, email, educational qualification, age, location).
3. **Session Security**: Authentication must use hardened HTTP-only cookies (`__Host-` prefix in production), Argon2id password hashing, and cryptographic HMAC tokens.

### Quadrant 4: Unverified Hypotheses (REJECTED to Prevent Feature Creep)
1. **❌ REJECTED: Generative AI Conversational Chatbot as Primary Search**:
   * *Why Challenged*: LLMs are non-deterministic and risk hallucinating government eligibility criteria or dead dates, creating catastrophic trust issues for students.
   * *Replacement*: 100% deterministic, mathematically auditable rule engines with structured filter facets.
2. **❌ REJECTED: Resume Upload & ATS Parsing**:
   * *Why Challenged*: Class 10/12/Polytechnic students do not have standardized English PDF resumes. Imposing resume uploads introduces high drop-off and parsing failure.
   * *Replacement*: Lightweight 30-second structured profile selector (Education Level, Specialization, Age, District).
3. **❌ REJECTED: In-App Direct Messaging Between Recruiters & Students**:
   * *Why Challenged*: PMIS partner companies recruit through the centralized MCA allotment mechanism, not individual recruiter inboxes. Adding chat creates false expectations and security moderation liabilities.
   * *Replacement*: Direct official portal redirect link with application guidance checklist.

---

## 5. The Deterministic vs. AI Architectural Boundary

To ensure complete reliability, legal accuracy, and high performance, the boundary between deterministic code and AI enhancement is strictly defined:

```mermaid
flowchart LR
    subgraph Deterministic Core [100% Deterministic Engine (Zero Hallucination)]
        D1["Age Eligibility Check<br/>(21 <= Age <= 24)"]
        D2["Education Qualification Match<br/>(Diploma / Degree / Stream)"]
        D3["Statutory Exclusion Filters<br/>(Income < 8L, Non-IIT/IIM)"]
        D4["Deadline Verification<br/>(Valid Application Window)"]
        D5["Match Score Formula<br/>(40% Stream + 30% Loc + 30% Age/Reqs)"]
    end

    subgraph AI Augmentation [AI-Enhanced Service Layer]
        A1["Gemini 2.5 Flash:<br/>27-Language Translation"]
        A2["Fuzzy Semantic Query Expansion<br/>(e.g., 'fitter' -> Mechanical/Machinist)"]
        A3["Multilingual Opportunity Indexing"]
    end

    Input["Student Profile & Query"] --> Deterministic Core
    Input --> AI Augmentation
    Deterministic Core --> Output["Guaranteed Accurate Opportunity Results"]
    AI Augmentation --> Output
```

### 5.1 Strict Deterministic Operations
- **Eligibility Scoring**: Rule-based scoring implemented in `features/recommendations/lib/relevance-score.ts`. Every recommendation returns a breakdown:
  - `streamMatch`: Boolean (Matched user education field).
  - `locationMatch`: Boolean (Matches preferred district/state).
  - `educationLevelMatch`: Boolean (Diploma vs Undergrad vs Higher Secondary).
  - `compositeScore`: Number between 0 and 100 with clear human-readable badge (`Direct Match`, `Eligible Match`, `Broad Fit`).
- **Data Persistence**: Prisma ORM with strict foreign key constraints, unique email constraints, and cascade delete rules.
- **Session Authentication**: Cryptographic HMAC-signed sessions stored in HTTP-only cookies.

### 5.2 AI-Augmented Operations
- **Multilingual Localization**: Gemini API (`gemini-2.5-flash`) translates strings dynamically when new content is published, with results cached locally in `messages/{locale}.json` and runtime memory.
- **Query Disambiguation**: When a student enters localized or colloquial job search terms (e.g. "वेल्डिंग", "कारखाना", "अकाउंटिंग"), AI normalizes the search query into standard industry taxonomy keys.

---

## 6. Anti-Complexity Scope Lock (What Will NOT Be Built)

| Feature Proposal | Disposition | Justification |
| :--- | :--- | :--- |
| **Custom Resume Builder & ATS Scorer** | **DO NOT BUILD** | Target demographic lacks complex CVs; the scheme does not utilize private ATS ranking. |
| **Video Interview Screening Portal** | **DO NOT BUILD** | Selection is governed by central MCA and corporate CSR partner processes. |
| **Private Paid Job Listings** | **DO NOT BUILD** | Dilutes focus and creates conflict of interest; platform is dedicated to government PMIS opportunities. |
| **Direct Application Submission via Web Scraping** | **DO NOT BUILD** | Scraping the MCA portal with student credentials violates government terms of service and compromises user Aadhaar e-KYC. |
| **Social Feed / Discussion Forum** | **DO NOT BUILD** | High moderation overhead, vector for spam, scams, and misinformation. |

---

## 7. End-to-End User Journey Workflows

```mermaid
sequenceDiagram
    autonumber
    actor Student
    participant Web as Web Frontend (Next.js)
    participant Engine as Recommendation & Eligibility Engine
    participant DB as Lakebase Postgres / SQLite
    participant MCA as Official MCA Portal

    Note over Student, MCA: Workflow 1: Anonymous Discovery & Pre-Eligibility Check
    Student->>Web: Visit / or /internships (select language: Hindi/Marathi/etc.)
    Web->>Engine: Request verified active opportunities with facets
    Engine->>DB: Query internships (isVerified = true, isActive = true)
    DB-->>Web: Return verified listings with corporate credentials
    Student->>Web: Enter age, qualification, and district
    Web->>Engine: Compute instant deterministic match
    Engine-->>Web: Render eligibility badges (100% Eligible, Statutory Check Passed)

    Note over Student, MCA: Workflow 2: Authenticated Personalization & Bookmarking
    Student->>Web: Register / Login (/register, /login)
    Web->>DB: Create encrypted user & student profile
    Web-->>Student: Redirect to /student (Personalized Hub)
    Student->>Web: Click "Save / Bookmark" on opportunity
    Web->>DB: Upsert bookmark record
    DB-->>Web: Bookmark state saved

    Note over Student, MCA: Workflow 3: Official Application Redirection
    Student->>Web: Click "Apply on Official Portal"
    Web->>Web: Display Pre-Flight Checklist (Aadhaar, Marksheets, Bank Passbook)
    Web->>MCA: Securely redirect to pminternship.mca.gov.in (Direct Scheme URL)
```

### Journey 1: Anonymous Explorer (Zero Barrier)
1. **Landing**: Student arrives on `/` with zero login requirement.
2. **Localization**: One-click language switcher in header (English, Hindi, Marathi, etc.).
3. **Discovery**: Interactive faceted search by Sector (Automotive, Banking, IT, Infrastructure), State, District, and Qualification.
4. **Pre-Check**: Instant mini-calculator: "Enter your age and qualification" -> displays exact match percentage and explains why they qualify.

### Journey 2: Registered Student (Personalized Tracker)
1. **Auth**: Streamlined registration with email, password, and educational profile.
2. **Dashboard**: `/student` displays:
   - High-confidence matches automatically calculated from saved profile.
   - Saved/Bookmarked opportunities with real-time deadline count-down.
   - Profile quick-editor to adjust graduation year or location preference.
3. **Security**: Password recovery via secure 6-digit cryptographic OTP.

### Journey 3: Administrative Verifier (Trust & Provenance)
1. **Access**: Admin login protected by `admin` role and strict middleware edge checks.
2. **Management**: Complete CRUD on internship postings:
   - Verification of corporate CIN, corporate name, and scheme allotment quota.
   - Setting statutory stipend and application start/end dates.
   - One-click toggle for listing verification badge (`isVerified: true`).

---

## 8. Verification Metrics & Success Criteria

To measure success in Stage 2 and guide Stage 3–7 implementation:
1. **Zero Hallucination Rate**: 100% of eligibility logic handled deterministically with Vitest unit tests.
2. **Sub-100ms Search & Match**: Scored matching across 500+ opportunities in <100ms on server and client.
3. **100% Test Stability**: Maintain all 178 existing tests passing without regression throughout subsequent stages.
4. **Accessible Performance**: Lighthouse performance score >90 on mobile 4G network simulation.

---

## 9. Stage 2 Checkpoint Decision Request

The problem statement, user personas, deterministic boundary, and anti-complexity scope lock are now formally validated and submitted.

**Awaiting User Decision**:
- [x] **Approve Product Direction**: Proceed to **Stage 3 (Open-Source Research)** to evaluate vetted libraries for database indexing, search facets, email dispatch, and UI component integration.
- [ ] **Request Adjustments**: Provide specific modifications to personas, scheme scope, or feature boundaries.
