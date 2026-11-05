Proceed with **Phase 5.4B — Architecture and Security Foundation**.

The Phase 5.4A audit is accepted as the product baseline, subject to the following architectural corrections.

**Your task is documentation and analysis only. Do not modify application code, install dependencies, initialize Prisma, change configuration, or create commits.**

Create `docs/PHASE_5_4B_ARCHITECTURE.md`.

The document must cover:

1. **Database architecture**
   - SQLite for local development.
   - Managed PostgreSQL for production deployment.
   - Explain deployment implications for Vercel.
   - Identify database-specific differences that make provider migration non-trivial.
   - Define migration, backup, and recovery strategy.

2. **Prisma data model**
   - One `User` authentication entity with `STUDENT` and `ADMIN` roles.
   - Separate `StudentProfile`, `AcademicProfile`, and `StudentPreference`.
   - Relational tables for skills, interests, work preferences, and internship requirements.
   - Internship provenance, application URLs, verification status, and listing lifecycle.
   - Explain every relationship and uniqueness constraint.
   - Ensure the schema is compatible with SQLite. Do not use unsupported SQLite scalar list fields.

3. **Authentication and security**
   - Evaluate established Next.js-compatible authentication libraries.
   - Recommend one and explain why.
   - Secure password hashing.
   - Server-managed sessions and secure cookies.
   - Login, registration, logout, session expiration, and revocation.
   - CSRF protection and rate limiting.
   - Server-side role checks for every admin page, API route, and server action.
   - Controlled admin provisioning; public registration must never assign ADMIN.

4. **Student onboarding**
   - Progressive onboarding.
   - Allow students to explore opportunities before completing every profile field.
   - Map registration and profile information to the existing recommendation engine.
   - Preserve the distinction between missing and explicitly empty fields.

5. **Privacy**
   - Collect only information needed for discovery.
   - Do not introduce Aadhaar or unnecessary sensitive demographic information.
   - Define data deletion and account lifecycle requirements.

6. **Implementation sequence**
   - Break the work into small, testable stages.
   - Include database migration tests, authentication tests, authorization tests, and registration/profile integration tests.
   - Identify rollback risks.

7. **Existing architecture compatibility**
   - Review the current Next.js App Router structure.
   - Preserve feature ownership and modular monolith architecture.
   - Avoid duplicate domain logic.
   - Reuse the existing Phase 5.3B domain types and recommendation engine where appropriate.

**Important constraints:**
- Do not claim SQLite-to-PostgreSQL migration is seamless.
- Do not implement custom authentication or password hashing.
- Do not introduce microservices.
- Do not add unnecessary models or dependencies.
- Protect `/admin` before implementing the full administration dashboard.
- Do not start implementation until the architecture document is reviewed and approved.

At the end, provide a list of architectural decisions requiring approval and a list of unresolved risks.