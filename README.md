# PM Internship Scheme – Recommendation & Placement Platform

[![Next.js](https://img.shields.io/badge/Next.js-14.2.16-black?style=for-the-badge&logo=next.js&logoColor=white)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0.2-blue?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![pnpm](https://img.shields.io/badge/pnpm-10.26.2-orange?style=for-the-badge&logo=pnpm&logoColor=white)](https://pnpm.io/)
[![Build Status](https://img.shields.io/badge/Build-Passing-brightgreen?style=for-the-badge)](https://github.com/)
[![License](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)](LICENSE)

> A modern, accessible, production-oriented internship recommendation platform designed to connect students across India with opportunities under the flagship **Prime Minister's Internship Scheme**.

---

## Table of Contents

- [Overview](#overview)
- [Key Features](#key-features)
- [Architecture](#architecture)
- [Technology Stack](#technology-stack)
- [Project Directory Structure](#project-directory-structure)
- [Getting Started](#getting-started)
- [Validation & Code Quality](#validation--code-quality)
- [Engineering Documentation & Roadmap](#engineering-documentation--roadmap)
- [Git & Contribution Discipline](#git--contribution-discipline)

---

## Overview

The **Prime Minister's Internship Scheme** is a national initiative bridging academic learning with industry requirements, offering youth across India practical exposure in top organizations, public sector enterprises, and innovative startups.

This platform provides:
- **Intelligent Discovery:** An auditable, multi-factor recommendation engine matching candidates with positions based on educational credentials, practical skills, geographic location, and career interests.
- **Inclusive Accessibility:** First-class multi-lingual localization supporting **English, Hindi, Telugu, and Bengali**.
- **Transparent Governance:** Administration portals for tracking applicant pipelines, verifying partner credentials, and monitoring scheme impact across economic sectors and districts.

---

## Key Features

- **Two-Stage Recommendation Engine:**
  - *Stage 1 (Binary Eligibility Gate):* Disqualifies applicants failing mandatory criteria (degree requirements, minimum CGPA, active deadlines).
  - *Stage 2 (Weighted Relevance Scoring):* Evaluates eligible listings using a deterministic scoring formula:
    $$\text{Score} = (S_{\text{skills}} \cdot 0.35) + (S_{\text{education}} \cdot 0.25) + (S_{\text{location}} \cdot 0.15) + (S_{\text{interest}} \cdot 0.15) + (S_{\text{priority}} \cdot 0.10)$$
- **Granular Search & Faceted Filtering:** Filter opportunities by stipend range, work modality (Remote, Onsite, Hybrid), organization tier (Startup, MNC, PSU/Government), and duration.
- **Multilingual Support:** Built-in localization support for regional languages (`en`, `hi`, `te`, `bn`) with browser language auto-detection and persistence.
- **Candidate Onboarding:** Comprehensive profile intake capturing academic background, verified competencies, and geographic preferences.
- **Administrative Portal:** Candidate management, opportunity creation, metrics monitoring, and CSV export capabilities.

---

## Architecture

The application is structured as a **Modular Monolith** built on the **Next.js 14 App Router**. This provides clear separation of concerns, co-located domain modules, and shared type safety without the operational complexity or latency of distributed microservices.

```mermaid
flowchart TD
    subgraph ClientTier ["Presentation Tier (Next.js App Router)"]
        PublicViews["Public Pages (Marketing, About, FAQ) - RSC"]
        StudentPortal["Student Dashboard & Applications - Client Islands"]
        AdminPortal["Admin Dashboard & Review - Client Islands"]
    end

    subgraph SecurityTier ["Security & Routing Tier"]
        Middleware["Next.js Middleware (Session & Role Routing)"]
    end

    subgraph APITier ["API & Controller Tier (/app/api/v1/*)"]
        API_Auth["/api/v1/auth/*"]
        API_Internships["/api/v1/internships/*"]
        API_Recs["/api/v1/recommendations/*"]
        API_Apps["/api/v1/applications/*"]
        API_Admin["/api/v1/admin/*"]
    end

    subgraph DomainTier ["Domain & Service Tier (/features/* & /lib/services/*)"]
        Svc_Rec["Recommendation Service (Weighted Engine)"]
        Svc_Internship["Internship Management Service"]
        Svc_Student["Student Profile Service"]
        Svc_App["Application Workflow Service"]
    end

    subgraph DataTier ["Data Persistence Tier (/lib/repositories/*)"]
        Repo_Internship["Internship Repository"]
        Repo_Student["Student Repository"]
        Repo_App["Application Repository"]
        PrismaClient["Prisma ORM"]
        Database[("PostgreSQL / SQLite Database")]
    end

    ClientTier --> SecurityTier
    SecurityTier --> APITier
    APITier --> DomainTier
    DomainTier --> DataTier
    DataTier --> PrismaClient
    PrismaClient --> Database
```

---

## Technology Stack

| Layer | Technology | Details |
| :--- | :--- | :--- |
| **Framework** | [Next.js 14](https://nextjs.org/) | App Router, Server Components & Client Islands |
| **Language** | [TypeScript 5](https://www.typescriptlang.org/) | Strict compilation (`strict: true`) with zero build suppression |
| **UI Primitives** | [Radix UI](https://www.radix-ui.com/) | Accessible, unstyled UI primitives styled with Tailwind |
| **Styling** | [Tailwind CSS v4](https://tailwindcss.com/) | PostCSS engine with `@tailwindcss/postcss` and `tw-animate-css` |
| **Icons** | [Lucide React](https://lucide.dev/) | Clean, consistent SVG icon system |
| **State & Forms** | React Hooks / React Hook Form | Controlled & uncontrolled form state with Zod validation |
| **Linter** | [ESLint 8](https://eslint.org/) | Configured with `eslint-config-next` (Core Web Vitals & Hooks) |
| **Package Manager** | [pnpm 10](https://pnpm.io/) | Fast, disk-efficient package management with frozen lockfile enforcement |

---

## Project Directory Structure

```
FLW-pm-internship/
├── app/                                 # Next.js App Router (Routing & Layouts)
│   ├── (auth)/                          # Route Group: Authentication (login, register)
│   ├── (public)/                        # Route Group: Public Pages (about, faq, success)
│   ├── (student)/                       # Route Group: Protected Student Portal
│   ├── admin/                           # Protected Administrative Portal
│   ├── api/v1/                          # Server-side REST API Handlers
│   ├── globals.css                      # Single canonical stylesheet (Tailwind v4)
│   └── layout.tsx                       # Root layout with providers & analytics
├── components/                          # Presentation Components
│   ├── ui/                              # Atomic shadcn/ui primitives (button, card, etc.)
│   ├── shared/                          # Reusable cross-cutting components
│   └── layouts/                         # Global Header, Footer, and navigation shells
├── features/                            # Domain-Driven Functional Modules
│   ├── authentication/                  # Login, registration, credential recovery
│   ├── student/                         # Profile management, saved internships
│   ├── internships/                     # Listing cards, search, faceted filters
│   ├── recommendations/                 # Questionnaire, scoring, results section
│   └── administration/                  # Candidate review, metrics overview
├── lib/                                 # Core Infrastructure & Business Logic
│   ├── services/                        # Pure business logic (RecommendationEngine, etc.)
│   ├── repositories/                    # Data access abstractions
│   ├── validations/                     # Zod input validation schemas
│   ├── i18n/                            # Translations dictionary & locale helpers
│   └── utils.ts                         # Class merging utilities (`cn`)
├── hooks/                               # Custom React Hooks (`useLanguage`, etc.)
├── types/                               # Shared TypeScript definitions
├── docs/                                # Project Engineering & Architecture Docs
│   ├── ARCHITECTURE.md                  # Comprehensive system architecture blueprint
│   ├── ROUTE_MAP.md                     # Route hierarchy, URL preservation & access matrix
│   ├── DOMAIN_MODEL.md                  # Entity diagrams, weighted scoring specification
│   ├── MIGRATION_PLAN.md                # File-by-file relocation matrix & roadmap
│   ├── AUDIT_REPORT.md                  # Phase 1 engineering audit
│   ├── PHASE_2_REPORT.md                # Phase 2 build stabilization report
│   └── PHASE_3_REPORT.md                # Phase 3 dependency optimization report
├── .eslintrc.json                       # Next.js ESLint configuration
├── next.config.mjs                      # Next.js production configuration
├── package.json                         # Project dependencies & scripts
└── tsconfig.json                        # Strict TypeScript configuration
```

---

## Getting Started

### Prerequisites
- **Node.js**: `>= 18.18.0` (LTS recommended)
- **pnpm**: `>= 9.0.0` (or run `corepack enable pnpm`)

### Installation
1. Clone the repository:
   ```bash
   git clone https://github.com/siddharthg-7/FLW-pm-internship.git
   cd FLW-pm-internship
   ```
2. Install dependencies with strict lockfile verification:
   ```bash
   pnpm install --frozen-lockfile
   ```

### Running the Development Server
```bash
pnpm dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Validation & Code Quality

Before opening pull requests or committing changes, ensure all validation checks pass:

```bash
# 1. Verify TypeScript compilation (Zero type errors)
pnpm exec tsc --noEmit

# 2. Verify ESLint compliance (Zero lint errors)
pnpm lint

# 3. Verify Next.js production build & static generation
pnpm build
```

---

## Engineering Documentation & Roadmap

| Phase | Objective | Status | Key Deliverable |
| :---: | :--- | :---: | :--- |
| **0** | Repository Inspection & Engineering Audit | ✅ | [`docs/AUDIT_REPORT.md`](docs/AUDIT_REPORT.md) |
| **1** | Architecture Assessment & Security Evaluation | ✅ | [`docs/AUDIT_REPORT.md`](docs/AUDIT_REPORT.md) |
| **2** | Build Stabilization & TypeScript Bug Resolution | ✅ | [`docs/PHASE_2_REPORT.md`](docs/PHASE_2_REPORT.md) |
| **3** | Dependency Optimization & Asset Consolidation | ✅ | [`docs/PHASE_3_REPORT.md`](docs/PHASE_3_REPORT.md) |
| **4** | Architecture Engineering & Domain Blueprints | ✅ | [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md), [`docs/DOMAIN_MODEL.md`](docs/DOMAIN_MODEL.md) |
| **5** | Domain Scaffolding & Feature Reorganization | ⏳ *Next* | Feature co-location & Route grouping |
| **6** | Database Persistence & Prisma Integration | 📋 | PostgreSQL schema & seed migration |
| **7** | Authentication & Role-Based Access Control | 📋 | NextAuth.js & RBAC route protection |

---

## Git & Contribution Discipline

This project adheres to professional software engineering standards:
- **Conventional Commits:** All commits follow standard prefixes (`feat:`, `fix:`, `refactor:`, `chore:`, `docs:`).
- **Atomic Commits:** Changes are scoped to single concerns with verified working trees.
- **Documentation Integrity:** Architectural decisions, data flows, and trade-offs are documented before implementation.
- **Definition of Done:** A task is complete only when implementation is functional, relevant checks pass (`tsc`, `lint`, `build`), and documentation is updated.

---

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
