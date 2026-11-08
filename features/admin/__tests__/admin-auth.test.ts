import { describe, it, expect, beforeEach, vi } from 'vitest'
import { prisma } from '@/lib/db'
import { requireAdmin } from '../lib/guard'
import { recordAdminAuditLog } from '../lib/audit'
import { createListingAction, verifyListingAction, archiveListingAction } from '../actions'
import { bootstrapAdmin } from '@/scripts/bootstrap-admin'
import { registerStudentAction } from '@/features/authentication/actions/register'
import { createSession } from '@/features/authentication/lib/session'
import { hashPassword } from '@/features/authentication/lib/password'

// Mock next/headers
let mockCookieStore: Map<string, string> = new Map()

vi.mock('next/headers', () => ({
  cookies: () => ({
    get: (name: string) => {
      const val = mockCookieStore.get(name)
      return val ? { name, value: val } : undefined
    },
    set: (name: string, value: string) => {
      mockCookieStore.set(name, value)
    },
    delete: (name: string) => {
      mockCookieStore.delete(name)
    },
  }),
}))

describe('Phase 4: Administrator Authorization & Audit Logging', () => {
  beforeEach(async () => {
    mockCookieStore.clear()
    // Clean up test data
    await prisma.adminAuditLog.deleteMany()
    await prisma.session.deleteMany()
    await prisma.internshipMandatoryEducation.deleteMany()
    await prisma.internshipPreferredEducation.deleteMany()
    await prisma.internshipSkill.deleteMany()
    await prisma.internshipAcademicYear.deleteMany()
    await prisma.internship.deleteMany()
    await prisma.academicProfile.deleteMany()
    await prisma.studentProfile.deleteMany()
    await prisma.user.deleteMany()
  })

  it('rejects requireAdmin when no session is present', async () => {
    await expect(requireAdmin()).rejects.toThrow('Unauthorized: Authentication required')
  })

  it('rejects requireAdmin when user role is STUDENT', async () => {
    const studentUser = await prisma.user.create({
      data: {
        email: 'student@example.com',
        passwordHash: 'dummy',
        role: 'STUDENT',
      },
    })

    const { rawToken } = await createSession(studentUser.id)
    mockCookieStore.set('flw-session', rawToken)

    await expect(requireAdmin()).rejects.toThrow('Forbidden: Administrative privileges required')
  })

  it('rejects requireAdmin when admin user is deactivated (isActive = false)', async () => {
    const adminUser = await prisma.user.create({
      data: {
        email: 'admin.inactive@example.com',
        passwordHash: 'dummy',
        role: 'ADMIN',
        isActive: false,
      },
    })

    const { rawToken } = await createSession(adminUser.id)
    mockCookieStore.set('flw-session', rawToken)

    await expect(requireAdmin()).rejects.toThrow('Unauthorized: Authentication required')
  })

  it('succeeds for active ADMIN user', async () => {
    const adminUser = await prisma.user.create({
      data: {
        email: 'admin.active@example.com',
        passwordHash: 'dummy',
        role: 'ADMIN',
        isActive: true,
      },
    })

    const { rawToken } = await createSession(adminUser.id)
    mockCookieStore.set('flw-session', rawToken)

    const admin = await requireAdmin()
    expect(admin.id).toBe(adminUser.id)
    expect(admin.role).toBe('ADMIN')
  })

  it('blocks student session from invoking admin actions', async () => {
    const studentUser = await prisma.user.create({
      data: {
        email: 'attacker@example.com',
        passwordHash: 'dummy',
        role: 'STUDENT',
      },
    })

    const { rawToken } = await createSession(studentUser.id)
    mockCookieStore.set('flw-session', rawToken)

    const createRes = await createListingAction({
      title: 'Malicious Listing',
      organization: 'Hacker Corp',
      organizationType: 'CORPORATE',
      description: 'Test',
      sector: 'IT',
      workMode: 'REMOTE',
      duration: '3 months',
      sourceOrganization: 'Test',
      sourceType: 'API',
    })

    expect(createRes.success).toBe(false)
    expect(createRes.error).toContain('Forbidden: Administrative privileges required')

    const verifyRes = await verifyListingAction('non-existent', 'INDEPENDENTLY_VERIFIED')
    expect(verifyRes.success).toBe(false)
    expect(verifyRes.error).toContain('Forbidden: Administrative privileges required')
  })

  it('ensures public registration cannot assign ADMIN role', async () => {
    const res = await registerStudentAction({
      email: 'wantsadmin@example.com',
      password: 'SecurePassword123!',
      fullName: 'Sneaky User',
      degree: 'B.Tech',
      currentYear: '3rd Year',
      collegeName: 'IIT Delhi',
    })

    expect(res.success).toBe(true)

    const createdUser = await prisma.user.findUnique({
      where: { email: 'wantsadmin@example.com' },
    })

    expect(createdUser).not.toBeNull()
    expect(createdUser?.role).toBe('STUDENT')
  })

  it('creates listing, verifies status, and records audit logs', async () => {
    const adminUser = await prisma.user.create({
      data: {
        email: 'superadmin@example.com',
        passwordHash: 'dummy',
        role: 'ADMIN',
        isActive: true,
      },
    })

    const { rawToken } = await createSession(adminUser.id)
    mockCookieStore.set('flw-session', rawToken)

    const createRes = await createListingAction({
      title: 'Senior Software Engineer Intern',
      organization: 'Google DeepMind',
      organizationType: 'CORPORATE',
      description: 'Work on cutting-edge agentic models.',
      sector: 'Artificial Intelligence',
      workMode: 'HYBRID',
      location: 'Bengaluru',
      duration: '6 months',
      stipendAmount: 100000,
      stipendCurrency: 'INR',
      stipendPeriod: 'month',
      isPaid: true,
      sourceOrganization: 'DeepMind Careers',
      sourceType: 'CAREER_PORTAL',
      applicationUrl: 'https://careers.google.com/jobs/results/12345',
      verificationStatus: 'UNVERIFIED',
      requiredSkills: ['Python', 'TypeScript', 'Machine Learning'],
      eligibleAcademicYears: ['3rd Year', '4th Year'],
    })

    expect(createRes.success).toBe(true)
    expect(createRes.internshipId).toBeDefined()

    const internshipId = createRes.internshipId!

    // Verify relations were created
    const createdInternship = await prisma.internship.findUnique({
      where: { id: internshipId },
      include: { requiredSkills: true, eligibleAcademicYears: true },
    })
    expect(createdInternship?.requiredSkills.length).toBe(3)
    expect(createdInternship?.eligibleAcademicYears.length).toBe(2)

    // Verify link status
    const verifyRes = await verifyListingAction(
      internshipId,
      'INDEPENDENTLY_VERIFIED',
      'https://deepmind.google/careers/proof',
      'Confirmed official posting'
    )
    expect(verifyRes.success).toBe(true)

    const updatedInternship = await prisma.internship.findUnique({
      where: { id: internshipId },
    })
    expect(updatedInternship?.verificationStatus).toBe('INDEPENDENTLY_VERIFIED')
    expect(updatedInternship?.verifiedByAdminId).toBe(adminUser.id)

    // Check audit logs
    const auditLogs = await prisma.adminAuditLog.findMany({
      where: { internshipId },
      orderBy: { createdAt: 'asc' },
    })

    expect(auditLogs.length).toBe(2)
    expect(auditLogs[0].action).toBe('CREATE_LISTING')
    expect(auditLogs[0].adminEmail).toBe('superadmin@example.com')
    expect(auditLogs[1].action).toBe('VERIFY_LINK')
    expect(auditLogs[1].details).toContain('INDEPENDENTLY_VERIFIED')
  })

  it('preserves audit logs with adminId null when admin user is deleted (onDelete: SetNull)', async () => {
    const adminUser = await prisma.user.create({
      data: {
        email: 'temporaryadmin@example.com',
        passwordHash: 'dummy',
        role: 'ADMIN',
        isActive: true,
      },
    })

    await recordAdminAuditLog({
      admin: adminUser,
      action: 'ARCHIVE_LISTING',
      details: { reason: 'Decommissioned listing' },
    })

    const initialLog = await prisma.adminAuditLog.findFirst({
      where: { adminEmail: 'temporaryadmin@example.com' },
    })
    expect(initialLog?.adminId).toBe(adminUser.id)

    // Delete the admin user
    await prisma.user.delete({
      where: { id: adminUser.id },
    })

    const preservedLog = await prisma.adminAuditLog.findFirst({
      where: { adminEmail: 'temporaryadmin@example.com' },
    })
    expect(preservedLog).not.toBeNull()
    expect(preservedLog?.adminId).toBeNull()
    expect(preservedLog?.adminEmail).toBe('temporaryadmin@example.com')
    expect(preservedLog?.adminRole).toBe('ADMIN')
  })

  it('provisions admin idempotently via bootstrapAdmin', async () => {
    const email = 'ops-lead@platform.internal'
    const password = 'SuperSecretMasterPassword2026!'

    // First run creates admin
    const admin1 = await bootstrapAdmin(email, password)
    expect(admin1.email).toBe(email)
    expect(admin1.role).toBe('ADMIN')

    // Second run is idempotent
    const admin2 = await bootstrapAdmin(email, password)
    expect(admin2.id).toBe(admin1.id)
    expect(admin2.role).toBe('ADMIN')

    // Weak password rejected
    await expect(bootstrapAdmin('bad@example.com', 'short')).rejects.toThrow(
      'Password policy violated'
    )
  })
})
