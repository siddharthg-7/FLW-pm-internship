import { describe, it, expect, beforeEach, vi } from 'vitest'
import { prisma } from '@/lib/db'
import {
  buildInternshipWhereClause,
  getDatabaseInternshipById,
} from '@/features/internships/services/internship-service'
import {
  applyForAdminAction,
  reviewAdminApplicationAction,
  assignAdminPermissionsAction,
  setAdminSuspensionAction,
  promoteUserRoleAction,
} from '@/features/admin/actions/super-admin'
import {
  importInternshipDatasetAction,
  reviewDatasetImportAction,
} from '@/features/admin/actions/bulk-import'
import {
  trackExternalApplicationAction,
  getStudentApplicationActivityAction,
} from '@/features/student/actions/activity'

let mockSessionUserId: string | null = null

vi.mock('@/features/authentication/lib/session', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/features/authentication/lib/session')>()
  return {
    ...actual,
    getSession: vi.fn(async () => {
      if (!mockSessionUserId) return null
      const user = await prisma.user.findUnique({ where: { id: mockSessionUserId } })
      if (!user) return null
      return {
        id: 'mock-session-id',
        userId: user.id,
        expiresAt: new Date(Date.now() + 3600 * 1000),
        user,
      }
    }),
  }
})

describe('Phase 6: Three-Tier RBAC, Super Admin Governance, Bulk Import & Bug Fixes', () => {
  let superAdminId: string
  let studentUserId: string
  let studentProfileId: string

  beforeEach(async () => {
    const suffix = Date.now() + '-' + Math.floor(Math.random() * 10000)

    const sa = await prisma.user.create({
      data: {
        email: `superadmin-${suffix}@gov.in`,
        passwordHash: 'hash',
        role: 'SUPER_ADMIN',
        isActive: true,
      },
    })
    superAdminId = sa.id

    const st = await prisma.user.create({
      data: {
        email: `student-${suffix}@example.com`,
        passwordHash: 'hash',
        role: 'STUDENT',
        isActive: true,
        studentProfile: {
          create: {
            fullName: 'Ramesh Shinde',
          },
        },
      },
      include: { studentProfile: true },
    })
    studentUserId = st.id
    studentProfileId = st.studentProfile!.id
    mockSessionUserId = null
  })

  it('1. Query builder isolates search OR and activeOnly OR into separate AND clauses', () => {
    const where = buildInternshipWhereClause({ search: 'Tata', activeOnly: true })
    expect(where.OR).toBeUndefined()
    expect(Array.isArray(where.AND)).toBe(true)
    expect(where.AND).toHaveLength(2)
  })

  it('2. Blocks unpublished (draft/rejected) internships from public getDatabaseInternshipById', async () => {
    const draft = await prisma.internship.create({
      data: {
        title: 'Secret Draft Internship',
        organization: 'Test Corp',
        description: 'Draft description text',
        sector: 'IT',
        duration: '6 months',
        status: 'draft',
        sourceOrganization: 'Test Corp',
        sourceType: 'official_organization',
      },
    })

    const publicView = await getDatabaseInternshipById(draft.id)
    expect(publicView).toBeNull()

    const adminView = await getDatabaseInternshipById(draft.id, { includeUnpublished: true })
    expect(adminView).not.toBeNull()
    expect(adminView?.title).toBe('Secret Draft Internship')
  })

  it('3. Enforces 3-tier Admin Application -> Super Admin Approval -> Granular Permissions -> Suspension', async () => {
    // Student applies for Admin access
    mockSessionUserId = studentUserId
    const applyRes = await applyForAdminAction({
      organization: 'Maharashtra Skill Directorate',
      designation: 'Regional Coordinator',
      justification: 'Managing verified polytechnic internship placements in Pune cluster.',
    })
    expect(applyRes.success).toBe(true)

    // Student cannot approve their own application
    const selfApprove = await reviewAdminApplicationAction(applyRes.applicationId!, 'APPROVED')
    expect(selfApprove.success).toBe(false)
    expect(selfApprove.error).toContain('Forbidden')

    // Super Admin approves with ONLY JOB_CREATE (no JOB_BULK_IMPORT)
    mockSessionUserId = superAdminId
    const approveRes = await reviewAdminApplicationAction(
      applyRes.applicationId!,
      'APPROVED',
      ['JOB_CREATE', 'JOB_EDIT_OWN'],
      'Verified regional coordinator credentials.'
    )
    expect(approveRes.success).toBe(true)

    // Newly approved Admin tries bulk import without JOB_BULK_IMPORT -> blocked
    mockSessionUserId = studentUserId
    const deniedBulk = await importInternshipDatasetAction({
      fileName: 'batch.csv',
      csvContent: 'title,organization,sector,duration\nRole A,Org A,IT,6m',
    })
    expect(deniedBulk.success).toBe(false)
    expect(deniedBulk.error).toContain('JOB_BULK_IMPORT')

    // Admin tries self-escalation to SUPER_ADMIN -> blocked
    const selfEscalate = await promoteUserRoleAction(studentUserId, 'SUPER_ADMIN')
    expect(selfEscalate.success).toBe(false)
    expect(selfEscalate.error).toContain('Forbidden')

    // Super Admin grants JOB_BULK_IMPORT, then suspends Admin & verifies session revocation
    mockSessionUserId = superAdminId
    await assignAdminPermissionsAction(studentUserId, ['JOB_CREATE', 'JOB_BULK_IMPORT'])

    await prisma.session.create({
      data: {
        sessionTokenHash: 'hash-' + Date.now(),
        userId: studentUserId,
        expiresAt: new Date(Date.now() + 3600000),
      },
    })

    const suspendRes = await setAdminSuspensionAction(studentUserId, true, 'Policy review')
    expect(suspendRes.success).toBe(true)

    const remainingSessions = await prisma.session.count({ where: { userId: studentUserId } })
    expect(remainingSessions).toBe(0)
  })

  it('4. Protects the last active SUPER_ADMIN from suspension or demotion', async () => {
    // Ensure only 1 active SUPER_ADMIN exists for this test assertion
    await prisma.user.deleteMany({
      where: { role: 'SUPER_ADMIN', id: { not: superAdminId } },
    })

    mockSessionUserId = superAdminId
    const suspendLast = await setAdminSuspensionAction(superAdminId, true, 'Accident')
    expect(suspendLast.success).toBe(false)
    expect(suspendLast.error).toContain('last active Super Admin')

    const demoteLast = await promoteUserRoleAction(superAdminId, 'ADMIN')
    expect(demoteLast.success).toBe(false)
    expect(demoteLast.error).toContain('last active Super Admin')
  })

  it('5. Bulk CSV pipeline validates, detects duplicates, stages as draft, and supports Super Admin approval', async () => {
    mockSessionUserId = superAdminId
    const suffix = Date.now()
    const csv = [
      'title,organization,sector,duration,applicationUrl,applicationDeadline,stipend',
      `CNC Machinist ${suffix},Tata Motors,Manufacturing,12 months,https://pminternship.mca.gov.in/apply,2027-06-30,5000`,
      `CNC Machinist ${suffix},Tata Motors,Manufacturing,12 months,https://pminternship.mca.gov.in/apply,2027-06-30,5000`, // Duplicate row
      `Unsafe URL Role ${suffix},Bad Corp,IT,6 months,http://insecure.example.com,2027-06-30,5000`, // Invalid HTTP URL
      `Bad Date Role ${suffix},Date Corp,IT,6 months,https://pminternship.mca.gov.in/ok,not-a-date,5000`, // Invalid date
    ].join('\n')

    const res = await importInternshipDatasetAction({
      fileName: `import-${suffix}.csv`,
      csvContent: csv,
    })

    expect(res.success).toBe(true)
    expect(res.status).toBe('PENDING_REVIEW')
    expect(res.totalRecords).toBe(4)
    expect(res.successRecords).toBe(1)
    expect(res.duplicateRecords).toBe(1)
    expect(res.failedRecords).toBe(2)

    // Re-uploading exact same file is rejected as idempotent duplicate
    const dupUpload = await importInternshipDatasetAction({
      fileName: `import-${suffix}-copy.csv`,
      csvContent: csv,
    })
    expect(dupUpload.success).toBe(false)
    expect(dupUpload.error).toContain('Duplicate dataset upload')

    // Staged internship is draft & hidden from public until Super Admin approves batch
    const row = await prisma.datasetImportRow.findFirst({
      where: { importId: res.importId!, status: 'IMPORTED' },
    })
    expect(await getDatabaseInternshipById(row!.internshipId!)).toBeNull()

    const approveBatch = await reviewDatasetImportAction(res.importId!, 'APPROVED')
    expect(approveBatch.success).toBe(true)
    expect(await getDatabaseInternshipById(row!.internshipId!)).not.toBeNull()
  })

  it('6. Preserves student ApplicationActivity snapshot even after internship deletion', async () => {
    const job = await prisma.internship.create({
      data: {
        title: 'Automotive Telemetry Intern',
        organization: 'Maruti Suzuki',
        description: 'Shopfloor telemetry',
        sector: 'Automotive',
        duration: '12 months',
        status: 'active',
        applicationUrl: 'https://pminternship.mca.gov.in/maruti',
        sourceOrganization: 'Maruti Suzuki',
        sourceType: 'official_organization',
      },
    })

    mockSessionUserId = studentUserId
    const trackRes = await trackExternalApplicationAction(job.id)
    expect(trackRes.success).toBe(true)

    // Delete the internship completely
    await prisma.internship.delete({ where: { id: job.id } })

    const historyRes = await getStudentApplicationActivityAction()
    expect(historyRes.success).toBe(true)
    expect(historyRes.activities).toHaveLength(1)
    expect(historyRes.activities![0].internshipId).toBeNull()
    expect(historyRes.activities![0].snapshotTitle).toBe('Automotive Telemetry Intern')
    expect(historyRes.activities![0].snapshotOrganization).toBe('Maruti Suzuki')
  })
})
