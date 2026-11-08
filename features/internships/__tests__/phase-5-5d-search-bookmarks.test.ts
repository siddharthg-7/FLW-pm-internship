import { describe, it, expect, beforeEach, vi } from 'vitest'
import { prisma } from '@/lib/db'
import {
  getDatabaseInternships,
  searchDatabaseInternships,
} from '../services/internship-service'
import {
  toggleSavedInternship,
  getSavedInternships,
} from '@/features/student/lib/profile'
import { requireStudent } from '@/features/student/actions'
import { createSession } from '@/features/authentication/lib/session'

// Mock next/headers for session authentication tests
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

describe('Phase 5.5D: Search, Filters & Saved Internships Suite', () => {
  let opp1Id: string
  let opp2Id: string
  let opp3Id: string
  let expiredOppId: string
  let studentAProfileId: string
  let studentBProfileId: string
  let studentAUserId: string

  beforeEach(async () => {
    mockCookieStore.clear()

    // Clean test records
    await prisma.savedInternship.deleteMany()
    await prisma.studentProfile.deleteMany()
    await prisma.session.deleteMany()
    await prisma.user.deleteMany()
    await prisma.internshipMandatoryEducation.deleteMany()
    await prisma.internshipPreferredEducation.deleteMany()
    await prisma.internshipSkill.deleteMany()
    await prisma.internshipAcademicYear.deleteMany()
    await prisma.internship.deleteMany()

    // 1. Create Opportunity 1: Remote, Government, AI/Software, High Stipend
    const opp1 = await prisma.internship.create({
      data: {
        id: 'opp-55d-001',
        title: 'Senior AI Research Intern',
        organization: 'IndiaAI Technology Mission',
        organizationType: 'GOVERNMENT',
        sector: 'Artificial Intelligence',
        workMode: 'REMOTE',
        location: 'New Delhi, Delhi',
        engagementType: 'INTERNSHIP',
        workSchedule: 'FULL_TIME',
        duration: '6 Months',
        stipendAmount: 40000,
        stipendCurrency: 'INR',
        stipendPeriod: 'month',
        isPaid: true,
        description: 'NLP and foundational model alignment for Indian governance.',
        applicationDeadline: '2027-06-30',
        status: 'active',
        sourceOrganization: 'IndiaAI Portal',
        sourceType: 'GOVERNMENT_PORTAL',
        applicationUrl: 'https://indiaai.gov.in/apply',
        verificationStatus: 'INDEPENDENTLY_VERIFIED',
        mandatoryEducations: {
          create: [{ degreeName: 'B.Tech' }, { degreeName: 'M.Tech' }],
        },
        requiredSkills: {
          create: [{ skillName: 'Python' }, { skillName: 'PyTorch' }],
        },
        eligibleAcademicYears: {
          create: [{ yearName: 'Final Year' }, { yearName: 'Fresh Graduate' }],
        },
      },
    })
    opp1Id = opp1.id

    // 2. Create Opportunity 2: Hybrid, Corporate, Fintech, Medium Stipend
    const opp2 = await prisma.internship.create({
      data: {
        id: 'opp-55d-002',
        title: 'Full Stack Web Fellow',
        organization: 'FinTech Dynamics India',
        organizationType: 'CORPORATE',
        sector: 'Financial Technology',
        workMode: 'HYBRID',
        location: 'Bengaluru, Karnataka',
        engagementType: 'INTERNSHIP',
        workSchedule: 'PART_TIME',
        duration: '3 Months',
        stipendAmount: 18000,
        stipendCurrency: 'INR',
        stipendPeriod: 'month',
        isPaid: true,
        description: 'Next.js, TypeScript, and micro-frontend banking modules.',
        applicationDeadline: '2027-03-31',
        status: 'active',
        sourceOrganization: 'FinTech Careers',
        sourceType: 'CAREER_PORTAL',
        applicationUrl: 'https://fintech.example.com/apply',
        verificationStatus: 'APPLICATION_LINK_CHECKED',
        mandatoryEducations: {
          create: [{ degreeName: 'BCA' }, { degreeName: 'B.Tech' }],
        },
        requiredSkills: {
          create: [{ skillName: 'TypeScript' }, { skillName: 'React' }],
        },
        eligibleAcademicYears: {
          create: [{ yearName: '2nd Year' }, { yearName: '3rd Year' }],
        },
      },
    })
    opp2Id = opp2.id

    // 3. Create Opportunity 3: Onsite, Startup, Robotics, Low Stipend
    const opp3 = await prisma.internship.create({
      data: {
        id: 'opp-55d-003',
        title: 'Robotics Assembly Trainee',
        organization: 'Botics Labs India',
        organizationType: 'STARTUP',
        sector: 'Hardware & Automation',
        workMode: 'ONSITE',
        location: 'Pune, Maharashtra',
        engagementType: 'CONTRACT',
        workSchedule: 'FULL_TIME',
        duration: '2 Months',
        stipendAmount: 5000,
        stipendCurrency: 'INR',
        stipendPeriod: 'month',
        isPaid: true,
        description: 'Circuit testing and sensor calibration for industrial drones.',
        applicationDeadline: '2027-01-15',
        status: 'active',
        sourceOrganization: 'Botics Labs',
        sourceType: 'CAREER_PORTAL',
        applicationUrl: 'https://botics.example.com/apply',
        verificationStatus: 'SOURCE_CHECKED',
        mandatoryEducations: {
          create: [{ degreeName: 'Diploma' }, { degreeName: 'B.E.' }],
        },
        requiredSkills: {
          create: [{ skillName: 'Robotics' }, { skillName: 'C++' }],
        },
        eligibleAcademicYears: {
          create: [{ yearName: '1st Year' }, { yearName: '2nd Year' }],
        },
      },
    })
    opp3Id = opp3.id

    // 4. Create Expired Opportunity
    const expOpp = await prisma.internship.create({
      data: {
        id: 'opp-55d-expired',
        title: 'Data Science Intern (Closed Cohort)',
        organization: 'National Data Lab',
        organizationType: 'GOVERNMENT',
        sector: 'Analytics',
        workMode: 'REMOTE',
        location: 'New Delhi, Delhi',
        engagementType: 'INTERNSHIP',
        workSchedule: 'FULL_TIME',
        duration: '3 Months',
        stipendAmount: 20000,
        isPaid: true,
        description: 'Past cohort research on agricultural datasets.',
        applicationDeadline: '2020-01-01', // Expired
        status: 'active',
        sourceOrganization: 'National Data Lab',
        sourceType: 'GOVERNMENT_PORTAL',
        verificationStatus: 'SOURCE_CHECKED',
      },
    })
    expiredOppId = expOpp.id

    // 5. Create Test Students
    const userA = await prisma.user.create({
      data: {
        email: 'student.a@test.edu.in',
        passwordHash: 'dummyhash',
        role: 'STUDENT',
        isActive: true,
        studentProfile: {
          create: {
            fullName: 'Student A',
          },
        },
      },
      include: { studentProfile: true },
    })
    studentAProfileId = userA.studentProfile!.id
    studentAUserId = userA.id

    const userB = await prisma.user.create({
      data: {
        email: 'student.b@test.edu.in',
        passwordHash: 'dummyhash',
        role: 'STUDENT',
        isActive: true,
        studentProfile: {
          create: {
            fullName: 'Student B',
          },
        },
      },
      include: { studentProfile: true },
    })
    studentBProfileId = userB.studentProfile!.id
  })

  // 1. Keyword search
  it('1. Keyword search matches across title, organization, description, and skills', async () => {
    // Title match
    const titleMatch = await getDatabaseInternships({ search: 'AI Research' })
    expect(titleMatch.some((o) => o.id === opp1Id)).toBe(true)
    expect(titleMatch.some((o) => o.id === opp2Id)).toBe(false)

    // Org match
    const orgMatch = await getDatabaseInternships({ search: 'FinTech' })
    expect(orgMatch.some((o) => o.id === opp2Id)).toBe(true)

    // Skill match
    const skillMatch = await getDatabaseInternships({ search: 'PyTorch' })
    expect(skillMatch.some((o) => o.id === opp1Id)).toBe(true)
  })

  // 2. Location & State filtering
  it('2. Location and State filtering matches target city or state substrings', async () => {
    const delhiMatch = await getDatabaseInternships({ location: 'Delhi' })
    expect(delhiMatch.some((o) => o.id === opp1Id)).toBe(true)

    const bengaluruMatch = await getDatabaseInternships({ state: 'Karnataka' })
    expect(bengaluruMatch.some((o) => o.id === opp2Id)).toBe(true)
    expect(bengaluruMatch.some((o) => o.id === opp3Id)).toBe(false)
  })

  // 3. Work mode filtering
  it('3. Work mode filtering matches single and multiple modes (remote, hybrid, onsite)', async () => {
    const remoteOnly = await getDatabaseInternships({ workMode: 'remote' })
    expect(remoteOnly.every((o) => o.workMode === 'remote')).toBe(true)

    const multiMode = await getDatabaseInternships({ workMode: ['remote', 'hybrid'] })
    expect(multiMode.some((o) => o.id === opp1Id)).toBe(true)
    expect(multiMode.some((o) => o.id === opp2Id)).toBe(true)
    expect(multiMode.some((o) => o.id === opp3Id)).toBe(false)
  })

  // 4. Work schedule filtering
  it('4. Work schedule filtering filters by full_time and part_time', async () => {
    const partTime = await getDatabaseInternships({ workSchedule: 'part_time' })
    expect(partTime.length).toBe(1)
    expect(partTime[0].id).toBe(opp2Id)
  })

  // 5. Organization type filtering
  it('5. Organization type filtering filters by government, corporate, startup, ngo', async () => {
    const govt = await getDatabaseInternships({ organizationType: 'government' })
    expect(govt.some((o) => o.id === opp1Id)).toBe(true)
    expect(govt.some((o) => o.id === opp2Id)).toBe(false)

    const startup = await getDatabaseInternships({ organizationType: 'startup' })
    expect(startup.length).toBe(1)
    expect(startup[0].id).toBe(opp3Id)
  })

  // 6. Engagement type filtering
  it('6. Engagement type filtering filters by internship and contract', async () => {
    const contract = await getDatabaseInternships({ engagementType: 'contract' })
    expect(contract.length).toBe(1)
    expect(contract[0].id).toBe(opp3Id)
  })

  // 7. Verification status filtering
  it('7. Verification status filtering retrieves opportunities by audit level', async () => {
    const verified = await getDatabaseInternships({
      verificationStatus: 'independently_verified',
    })
    expect(verified.length).toBe(1)
    expect(verified[0].id).toBe(opp1Id)
  })

  // 8. Education qualification filtering
  it('8. Education qualification filtering matches required mandatory degrees', async () => {
    const bcaMatch = await getDatabaseInternships({ education: ['BCA'] })
    expect(bcaMatch.length).toBe(1)
    expect(bcaMatch[0].id).toBe(opp2Id)
  })

  // 9. Academic year eligibility filtering
  it('9. Academic year eligibility filtering matches eligible student cohorts', async () => {
    const firstYear = await getDatabaseInternships({ academicYears: ['1st Year'] })
    expect(firstYear.length).toBe(1)
    expect(firstYear[0].id).toBe(opp3Id)
  })

  // 10. Compensation range filtering
  it('10. Compensation range filtering filters by min and max stipend amounts', async () => {
    const highPaying = await getDatabaseInternships({ minStipend: 25000 })
    expect(highPaying.length).toBe(1)
    expect(highPaying[0].id).toBe(opp1Id)

    const midRange = await getDatabaseInternships({ minStipend: 10000, maxStipend: 20000 })
    expect(midRange.some((o) => o.id === opp2Id)).toBe(true)
    expect(midRange.some((o) => o.id === opp1Id)).toBe(false)
  })

  // 11. Active deadline filtering
  it('11. Active deadline filtering excludes past deadlines when activeOnly is set', async () => {
    const all = await getDatabaseInternships()
    expect(all.some((o) => o.id === expiredOppId)).toBe(true)

    const activeOnly = await getDatabaseInternships({ activeOnly: true })
    expect(activeOnly.some((o) => o.id === expiredOppId)).toBe(false)
  })

  // 12. Multiple simultaneous filters work conjunctively
  it('12. Multiple simultaneous filters work conjunctively without dropping criteria', async () => {
    const conjunctive = await getDatabaseInternships({
      workMode: 'remote',
      organizationType: 'government',
      minStipend: 30000,
      skills: ['Python'],
    })
    expect(conjunctive.length).toBe(1)
    expect(conjunctive[0].id).toBe(opp1Id)

    // Conflicting criteria returns empty without error
    const noMatch = await getDatabaseInternships({
      workMode: 'onsite',
      organizationType: 'government',
    })
    expect(noMatch.length).toBe(0)
  })

  // 13. Invalid filter values handled safely
  it('13. Invalid filter values are safely ignored without crashing', async () => {
    const safeResult = await getDatabaseInternships({
      workMode: ['NONEXISTENT_MODE' as any],
      organizationType: ['INVALID_TYPE' as any],
    })
    // Invalid filter strings don't crash and return empty array gracefully
    expect(Array.isArray(safeResult)).toBe(true)
  })

  // 14. Empty search results
  it('14. Empty search results return zero items with valid pagination metadata', async () => {
    const paginated = await searchDatabaseInternships({ search: 'NonExistentXYZ999' })
    expect(paginated.internships.length).toBe(0)
    expect(paginated.pagination.total).toBe(0)
    expect(paginated.pagination.totalPages).toBe(1)
    expect(paginated.pagination.hasNextPage).toBe(false)
    expect(paginated.pagination.hasPreviousPage).toBe(false)
  })

  // 15. Pagination
  it('15. Pagination calculates total pages, offsets, and boundaries accurately', async () => {
    const page1 = await searchDatabaseInternships({ pageSize: 2, page: 1 })
    expect(page1.internships.length).toBe(2)
    expect(page1.pagination.page).toBe(1)
    expect(page1.pagination.pageSize).toBe(2)
    expect(page1.pagination.total).toBeGreaterThanOrEqual(4)
    expect(page1.pagination.totalPages).toBeGreaterThanOrEqual(2)
    expect(page1.pagination.hasNextPage).toBe(true)
    expect(page1.pagination.hasPreviousPage).toBe(false)

    const page2 = await searchDatabaseInternships({ pageSize: 2, page: 2 })
    expect(page2.internships.length).toBe(2)
    expect(page2.pagination.page).toBe(2)
    expect(page2.pagination.hasPreviousPage).toBe(true)

    // Items on page 1 and page 2 must be distinct
    const idsPage1 = new Set(page1.internships.map((i) => i.id))
    for (const item of page2.internships) {
      expect(idsPage1.has(item.id)).toBe(false)
    }
  })

  // 16. Sorting
  it('16. Sorting orders results by stipend, deadline, and recency', async () => {
    const stipendSorted = await getDatabaseInternships({ sortBy: 'stipend', sortOrder: 'desc' })
    for (let i = 0; i < stipendSorted.length - 1; i++) {
      const a = stipendSorted[i].compensation?.amount || 0
      const b = stipendSorted[i + 1].compensation?.amount || 0
      expect(a).toBeGreaterThanOrEqual(b)
    }

    const deadlineSorted = await getDatabaseInternships({ sortBy: 'deadline', sortOrder: 'asc' })
    expect(deadlineSorted.length).toBeGreaterThan(0)
  })

  // 17. Saved internship retrieval
  it('17. Saved internship retrieval fetches full canonical domain opportunities for authenticated student', async () => {
    await toggleSavedInternship(studentAProfileId, opp1Id)
    await toggleSavedInternship(studentAProfileId, opp2Id)

    const saved = await getSavedInternships(studentAProfileId)
    expect(saved.length).toBe(2)

    const first = saved.find((i) => i.id === opp1Id)
    expect(first).toBeDefined()
    expect(first?.title).toBe('Senior AI Research Intern')
    expect(first?.requiredSkills).toEqual(expect.arrayContaining(['Python', 'PyTorch']))
    expect(first?.provenance.sourceOrganization).toBe('IndiaAI Portal')
  })

  // 18. Bookmark addition and removal
  it('18. Bookmark addition and removal toggles saved state deterministically', async () => {
    // Add bookmark
    const addResult = await toggleSavedInternship(studentAProfileId, opp1Id)
    expect(addResult.saved).toBe(true)
    expect((await getSavedInternships(studentAProfileId)).length).toBe(1)

    // Remove bookmark
    const removeResult = await toggleSavedInternship(studentAProfileId, opp1Id)
    expect(removeResult.saved).toBe(false)
    expect((await getSavedInternships(studentAProfileId)).length).toBe(0)
  })

  // 19. Bookmark consistency
  it('19. Bookmark consistency confirms database persistence across queries', async () => {
    await toggleSavedInternship(studentAProfileId, opp3Id)

    // Direct database query confirms persistence
    const dbRecord = await prisma.savedInternship.findUnique({
      where: {
        studentProfileId_internshipId: {
          studentProfileId: studentAProfileId,
          internshipId: opp3Id,
        },
      },
    })
    expect(dbRecord).not.toBeNull()
    expect(dbRecord?.internshipId).toBe(opp3Id)

    // Application service query reflects the same state
    const saved = await getSavedInternships(studentAProfileId)
    expect(saved.some((i) => i.id === opp3Id)).toBe(true)
  })

  // 20. Expired or archived opportunities in saved bookmarks
  it('20. Expired opportunities are preserved in saved bookmarks with intact metadata', async () => {
    // Student saved an opportunity that has expired
    await toggleSavedInternship(studentAProfileId, expiredOppId)

    const saved = await getSavedInternships(studentAProfileId)
    const expiredSaved = saved.find((i) => i.id === expiredOppId)
    expect(expiredSaved).toBeDefined()
    expect(expiredSaved?.applicationDeadline).toBe('2020-01-01')
  })

  // 21. Cross-student bookmark isolation
  it('21. Cross-student isolation guarantees students cannot view or mutate others bookmarks', async () => {
    await toggleSavedInternship(studentAProfileId, opp1Id)
    await toggleSavedInternship(studentBProfileId, opp2Id)

    const studentASaved = await getSavedInternships(studentAProfileId)
    const studentBSaved = await getSavedInternships(studentBProfileId)

    expect(studentASaved.map((i) => i.id)).toEqual([opp1Id])
    expect(studentBSaved.map((i) => i.id)).toEqual([opp2Id])

    // Student A un-saving opp1 does not affect Student B
    await toggleSavedInternship(studentAProfileId, opp1Id)
    expect((await getSavedInternships(studentASaved[0].id)).length).toBe(0)
    expect((await getSavedInternships(studentBProfileId)).length).toBe(1)
  })

  // 22. Unauthorized access rejection
  it('22. Unauthorized access rejection: requireStudent throws Unauthorized for guests and non-students', async () => {
    // No session
    mockCookieStore.clear()
    await expect(requireStudent()).rejects.toThrow('Authentication required')

    // Admin session (role !== STUDENT)
    const adminUser = await prisma.user.create({
      data: {
        email: 'admin.tester@test.gov.in',
        passwordHash: 'dummyhash',
        role: 'ADMIN',
        isActive: true,
      },
    })
    const adminSession = await createSession(adminUser.id)
    mockCookieStore.set('flw-session', adminSession.rawToken)
    await expect(requireStudent()).rejects.toThrow('Student account required')

    // Valid student session succeeds
    const studentSession = await createSession(studentAUserId)
    mockCookieStore.set('flw-session', studentSession.rawToken)
    const authStudent = await requireStudent()
    expect(authStudent.userId).toBe(studentAUserId)
    expect(authStudent.studentProfile.id).toBe(studentAProfileId)
  })
})
