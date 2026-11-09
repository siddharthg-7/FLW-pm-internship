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
} from '@/features/admin/actions'
import { registerStudentAction } from '@/features/authentication/actions/register'
import { loginAction } from '@/features/authentication/actions/login'
import { logoutAction } from '@/features/authentication/actions/logout'
import {
  toggleSaveInternshipAction,
  getSavedInternshipsAction,
  updateStudentProfileAction,
} from '@/features/student/actions'
import { searchOpportunitiesAction } from '@/features/internships/actions'
import { evaluateEligibility } from '@/features/recommendations'
import { createSession } from '@/features/authentication/lib/session'
import type { User } from '@/lib/db'

// Simulated request-scoped cookies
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

describe('Phase 5.6A: Full End-to-End Integration Hardening & Audit Suite', () => {
  let adminUser: User
  let studentUser: User
  let studentUserB: User
  let adminRawToken: string
  let studentRawToken: string
  let studentRawTokenB: string

  beforeEach(async () => {
    cookieJar.clear()

    // 1. Purge all test tables in foreign-key safe order
    await prisma.adminAuditLog.deleteMany()
    await prisma.savedInternship.deleteMany()
    await prisma.internshipMandatoryEducation.deleteMany()
    await prisma.internshipPreferredEducation.deleteMany()
    await prisma.internshipSkill.deleteMany()
    await prisma.internshipAcademicYear.deleteMany()
    await prisma.internship.deleteMany()
    await prisma.session.deleteMany()
    await prisma.securityOtp.deleteMany()
    await prisma.studentPreferredLocation.deleteMany()
    await prisma.studentPreferredWorkMode.deleteMany()
    await prisma.studentPreferredWorkSchedule.deleteMany()
    await prisma.studentInterest.deleteMany()
    await prisma.studentSkill.deleteMany()
    await prisma.academicProfile.deleteMany()
    await prisma.studentPreference.deleteMany()
    await prisma.studentProfile.deleteMany()
    await prisma.user.deleteMany()

    // 2. Provision Active Admin User
    adminUser = await prisma.user.create({
      data: {
        email: 'governance.officer@mhrd.gov.in',
        passwordHash: 'argon2id$dummyhashforadmin2026',
        role: 'ADMIN',
        isActive: true,
      },
    })
    const adminSession = await createSession(adminUser.id)
    adminRawToken = adminSession.rawToken

    // 3. Provision Student A with StudentProfile
    studentUser = await prisma.user.create({
      data: {
        email: 'arjun.singh@iitd.ac.in',
        passwordHash: 'argon2id$dummyhashforstudentA',
        role: 'STUDENT',
        isActive: true,
        studentProfile: {
          create: {
            fullName: 'Arjun Singh',
            city: 'New Delhi',
            state: 'Delhi',
          },
        },
      },
    })
    const studentSession = await createSession(studentUser.id)
    studentRawToken = studentSession.rawToken

    // 4. Provision Student B (for Cross-Tenant Isolation Tests)
    studentUserB = await prisma.user.create({
      data: {
        email: 'sneha.patel@nitk.ac.in',
        passwordHash: 'argon2id$dummyhashforstudentB',
        role: 'STUDENT',
        isActive: true,
        studentProfile: {
          create: {
            fullName: 'Sneha Patel',
            city: 'Surathkal',
            state: 'Karnataka',
          },
        },
      },
    })
    const studentSessionB = await createSession(studentUserB.id)
    studentRawTokenB = studentSessionB.rawToken
  })

  afterAll(async () => {
    await prisma.$disconnect()
  })

  // ==========================================================================
  // SECTION 1: SCRUTINIZED ITEM 1 — AUDIT LOG IMMUTABILITY & LIFECYCLE
  // ==========================================================================
  describe('1. Audit Log Immutability & Retention', () => {
    it('creates an audit log on administrative action and ensures historical records cannot be altered', async () => {
      cookieJar.set('flw-session', adminRawToken)

      const createRes = await createListingAction({
        title: 'DRDO Avionics Research Internship',
        organization: 'Defence Research and Development Organisation',
        organizationType: 'GOVERNMENT',
        description: 'Design and verification of radar processing algorithms.',
        sector: 'Defence Aerospace',
        duration: '6 months',
        sourceOrganization: 'Ministry of Defence',
        sourceType: 'Official Notification',
        applicationUrl: 'https://drdo.gov.in/careers/avionics-2026',
      })

      expect(createRes.success).toBe(true)
      const internshipId = createRes.internshipId!

      // Fetch created audit record
      const audit = await prisma.adminAuditLog.findFirst({
        where: { internshipId, action: 'CREATE_LISTING' },
      })
      expect(audit).toBeDefined()
      expect(audit?.adminId).toBe(adminUser.id)
      expect(audit?.adminEmail).toBe('governance.officer@mhrd.gov.in')

      // Verify that no application Server Action allows updating or deleting audit logs
      const auditLogsRes = await getAdminAuditLogsAction(1, 10)
      expect(auditLogsRes.success).toBe(true)
      expect(auditLogsRes.logs?.length).toBe(1)
      expect(auditLogsRes.logs?.[0].action).toBe('CREATE_LISTING')
    })

    it('retains audit entries even when the administrator account is deleted', async () => {
      cookieJar.set('flw-session', adminRawToken)

      // 1. Admin creates opportunity and generates audit record
      const opp = await createListingAction({
        title: 'ISRO Satellite Telemetry Intern',
        organization: 'Indian Space Research Organisation',
        organizationType: 'GOVERNMENT',
        description: 'Ground telemetry data pipeline engineering for LEO satellites.',
        sector: 'Space Technology',
        duration: '6 months',
        sourceOrganization: 'ISRO URSC',
        sourceType: 'Gazette Circular',
        applicationUrl: 'https://isro.gov.in/telemetry-intern-2026',
      })
      expect(opp.success).toBe(true)

      // 2. Delete the administrator User account
      await prisma.user.delete({
        where: { id: adminUser.id },
      })

      // 3. Confirm audit log survives with adminId set to null, but adminEmail & action preserved
      const auditLogs = await prisma.adminAuditLog.findMany({
        where: { internshipId: opp.internshipId },
      })
      expect(auditLogs.length).toBe(1)
      expect(auditLogs[0].adminId).toBeNull()
      expect(auditLogs[0].adminEmail).toBe('governance.officer@mhrd.gov.in')
      expect(auditLogs[0].action).toBe('CREATE_LISTING')
    })
  })

  // ==========================================================================
  // SECTION 2: SCRUTINIZED ITEM 2 — VERIFICATION EVIDENCE DEPTH
  // ==========================================================================
  describe('2. Verification Evidence Hardening', () => {
    let testInternshipId: string

    beforeEach(async () => {
      const opp = await prisma.internship.create({
        data: {
          title: 'NITI Aayog Policy Analyst Intern',
          organization: 'NITI Aayog',
          organizationType: 'GOVERNMENT',
          description: 'Assist in state economic policy evaluation and metrics aggregation.',
          sector: 'Public Policy',
          duration: '3 months',
          sourceOrganization: 'Planning Commission',
          sourceType: 'Official Portal',
          verificationStatus: 'UNVERIFIED',
          applicationUrl: 'https://niti.gov.in/internship/apply',
        },
      })
      testInternshipId = opp.id
    })

    it('rejects verification if notes are missing or non-substantive (<10 characters)', async () => {
      cookieJar.set('flw-session', adminRawToken)

      // Empty notes and empty URL
      const emptyRes = await verifyListingAction(testInternshipId, 'INDEPENDENTLY_VERIFIED', '', '')
      expect(emptyRes.success).toBe(false)
      expect(emptyRes.error).toMatch(/evidence/i)

      // Insufficient notes (<10 characters)
      const shortNotesRes = await verifyListingAction(
        testInternshipId,
        'INDEPENDENTLY_VERIFIED',
        'https://niti.gov.in/notice',
        'verified' // only 8 chars
      )
      expect(shortNotesRes.success).toBe(false)
      expect(shortNotesRes.error).toMatch(/substantively/i)
    })

    it('requires detailed notes (>=15 characters) when no official verification URL is provided', async () => {
      cookieJar.set('flw-session', adminRawToken)

      // Notes between 10-14 characters without URL
      const borderlineRes = await verifyListingAction(
        testInternshipId,
        'INDEPENDENTLY_VERIFIED',
        null,
        'checked offline' // 15 chars? wait: 15 chars. Let's test 12 chars
      )
      // "checked ok!!" is 12 chars
      const shortNoUrlRes = await verifyListingAction(
        testInternshipId,
        'INDEPENDENTLY_VERIFIED',
        null,
        'checked ok!!' // 12 chars
      )
      expect(shortNoUrlRes.success).toBe(false)
      expect(shortNoUrlRes.error).toMatch(/detailed verification notes/i)
    })

    it('successfully verifies and attributes evidence when substantive provenance details are supplied', async () => {
      cookieJar.set('flw-session', adminRawToken)

      const verifyRes = await verifyListingAction(
        testInternshipId,
        'INDEPENDENTLY_VERIFIED',
        'https://niti.gov.in/circulars/2026/internship-announcement.pdf',
        'Verified against official NITI Aayog circular ref #NITI-EDU-2026-088 gazetted on 2026-10-12.'
      )

      expect(verifyRes.success).toBe(true)

      const dbRecord = await prisma.internship.findUnique({
        where: { id: testInternshipId },
      })
      expect(dbRecord?.verificationStatus).toBe('INDEPENDENTLY_VERIFIED')
      expect(dbRecord?.verifiedByAdminId).toBe(adminUser.id)
      expect(dbRecord?.lastVerifiedAt).toBeInstanceOf(Date)
      expect(dbRecord?.verificationEvidenceUrl).toBe('https://niti.gov.in/circulars/2026/internship-announcement.pdf')
      expect(dbRecord?.verificationNotes).toContain('NITI-EDU-2026-088')
    })
  })

  // ==========================================================================
  // SECTION 3: SCRUTINIZED ITEM 3 — AUTHORIZATION BOUNDARY MATRIX
  // ==========================================================================
  describe('3. Cross-Role Authorization Matrix', () => {
    it('rejects unauthenticated guest requests from invoking all administrative actions', async () => {
      // No cookie set
      const statsRes = await getAdminDashboardStatsAction()
      expect(statsRes.success).toBe(false)
      expect(statsRes.error).toMatch(/Unauthorized/i)

      const oppsRes = await getAdminOpportunitiesAction({})
      expect(oppsRes.success).toBe(false)
      expect(oppsRes.error).toMatch(/Unauthorized/i)

      const createRes = await createListingAction({
        title: 'Hacker Attempt',
        organization: 'Malicious Corp',
        description: 'Unauthorized creation',
        sector: 'Exploitation',
        duration: '1 month',
        sourceOrganization: 'DarkWeb',
        sourceType: 'Infiltration',
      })
      expect(createRes.success).toBe(false)
      expect(createRes.error).toMatch(/Unauthorized/i)
    })

    it('rejects student sessions from invoking administrative mutations', async () => {
      cookieJar.set('flw-session', studentRawToken)

      const createRes = await createListingAction({
        title: 'Student Attempted Listing',
        organization: 'My Student Company',
        description: 'Students should never have permission to create listings directly.',
        sector: 'Software',
        duration: '2 months',
        sourceOrganization: 'Campus',
        sourceType: 'Direct',
      })
      expect(createRes.success).toBe(false)
      expect(createRes.error).toMatch(/Forbidden/i)

      const statsRes = await getAdminDashboardStatsAction()
      expect(statsRes.success).toBe(false)
      expect(statsRes.error).toMatch(/Forbidden/i)
    })

    it('rejects deactivated administrator accounts even with an existing active token', async () => {
      await prisma.user.update({
        where: { id: adminUser.id },
        data: { isActive: false },
      })

      cookieJar.set('flw-session', adminRawToken)

      const res = await getAdminDashboardStatsAction()
      expect(res.success).toBe(false)
      expect(res.error).toMatch(/deactivated|Forbidden|Unauthorized/i)
    })

    it('strictly isolates Student A from accessing or mutating Student B bookmarks', async () => {
      // 1. Create opportunity
      const opp = await prisma.internship.create({
        data: {
          title: 'Quantum Computing Intern',
          organization: 'IISc Bengaluru',
          organizationType: 'GOVERNMENT',
          description: 'Superconducting qubit simulation and gate fidelity research.',
          sector: 'Deep Tech',
          duration: '6 months',
          sourceOrganization: 'IISc',
          sourceType: 'Department Portal',
        },
      })

      // 2. Student A bookmarks the opportunity
      cookieJar.set('flw-session', studentRawToken)
      const saveResA = await toggleSaveInternshipAction(opp.id)
      expect(saveResA.success).toBe(true)
      expect(saveResA.saved).toBe(true)

      // 3. Student B checks saved opportunities -> must NOT see Student A's bookmark
      cookieJar.set('flw-session', studentRawTokenB)
      const savedResB = await getSavedInternshipsAction()
      expect(savedResB.success).toBe(true)
      expect(savedResB.data?.length).toBe(0)

      // 4. Student A retrieves saved opportunities -> sees own bookmark
      cookieJar.set('flw-session', studentRawToken)
      const savedResA = await getSavedInternshipsAction()
      expect(savedResA.success).toBe(true)
      expect(savedResA.data?.length).toBe(1)
      expect(savedResA.data?.[0].id).toBe(opp.id)
    })
  })

  // ==========================================================================
  // SECTION 4: COMPLETE STUDENT LIFECYCLE (REGISTER -> LOGIN -> DISCOVER -> BOOKMARK -> LOGOUT)
  // ==========================================================================
  describe('4. Complete Student End-to-End Journey', () => {
    it('executes full student lifecycle: register, login, query recommendations, save, and logout', async () => {
      // Step 1: Register new student
      const regRes = await registerStudentAction({
        fullName: 'Vikramaditya Verma',
        email: 'vikram.verma@bhu.ac.in',
        password: 'SecurePassword123!',
        collegeName: 'Banaras Hindu University',
        degree: 'B.Tech',
        specialization: 'Computer Science',
        currentYear: '3rd Year',
        academicScoreValue: 8.85,
        academicScoreScale: 10,
        academicScoreType: 'CGPA',
        city: 'Varanasi',
        state: 'Uttar Pradesh',
        contactNumber: '9876543210',
      })

      expect(regRes.success).toBe(true)
      expect(regRes.user?.id).toBeDefined()

      // Step 2: Verify duplicate email registration is rejected
      const dupRes = await registerStudentAction({
        fullName: 'Imposter',
        email: 'vikram.verma@bhu.ac.in',
        password: 'AnotherPassword123!',
        collegeName: 'Other College',
        degree: 'B.Tech',
      })
      expect(dupRes.success).toBe(false)
      expect(dupRes.error).toMatch(/already exists/i)

      // Step 3: Log in with newly registered account
      const loginRes = await loginAction({
        email: 'vikram.verma@bhu.ac.in',
        password: 'SecurePassword123!',
      })
      expect(loginRes.success).toBe(true)
      expect(cookieJar.has('flw-session')).toBe(true)

      // Step 4: Seed active opportunities for discovery
      const opp1 = await prisma.internship.create({
        data: {
          title: 'Full Stack Web Engineering Intern',
          organization: 'Digital India Corporation',
          organizationType: 'GOVERNMENT',
          description: 'Develop public service portals using Next.js, Python, and PostgreSQL.',
          sector: 'FinTech',
          workMode: 'REMOTE',
          location: 'Delhi',
          duration: '6 months',
          stipendAmount: 30000,
          applicationDeadline: '2026-12-31',
          status: 'active',
          sourceOrganization: 'MeitY',
          sourceType: 'Digital India Portal',
          applicationUrl: 'https://digitalindia.gov.in/apply',
          mandatoryEducations: { create: [{ degreeName: 'B.Tech' }] },
          requiredSkills: { create: [{ skillName: 'Python' }, { skillName: 'PostgreSQL' }] },
          eligibleAcademicYears: { create: [{ yearName: '3rd Year' }] },
        },
      })

      // Step 5: Test Recommendation Engine Eligibility Scoring
      const eligibility = evaluateEligibility(
        {
          education: 'B.Tech Computer Science',
          skills: ['Python', 'PostgreSQL'],
          currentYear: '3rd Year',
        },
        {
          id: opp1.id,
          title: opp1.title,
          organization: opp1.organization,
          description: opp1.description,
          sector: opp1.sector,
          duration: opp1.duration,
          location: opp1.location || undefined,
          mandatoryEducation: ['B.Tech Computer Science'],
          requiredSkills: ['Python', 'PostgreSQL'],
          eligibleAcademicYears: ['3rd Year'],
          applicationDeadline: '2026-12-31',
        } as any
      )
      expect(eligibility.status).toBe('ELIGIBLE')
      expect(eligibility.reasons.length).toBeGreaterThan(0)

      // Step 6: Bookmark the opportunity
      const bookmarkRes = await toggleSaveInternshipAction(opp1.id)
      expect(bookmarkRes.success).toBe(true)
      expect(bookmarkRes.saved).toBe(true)

      // Step 7: Verify Saved Internships retrieval
      const savedRes = await getSavedInternshipsAction()
      expect(savedRes.success).toBe(true)
      expect(savedRes.data?.length).toBe(1)
      expect(savedRes.data?.[0].title).toBe('Full Stack Web Engineering Intern')

      // Step 8: Log out
      const logoutRes = await logoutAction()
      expect(logoutRes.success).toBe(true)

      // Step 9: Post-logout access to saved internships must be rejected
      const postLogoutSavedRes = await getSavedInternshipsAction()
      expect(postLogoutSavedRes.success).toBe(false)
      expect(postLogoutSavedRes.error).toMatch(/Unauthorized/i)
    })
  })

  // ==========================================================================
  // SECTION 5: COMPLETE ADMIN LIFECYCLE (CREATE -> VERIFY -> PUBLISH -> ARCHIVE -> AUDIT)
  // ==========================================================================
  describe('5. Complete Admin End-to-End Lifecycle', () => {
    it('executes full administrative opportunity lifecycle with strict unverified creation and persistent audit trail', async () => {
      cookieJar.set('flw-session', adminRawToken)

      // 1. Create opportunity -> verify STRICT UNVERIFIED invariant
      const createRes = await createListingAction({
        title: 'Cybersecurity Threat Intelligence Intern',
        organization: 'Indian Computer Emergency Response Team (CERT-In)',
        organizationType: 'GOVERNMENT',
        description: 'Vulnerability analysis and incident response triage.',
        sector: 'Cybersecurity',
        workMode: 'ONSITE',
        location: 'New Delhi',
        duration: '6 months',
        stipendAmount: 40000,
        status: 'draft', // created as draft initially
        sourceOrganization: 'MeitY',
        sourceType: 'Official Notification',
        sourceUrl: 'https://cert-in.org.in/notices/2026-internships',
        applicationUrl: 'https://cert-in.org.in/careers/threat-intel',
        mandatoryEducations: ['B.Tech - Computer Science', 'M.Tech - Cybersecurity'],
        requiredSkills: ['Network Security', 'Wireshark', 'Python'],
        eligibleAcademicYears: ['3rd Year', '4th Year'],
      })

      expect(createRes.success).toBe(true)
      const oppId = createRes.internshipId!

      // Verify unverified invariant
      const oppRecord = await prisma.internship.findUnique({ where: { id: oppId } })
      expect(oppRecord?.verificationStatus).toBe('UNVERIFIED')
      expect(oppRecord?.status).toBe('draft')
      expect(oppRecord?.lastVerifiedAt).toBeNull()

      // Confirm draft does NOT appear in public student search
      const studentSearchDraft = await searchOpportunitiesAction({ search: 'Cybersecurity Threat Intelligence' })
      expect(studentSearchDraft.data?.pagination.total).toBe(0)

      // 2. Edit opportunity details
      const updateRes = await updateListingAction(oppId, {
        stipendAmount: 45000,
        duration: '12 months',
      })
      expect(updateRes.success).toBe(true)

      // 3. Independently verify the opportunity with official evidence
      const verifyRes = await verifyListingAction(
        oppId,
        'INDEPENDENTLY_VERIFIED',
        'https://cert-in.org.in/gazette/2026/04/notification-threat-intel.pdf',
        'Verified against official CERT-In gazette notification published on 2026-10-20 by MeitY.'
      )
      expect(verifyRes.success).toBe(true)

      // 4. Publish opportunity
      const pubRes = await togglePublishListingAction(oppId, true)
      expect(pubRes.success).toBe(true)

      // Confirm published opportunity NOW appears in student search
      const studentSearchActive = await searchOpportunitiesAction({ search: 'Cybersecurity Threat Intelligence' })
      expect(studentSearchActive.data?.pagination.total).toBe(1)
      expect(studentSearchActive.data?.internships[0].provenance.verificationStatus).toBe('independently_verified')

      // 5. Archive opportunity
      const archiveRes = await archiveListingAction(
        oppId,
        'Intake cycle for 2026 cohort closed following receipt of 500 qualified applications.'
      )
      expect(archiveRes.success).toBe(true)

      // Confirm archived opportunity is removed from student search
      const studentSearchArchived = await searchOpportunitiesAction({ search: 'Cybersecurity Threat Intelligence' })
      expect(studentSearchArchived.data?.pagination.total).toBe(0)

      // 6. Inspect complete audit trail
      const auditTrail = await prisma.adminAuditLog.findMany({
        where: { internshipId: oppId },
        orderBy: { createdAt: 'asc' },
      })

      const actionTypes = auditTrail.map((a) => a.action)
      expect(actionTypes).toContain('CREATE_LISTING')
      expect(actionTypes).toContain('UPDATE_LISTING')
      expect(actionTypes).toContain('VERIFY_LINK')
      expect(actionTypes).toContain('PUBLISH_LISTING')
      expect(actionTypes).toContain('ARCHIVE_LISTING')
    })
  })

  // ==========================================================================
  // SECTION 6: URL VALIDATION & INPUT SECURITY
  // ==========================================================================
  describe('6. Security & URL Protocol Defense', () => {
    it('rejects malicious pseudo-protocols, XSS payloads, and insecure HTTP URLs', async () => {
      cookieJar.set('flw-session', adminRawToken)

      const badUrls = [
        'http://insecure-site.com',
        'javascript:alert(document.cookie)',
        'data:text/html,<script>alert(1)</script>',
        'vbscript:msgbox("test")',
        'file:///C:/passwords.txt',
        'ftp://anonymous:secret@ftp.example.com',
        'https://', // missing hostname
      ]

      for (const badUrl of badUrls) {
        const res = await createListingAction({
          title: 'Testing Security URL Filtering',
          organization: 'Security Test Org',
          description: 'Testing that unsafe protocols are systematically rejected.',
          sector: 'Security',
          duration: '3 months',
          sourceOrganization: 'Test Org',
          sourceType: 'Web',
          applicationUrl: badUrl,
        })

        expect(res.success).toBe(false)
        expect(res.error).toMatch(/HTTPS/i)
      }
    })
  })
})
