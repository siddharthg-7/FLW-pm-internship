# PHASE 4: Architecture Engineering

Read the following documents:

* master-instrcution.md
* docs/AUDIT_REPORT.md
* docs/PHASE_2_REPORT.md
* docs/PHASE_3_REPORT.md

The objective is to transform the existing Next.js application into a modular, maintainable product architecture.

IMPORTANT:

This phase is strictly for architecture analysis and planning.

Do not move, rename, delete or rewrite existing application files.

Do not implement the new architecture yet.

## TASK 1: Existing Architecture Mapping

Inspect the complete application.

Document:

1. All existing routes.
2. All page components.
3. All reusable components.
4. All custom hooks.
5. All utility functions.
6. All existing business logic.
7. All existing data structures.
8. All client-side state management.
9. All frontend dependencies between modules.

Identify components containing multiple responsibilities.

## TASK 2: Product Domain Identification

Identify the application's primary business domains.

At minimum, investigate:

* Student Management
* Internship Management
* Recommendation Engine
* Administration
* Authentication
* Public Website

For each domain, identify:

* Existing implementation.
* Missing functionality.
* Related components.
* Related routes.
* Required services.
* Required data structures.

Do not assume every suggested module is necessary.

## TASK 3: Route Architecture

Create a proposed route structure.

Consider Next.js App Router conventions.

Separate:

* Public routes.
* Student routes.
* Admin routes.
* API routes.

Identify which existing routes should remain unchanged and which should be reorganized.

Preserve existing URLs wherever possible.

Consider future role-based access control.

## TASK 4: Feature Architecture

Design the internal structure of each feature.

For example:

features/internships/

* components/
* hooks/
* services/
* types/
* validations/

Explain which functionality belongs inside a feature and which should remain shared.

Avoid unnecessary abstractions.

## TASK 5: Server and Client Boundaries

Inspect existing "use client" usage.

Identify:

* Components that genuinely require client-side rendering.
* Components that could become Server Components.
* Components with unnecessary client-side state.
* Components that should interact with server-side services.

Propose improvements without implementing them.

## TASK 6: Data Flow Architecture

Document how data should flow through the application.

Example:

Student Form
↓
Input Validation
↓
API Route
↓
Business Service
↓
Repository
↓
Database

For recommendations:

Student Profile
↓
Recommendation Service
↓
Eligibility Filtering
↓
Weighted Scoring
↓
Ranking
↓
Recommended Internships

Explain each layer.

## TASK 7: Security Architecture

Identify future security requirements.

Consider:

* Student authentication.
* Admin authentication.
* Role-based authorization.
* Protected API routes.
* Input validation.
* Session management.
* Secure environment variables.
* Rate limiting.

Do not implement authentication yet.

Important: Middleware alone must not be considered sufficient authorization.

## TASK 8: Migration Strategy

Create a safe, incremental migration plan.

For every proposed migration, explain:

1. Current file location.
2. Proposed file location.
3. Reason for moving it.
4. Dependencies affected.
5. Potential breaking changes.
6. Validation required.

Avoid large-scale restructuring in one operation.

## TASK 9: Documentation

Create:

docs/ARCHITECTURE.md
docs/ROUTE_MAP.md
docs/DOMAIN_MODEL.md
docs/MIGRATION_PLAN.md

Include diagrams where useful.

## TASK 10: Final Review

Provide:

* Current architecture assessment.
* Proposed architecture.
* Domain boundaries.
* Route structure.
* Data flow.
* Security design.
* Migration sequence.
* Technical risks.
* Recommended first implementation task.

## RESTRICTIONS

* No application code modifications.
* No database installation.
* No authentication implementation.
* No UI redesign.
* No unnecessary dependencies.
* No file restructuring.

The purpose is to create an architecture that we can implement incrementally and understand completely.

Do not commit until the documentation has been reviewed.
