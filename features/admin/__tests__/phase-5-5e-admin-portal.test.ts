import { describe, it, expect, beforeEach, afterAll, vi } from 'vitest'
import { prisma } from '@/lib/db'
import {
  createListingAction,
  updateListingAction,
  verifyListingAction,
  rejectListingAction,
  archiveListingAction,
  togglePublishListingAction,
  getAdminDashboardStatsAction,
  getAdminOpportunitiesAction,
  getAdminAuditLogsAction,
  getOpportunityDetailsAction,
} from '../actions'
import { getDatabaseInternships } from '@/features/internships/services/internship-service'
import { createSession } from '@/features/authentication/lib/session'

// In-memory cookie jar to simulate browser session cookies
const cookieJar = new Map<string, string>()

vi.mock('next/headers', () => ({
  headers: () => ({
    get: (name: string) => {
      if (name.toLowerCase() === 'host') return 'localhost:3000'
      return null
    },
  }),
  cookies: () => ({
    get: (name: string) => (cookieJar.has(name) ? { value: cookieJar.get(name) } : undefined),
    set: (name: string, value: string) => cookieJar.set(name, value),
    delete: (name: string) => cookieJar.delete(name),
  }),
}))

describe('Phase 5.5E: Functional Admin Portal & Verification Suite', () => {
  let adminUser: { id: string; email: string; role: string }
  let studentUser: { id: string; email: string; role: string }
  let adminRawToken: string
  let studentRawToken: string

  beforeEach(async () => {
    cookieJar.clear()

    // Clean up test data
    await prisma.adminAuditLog.deleteMany()
    await prisma.savedInternship.deleteMany()
    await prisma.internshipMandatoryEducation.deleteMany()
    await prisma.internshipPreferredEducation.deleteMany()
    await prisma.internshipSkill.deleteMany()
    await prisma.internshipAcademicYear.deleteMany()
    await prisma.internship.deleteMany()
    await prisma.session.deleteMany()
    await prisma.academicProfile.deleteMany()
    await prisma.studentPreference.deleteMany()
    await prisma.studentProfile.deleteMany()
    await prisma.user.deleteMany()

    // 1. Provision Active Admin User
    adminUser = await prisma.user.create({
      data: {
        email: 'superadmin@gov.in',
        passwordHash: 'argon2id$dummyhashforadmin2026',
        role: 'ADMIN',
        isActive: true,
      },
    })
    const adminSession = await createSession(adminUser.id)
    adminRawToken = adminSession.rawToken

    // 2. Provision Student User
    studentUser = await prisma.user.create({
      data: {
        email: 'regular.student@test.edu',
        passwordHash: 'argon2id$dummyhashforstudent2026',
        role: 'STUDENT',
        isActive: true,
      },
    })
    const studentSession = await createSession(studentUser.id)
    studentRawToken = studentSession.rawToken
  })

  afterAll(async () => {
    await prisma.$disconnect()
  })

  // --------------------------------------------------------------------------
  // 1. AUTHORIZATION BOUNDARIES
  // --------------------------------------------------------------------------
  describe('1. Admin Authorization Boundaries', () => {
    it('rejects unauthenticated guest requests from invoking admin actions', async () => {
      // No cookie set in jar
      const res = await getAdminDashboardStatsAction()
      expect(res.success).toBe(false)
      expect(res.error).toMatch(/Unauthorized/i)
    })

    it('rejects student sessions from invoking administrative mutations', async () => {
      cookieJar.set('flw-session', studentRawToken)

      const createRes = await createListingAction({
        title: 'Unauthorized Attempt',
        organization: 'Hacker Org',
        description: 'Trying to bypass authorization',
        sector: 'Malicious',
        duration: '1 month',
        sourceOrganization: 'None',
        sourceType: 'Direct',
      })

      expect(createRes.success).toBe(false)
      expect(createRes.error).toMatch(/Forbidden/i)
    })

    it('rejects deactivated administrator accounts', async () => {
      await prisma.user.update({
        where: { id: adminUser.id },
        data: { isActive: false },
      })

      cookieJar.set('flw-session', adminRawToken)

      const res = await getAdminDashboardStatsAction()
      expect(res.success).toBe(false)
      expect(res.error).toMatch(/Unauthorized|Forbidden/i)
    })

    it('rejects expired admin sessions', async () => {
      // Expire session in DB
      await prisma.session.updateMany({
        where: { userId: adminUser.id },
        data: { expiresAt: new Date(Date.now() - 10000) },
      })

      cookieJar.set('flw-session', adminRawToken)

      const res = await getAdminDashboardStatsAction()
      expect(res.success).toBe(false)
      expect(res.error).toMatch(/Unauthorized/i)
    })

    it('permits active administrator sessions to access admin dashboard stats', async () => {
      cookieJar.set('flw-session', adminRawToken)

      const res = await getAdminDashboardStatsAction()
      if (!res.success) {
        console.error('CREATE LISTING FAILED WITH ERROR:', res.error)
      }
      expect(res.success).toBe(true)
      expect(res.stats).toBeDefined()
      expect(typeof res.stats?.totalOpportunities).toBe('number')
      expect(res.stats?.totalStudents).toBe(1)
    })
  })

  // --------------------------------------------------------------------------
  // 2. OPPORTUNITY CREATION & STRICT UNVERIFIED INVARIANT
  // --------------------------------------------------------------------------
  describe('2. Opportunity Creation', () => {
    it('successfully creates an opportunity with complete domain relations', async () => {
      cookieJar.set('flw-session', adminRawToken)

      const res = await createListingAction({
        title: 'Embedded Firmware Engineering Intern',
        organization: 'Bharat Electronics Limited',
        organizationType: 'GOVERNMENT',
        description: 'Design and test RTOS firmware modules on ARM Cortex microcontrollers.',
        sector: 'Defence Electronics',
        workMode: 'ONSITE',
        location: 'Bengaluru, Karnataka',
        engagementType: 'INTERNSHIP',
        workSchedule: 'FULL_TIME',
        duration: '6 months',
        stipendAmount: 25000,
        isPaid: true,
        applicationDeadline: '2026-12-31',
        sourceOrganization: 'Ministry of Defence',
        sourceType: 'Official PSU Notification',
        sourceUrl: 'https://bel-india.in/careers',
        applicationUrl: 'https://bel-india.in/careers/internship-apply',
        mandatoryEducations: ['B.Tech - Electronics', 'B.Tech - Electrical'],
        preferredEducations: ['M.Tech - Embedded Systems'],
        requiredSkills: ['C', 'RTOS', 'ARM Cortex', 'Microcontrollers'],
        eligibleAcademicYears: ['3rd Year', '4th Year'],
      })

      expect(res.success).toBe(true)
      expect(res.internshipId).toBeDefined()

      // Inspect DB record
      const dbRecord = await prisma.internship.findUnique({
        where: { id: res.internshipId },
        include: {
          mandatoryEducations: true,
          preferredEducations: true,
          requiredSkills: true,
          eligibleAcademicYears: true,
        },
      })

      expect(dbRecord?.title).toBe('Embedded Firmware Engineering Intern')
      expect(dbRecord?.organization).toBe('Bharat Electronics Limited')
      expect(dbRecord?.organizationType).toBe('GOVERNMENT')
      expect(dbRecord?.stipendAmount).toBe(25000)
      expect(dbRecord?.mandatoryEducations.length).toBe(2)
      expect(dbRecord?.requiredSkills.length).toBe(4)
      expect(dbRecord?.verificationStatus).toBe('UNVERIFIED')
      expect(dbRecord?.lastVerifiedAt).toBeNull()
      expect(dbRecord?.verifiedByAdminId).toBeNull()
    })

    it('enforces that new listings ALWAYS start as UNVERIFIED, preventing accidental auto-verification', async () => {
      cookieJar.set('flw-session', adminRawToken)

      // Even if payload attempts to pass verificationStatus: 'INDEPENDENTLY_VERIFIED'
      const res = await createListingAction({
        title: 'Attempted Auto-Verified Internship',
        organization: 'National Informatics Centre',
        description: 'Developing digital governance microservices with Spring Boot.',
        sector: 'GovTech',
        duration: '3 months',
        sourceOrganization: 'NIC',
        sourceType: 'Government Portal',
        applicationUrl: 'https://nic.in/apply',
        // @ts-expect-error test bypass
        verificationStatus: 'INDEPENDENTLY_VERIFIED',
      })

      if (!res.success) {
        console.error('CREATE LISTING FAILED WITH ERROR:', res.error)
      }
      expect(res.success).toBe(true)
      const record = await prisma.internship.findUnique({ where: { id: res.internshipId } })
      expect(record?.verificationStatus).toBe('UNVERIFIED')
      expect(record?.verifiedByAdminId).toBeNull()
      expect(record?.lastVerifiedAt).toBeNull()
    })

    it('rejects creation when required domain fields are missing', async () => {
      cookieJar.set('flw-session', adminRawToken)

      const res = await createListingAction({
        title: '',
        organization: '',
        description: 'Too short',
        sector: '',
        duration: '',
        sourceOrganization: '',
        sourceType: '',
      })

      expect(res.success).toBe(false)
      expect(res.error).toMatch(/required/i)
    })

    it('rejects unsafe non-HTTPS application URLs (XSS, javascript:, http:)', async () => {
      cookieJar.set('flw-session', adminRawToken)

      const insecureRes = await createListingAction({
        title: 'Insecure URL Internship',
        organization: 'Testing Corp',
        description: 'Testing non-HTTPS validation reject.',
        sector: 'IT',
        duration: '3 months',
        sourceOrganization: 'Test Org',
        sourceType: 'Web',
        applicationUrl: 'http://insecure-domain.com/apply',
      })

      expect(insecureRes.success).toBe(false)
      expect(insecureRes.error).toMatch(/HTTPS/i)

      const xssRes = await createListingAction({
        title: 'XSS Attack Internship',
        organization: 'Testing Corp',
        description: 'Testing XSS reject.',
        sector: 'IT',
        duration: '3 months',
        sourceOrganization: 'Test Org',
        sourceType: 'Web',
        applicationUrl: 'javascript:alert(document.cookie)',
      })

      expect(xssRes.success).toBe(false)
      expect(xssRes.error).toMatch(/HTTPS/i)
    })
  })

  // --------------------------------------------------------------------------
  // 3. EDIT & AUDIT
  // --------------------------------------------------------------------------
  describe('3. Edit & Audit Trail', () => {
    it('allows administrators to edit opportunities and logs changes', async () => {
      cookieJar.set('flw-session', adminRawToken)

      const created = await prisma.internship.create({
        data: {
          title: 'Initial Title',
          organization: 'Test Org',
          description: 'Initial description that is long enough.',
          sector: 'Engineering',
          duration: '3 months',
          sourceOrganization: 'Test Org',
          sourceType: 'Direct',
          stipendAmount: 10000,
        },
      })

      const updateRes = await updateListingAction(created.id, {
        title: 'Updated Senior Title',
        stipendAmount: 20000,
        requiredSkills: ['Next.js', 'Prisma', 'TypeScript'],
      })

      expect(updateRes.success).toBe(true)

      const updated = await prisma.internship.findUnique({
        where: { id: created.id },
        include: { requiredSkills: true },
      })
      expect(updated?.title).toBe('Updated Senior Title')
      expect(updated?.stipendAmount).toBe(20000)
      expect(updated?.requiredSkills.length).toBe(3)

      // Audit entry verified
      const audit = await prisma.adminAuditLog.findFirst({
        where: { internshipId: created.id, action: 'UPDATE_LISTING' },
      })
      expect(audit).toBeDefined()
      expect(audit?.adminId).toBe(adminUser.id)
    })
  })

  // --------------------------------------------------------------------------
  // 4. VERIFICATION WORKFLOW
  // --------------------------------------------------------------------------
  describe('4. Independent Verification Workflow', () => {
    let testInternshipId: string

    beforeEach(async () => {
      const opp = await prisma.internship.create({
        data: {
          title: 'AICTE Research Fellowship',
          organization: 'AICTE Headquarters',
          description: 'National technical education research fellowship in AI ethics.',
          sector: 'Public Policy',
          duration: '6 months',
          sourceOrganization: 'AICTE',
          sourceType: 'Central Education Portal',
          sourceUrl: 'https://aicte-india.org/fellowships',
          applicationUrl: 'https://aicte-india.org/apply',
          verificationStatus: 'UNVERIFIED',
        },
      })
      testInternshipId = opp.id
    })

    it('independently verifies an opportunity and records verification evidence', async () => {
      cookieJar.set('flw-session', adminRawToken)

      const verifyRes = await verifyListingAction(
        testInternshipId,
        'INDEPENDENTLY_VERIFIED',
        'https://aicte-india.org/official-gazette/notification-2026.pdf',
        'Verified against official gazette notification ref #AICTE-2026-F01'
      )

      expect(verifyRes.success).toBe(true)

      const verifiedRecord = await prisma.internship.findUnique({
        where: { id: testInternshipId },
      })

      expect(verifiedRecord?.verificationStatus).toBe('INDEPENDENTLY_VERIFIED')
      expect(verifiedRecord?.verifiedByAdminId).toBe(adminUser.id)
      expect(verifiedRecord?.lastVerifiedAt).toBeInstanceOf(Date)
      expect(verifiedRecord?.verificationEvidenceUrl).toBe(
        'https://aicte-india.org/official-gazette/notification-2026.pdf'
      )
      expect(verifiedRecord?.verificationNotes).toContain('AICTE-2026-F01')

      // Check audit log
      const audit = await prisma.adminAuditLog.findFirst({
        where: { internshipId: testInternshipId, action: 'VERIFY_LINK' },
      })
      expect(audit).toBeDefined()
      expect(audit?.adminId).toBe(adminUser.id)
    })

    it('requires evidence notes or evidence URL when marking as INDEPENDENTLY_VERIFIED', async () => {
      cookieJar.set('flw-session', adminRawToken)

      const failRes = await verifyListingAction(
        testInternshipId,
        'INDEPENDENTLY_VERIFIED',
        '', // No evidence URL
        ''  // No notes
      )

      expect(failRes.success).toBe(false)
      expect(failRes.error).toMatch(/evidence/i)
    })

    it('allows an administrator to reject an invalid opportunity with a documented reason', async () => {
      cookieJar.set('flw-session', adminRawToken)

      const rejectRes = await rejectListingAction(
        testInternshipId,
        'Commercial coaching class disguised as an internship with upfront fee requirement.'
      )

      expect(rejectRes.success).toBe(true)

      const rejectedRecord = await prisma.internship.findUnique({
        where: { id: testInternshipId },
      })
      expect(rejectedRecord?.status).toBe('rejected')
      expect(rejectedRecord?.verificationStatus).toBe('UNVERIFIED')
      expect(rejectedRecord?.verificationNotes).toContain('Commercial coaching class')

      // Check audit log
      const audit = await prisma.adminAuditLog.findFirst({
        where: { internshipId: testInternshipId, action: 'REJECT_LISTING' },
      })
      expect(audit).toBeDefined()
      expect(audit?.details).toContain('Commercial coaching class')
    })

    it('allows revoking verification back to UNVERIFIED if source becomes invalid', async () => {
      cookieJar.set('flw-session', adminRawToken)

      // First verify
      await verifyListingAction(
        testInternshipId,
        'INDEPENDENTLY_VERIFIED',
        'https://example.com/evidence',
        'Verified'
      )

      // Now revoke
      const revokeRes = await verifyListingAction(
        testInternshipId,
        'UNVERIFIED',
        null,
        'Employer expired the role early, source link is dead.'
      )

      expect(revokeRes.success).toBe(true)

      const revoked = await prisma.internship.findUnique({
        where: { id: testInternshipId },
      })
      expect(revoked?.verificationStatus).toBe('UNVERIFIED')
      expect(revoked?.verifiedByAdminId).toBeNull()
      expect(revoked?.lastVerifiedAt).toBeNull()
    })
  })

  // --------------------------------------------------------------------------
  // 5. ARCHIVING & PUBLISHING
  // --------------------------------------------------------------------------
  describe('5. Archiving & Publication Control', () => {
    it('archives an opportunity with a required reason', async () => {
      cookieJar.set('flw-session', adminRawToken)

      const opp = await prisma.internship.create({
        data: {
          title: 'Role to Archive',
          organization: 'Test Org',
          description: 'A long enough description of the role.',
          sector: 'Tech',
          duration: '3 months',
          sourceOrganization: 'Org',
          sourceType: 'Web',
          status: 'active',
        },
      })

      const archiveRes = await archiveListingAction(opp.id, 'Passed application deadline and quota fulfilled.')
      expect(archiveRes.success).toBe(true)

      const archived = await prisma.internship.findUnique({ where: { id: opp.id } })
      expect(archived?.status).toBe('archived')

      const audit = await prisma.adminAuditLog.findFirst({
        where: { internshipId: opp.id, action: 'ARCHIVE_LISTING' },
      })
      expect(audit).toBeDefined()
      expect(audit?.details).toContain('Passed application deadline')
    })

    it('toggles publication status between draft and active', async () => {
      cookieJar.set('flw-session', adminRawToken)

      const opp = await prisma.internship.create({
        data: {
          title: 'Draft Role',
          organization: 'Test Org',
          description: 'Draft description that is long enough.',
          sector: 'Tech',
          duration: '3 months',
          sourceOrganization: 'Org',
          sourceType: 'Web',
          status: 'draft',
        },
      })

      // Publish
      const pubRes = await togglePublishListingAction(opp.id, true)
      expect(pubRes.success).toBe(true)
      let record = await prisma.internship.findUnique({ where: { id: opp.id } })
      expect(record?.status).toBe('active')

      // Unpublish
      const unpubRes = await togglePublishListingAction(opp.id, false)
      expect(unpubRes.success).toBe(true)
      record = await prisma.internship.findUnique({ where: { id: opp.id } })
      expect(record?.status).toBe('draft')
    })
  })

  // --------------------------------------------------------------------------
  // 6. STUDENT-FACING DISCOVERY CONSISTENCY
  // --------------------------------------------------------------------------
  describe('6. Student-Facing Discovery Consistency', () => {
    it('ensures published active opportunities appear in student discovery, but drafts, archived, and rejected are excluded', async () => {
      // 1. Active opportunity
      await prisma.internship.create({
        data: {
          title: 'Public Active Opportunity',
          organization: 'Public Corp',
          description: 'Available to all students.',
          sector: 'IT',
          duration: '3 months',
          sourceOrganization: 'Gov',
          sourceType: 'Portal',
          status: 'active',
        },
      })

      // 2. Draft opportunity
      await prisma.internship.create({
        data: {
          title: 'Unpublished Draft Opportunity',
          organization: 'Draft Corp',
          description: 'Not yet published.',
          sector: 'IT',
          duration: '3 months',
          sourceOrganization: 'Gov',
          sourceType: 'Portal',
          status: 'draft',
        },
      })

      // 3. Archived opportunity
      await prisma.internship.create({
        data: {
          title: 'Expired Archived Opportunity',
          organization: 'Archived Corp',
          description: 'No longer open.',
          sector: 'IT',
          duration: '3 months',
          sourceOrganization: 'Gov',
          sourceType: 'Portal',
          status: 'archived',
        },
      })

      // 4. Rejected opportunity
      await prisma.internship.create({
        data: {
          title: 'Scam Rejected Opportunity',
          organization: 'Scam Corp',
          description: 'Rejected by admin.',
          sector: 'IT',
          duration: '3 months',
          sourceOrganization: 'Gov',
          sourceType: 'Portal',
          status: 'rejected',
        },
      })

      // Public student query (uses default status: 'active')
      const publicListings = await getDatabaseInternships({})
      const titles = publicListings.map((l) => l.title)

      expect(titles).toContain('Public Active Opportunity')
      expect(titles).not.toContain('Unpublished Draft Opportunity')
      expect(titles).not.toContain('Expired Archived Opportunity')
      expect(titles).not.toContain('Scam Rejected Opportunity')
    })
  })

  // --------------------------------------------------------------------------
  // 7. AUDIT LOG RETENTION & RESILIENCE
  // --------------------------------------------------------------------------
  describe('7. Audit Log Retention & Resilience', () => {
    it('audit entries survive administrator account deletion with adminEmail intact', async () => {
      cookieJar.set('flw-session', adminRawToken)

      // Create an internship and log an action
      const opp = await prisma.internship.create({
        data: {
          title: 'Audit Resilience Test',
          organization: 'Gov Entity',
          description: 'Testing audit record survival upon admin deletion.',
          sector: 'Public',
          duration: '3 months',
          sourceOrganization: 'Gov',
          sourceType: 'Portal',
        },
      })

      await archiveListingAction(opp.id, 'Test archiving for audit retention')

      // Verify audit log exists
      const auditBefore = await prisma.adminAuditLog.findFirst({
        where: { internshipId: opp.id },
      })
      expect(auditBefore).toBeDefined()
      expect(auditBefore?.adminEmail).toBe('superadmin@gov.in')
      expect(auditBefore?.adminId).toBe(adminUser.id)

      // Delete the administrator user
      await prisma.user.delete({ where: { id: adminUser.id } })

      // Audit entry must STILL exist, with adminEmail preserved and adminId nullified (SetNull)
      const auditAfter = await prisma.adminAuditLog.findFirst({
        where: { internshipId: opp.id },
      })
      expect(auditAfter).toBeDefined()
      expect(auditAfter?.adminEmail).toBe('superadmin@gov.in')
      expect(auditAfter?.adminId).toBeNull()
    })
  })
})
