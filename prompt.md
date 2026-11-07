Review and revise `docs/PHASE_5_4B_ARCHITECTURE.md` based on the remaining architecture review findings.

**Strict scope: documentation only.**
- Do not modify application code.
- Do not install or remove dependencies.
- Do not initialize Prisma.
- Do not create migrations or database files.
- Do not modify environment files.
- Do not create Git commits.

### Required corrections

**1. Re-evaluate authentication**
- Revisit Better Auth versus custom authentication.
- Correct the claim that Better Auth forces unsuitable table names: it supports custom table and column mappings.
- Compare both approaches on Next.js 14 compatibility, Prisma 6/7 compatibility, SQLite and PostgreSQL support, session revocation, password reset, email verification, maintenance burden and security responsibilities.
- Make a defensible decision based on the actual project requirements.
- If custom authentication remains selected, explain why the additional security and maintenance burden is justified.

**2. Password security**
- Re-evaluate `bcryptjs` against Argon2id.
- Prefer Argon2id unless there is a documented deployment compatibility or performance reason not to.
- Specify hashing parameters, password limits, and how the implementation will be benchmarked.
- Do not confuse session-token hashing with password hashing; they have different requirements.

**3. Prisma version and paths**
- Re-evaluate Prisma 6.4.1. Prisma 6 security support is scheduled to end on 19 November 2026.
- Select a maintained stable version compatible with the existing Next.js project and intended deployment runtime.
- Verify the actual compatibility rather than merely asserting it.
- Correct the PostgreSQL schema filename mismatch. The proposed tree says `prisma/postgresql/schema.prisma`, while the production command references `schema.postgresql.prisma`.
- Make every command, script, and documented path consistent.

**4. Rate limiting and OTP**
- Specify the email delivery provider or explicitly mark it as an implementation dependency.
- Define OTP storage (hashed), expiry, maximum verification attempts, resend throttling, and invalidation after successful use.
- Prevent attackers from repeatedly triggering OTP messages to another user's email.
- Avoid permanent account lockouts and account-enumeration leaks.
- Explain how distributed rate limits work in production and how local development differs.

**5. Session expiration**
- Define the complete 7-day idle / 30-day absolute expiration behavior.
- When the database expiry is extended, refresh the browser cookie expiry consistently.
- Specify logout, password change, role change, account disablement and account deletion behavior.
- Explain expired-session cleanup and whether it requires a scheduled job.

**6. Dual-schema parity**
- Define exactly what `verify-schema-parity.ts` compares.
- Compare domain-model equivalence: models, fields, types, relations, indexes, defaults and constraints.
- Allow explicitly documented provider-specific differences.
- Explain SQLite enum enforcement limitations and how invalid values are prevented or detected.
- Do not claim identical ASTs if provider-specific schema differences make that impossible.

**7. Listing provenance and verification**
- Define `source_checked`, `application_link_checked`, and `independently_verified` precisely.
- Separate verification of the organization/source from verification that the opportunity is currently open.
- Record evidence URL, checked date, verifier, and what was actually checked.
- Review all six seed listings. Do not imply current availability or authenticity without evidence.
- Keep synthetic examples clearly identified as synthetic.

**8. Final readiness assessment**
- Update the decision matrix.
- List unresolved dependencies and risks honestly.
- Distinguish architecture decisions from assumptions requiring implementation tests.
- State whether Phase 5.4C is genuinely ready or whether another review is required.

### Deliverable

Update only `docs/PHASE_5_4B_ARCHITECTURE.md` and provide:
1. A concise change summary.
2. Exact decisions made and their reasoning.
3. Any unresolved questions.
4. Confirmation that no application code, dependencies, Prisma initialization, migrations, environment files, or commits were changed.

Do not mark the architecture ready merely because the document has been updated. The decisions must be technically consistent and verifiable.