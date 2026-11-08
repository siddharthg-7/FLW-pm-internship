import { describe, it, expect, beforeEach } from 'vitest'
import { NextRequest } from 'next/server'
import { prisma } from '@/lib/db'
import {
  getDatabaseInternships,
  getDatabaseInternshipById,
  getDatabaseScoredRecommendations,
} from '../services/internship-service'
import { isSafeHttpsUrl } from '../utils/url'
import { toggleSavedInternship } from '@/features/student/lib/profile'
import { GET as getInstitutionsApi } from '@/app/api/institutions/route'
import type { StudentRecommendationProfile } from '@/features/recommendations/types'

describe('Phase 5.5C: Internship Discovery & Database Integration Suite', () => {
  let testInternship1Id: string
  let testInternship2Id: string
  let expiredInternshipId: string
  let studentAId: string
  let studentBId: string

  beforeEach(async () => {
    // Clean up test data
    await prisma.savedInternship.deleteMany()
    await prisma.studentProfile.deleteMany()
    await prisma.user.deleteMany()
    await prisma.internshipMandatoryEducation.deleteMany()
    await prisma.internshipPreferredEducation.deleteMany()
    await prisma.internshipSkill.deleteMany()
    await prisma.internshipAcademicYear.deleteMany()
    await prisma.internship.deleteMany()

    // 1. Create Test Internship 1 (Remote, Software, High Stipend)
    const int1 = await prisma.internship.create({
      data: {
        id: 'test-disc-001',
        title: 'Full Stack Web Developer Intern',
        organization: 'Digital India Innovation Lab',
        organizationType: 'GOVERNMENT',
        sector: 'Software & Information Technology',
        location: 'Bengaluru',
        workMode: 'REMOTE',
        engagementType: 'INTERNSHIP',
        workSchedule: 'FULL_TIME',
        duration: '6 months',
        stipendAmount: 25000,
        stipendCurrency: 'INR',
        stipendPeriod: 'month',
        isPaid: true,
        description: 'Design and implement accessible web applications using TypeScript and React.',
        applicationDeadline: '2026-12-31',
        status: 'active',
        sourceOrganization: 'Digital India Internship Scheme',
        sourceType: 'GOVERNMENT_PORTAL',
        sourceUrl: 'https://digitalindia.gov.in',
        applicationUrl: 'https://digitalindia.gov.in/internships/apply',
        verificationStatus: 'INDEPENDENTLY_VERIFIED',
        lastVerifiedAt: new Date(),
        mandatoryEducations: {
          create: [{ degreeName: 'B.Tech' }, { degreeName: 'B.Tech Computer Science' }],
        },
        preferredEducations: {
          create: [{ degreeName: 'M.Tech Software Engineering' }],
        },
        requiredSkills: {
          create: [{ skillName: 'React' }, { skillName: 'TypeScript' }, { skillName: 'Node.js' }],
        },
        eligibleAcademicYears: {
          create: [{ yearName: '3rd Year' }, { yearName: 'Final Year' }],
        },
      },
    })
    testInternship1Id = int1.id

    // 2. Create Test Internship 2 (Onsite, Embedded Systems, Medium Stipend)
    const int2 = await prisma.internship.create({
      data: {
        id: 'test-disc-002',
        title: 'IoT & Hardware Systems Research Trainee',
        organization: 'Semiconductor R&D Centre',
        organizationType: 'CORPORATE',
        sector: 'Semiconductors & Electronics',
        location: 'Hyderabad',
        workMode: 'ONSITE',
        engagementType: 'INTERNSHIP',
        workSchedule: 'FULL_TIME',
        duration: '3 months',
        stipendAmount: 15000,
        stipendCurrency: 'INR',
        stipendPeriod: 'month',
        isPaid: true,
        description: 'Microcontroller testing, C++ embedded programming, and hardware circuit debugging.',
        applicationDeadline: '2026-11-30',
        status: 'active',
        sourceOrganization: 'Industry Partner Portal',
        sourceType: 'CAREER_PORTAL',
        sourceUrl: 'https://semicond.corp',
        applicationUrl: 'https://semicond.corp/fellowship/apply',
        verificationStatus: 'APPLICATION_LINK_CHECKED',
        lastVerifiedAt: new Date(),
        mandatoryEducations: {
          create: [{ degreeName: 'B.Tech Electronics & Communication' }],
        },
        requiredSkills: {
          create: [{ skillName: 'C++' }, { skillName: 'Embedded Systems' }],
        },
        eligibleAcademicYears: {
          create: [{ yearName: 'Final Year' }],
        },
      },
    })
    testInternship2Id = int2.id

    // 3. Create Expired Internship (Past Deadline)
    const int3 = await prisma.internship.create({
      data: {
        id: 'test-disc-003',
        title: 'Data Analyst Fellow (Past Cohort)',
        organization: 'Policy Research Institute',
        organizationType: 'NGO',
        sector: 'Public Policy',
        location: 'New Delhi',
        workMode: 'HYBRID',
        engagementType: 'INTERNSHIP',
        workSchedule: 'PART_TIME',
        duration: '2 months',
        stipendAmount: 10000,
        stipendCurrency: 'INR',
        stipendPeriod: 'month',
        isPaid: true,
        description: 'Statistical analysis of public policy surveys using Python and R.',
        applicationDeadline: '2020-01-01', // Expired
        status: 'active',
        sourceOrganization: 'Policy Portal',
        sourceType: 'CAREER_PORTAL',
        sourceUrl: 'https://policy.org',
        applicationUrl: 'https://policy.org/apply',
        verificationStatus: 'SOURCE_CHECKED',
        requiredSkills: {
          create: [{ skillName: 'Python' }, { skillName: 'Statistics' }],
        },
      },
    })
    expiredInternshipId = int3.id

    // 4. Create Test Students for Bookmark Isolation
    const userA = await prisma.user.create({
      data: {
        email: 'studentA@test.edu.in',
        passwordHash: 'dummyhash',
        role: 'STUDENT',
        isActive: true,
        studentProfile: {
          create: {
            fullName: 'Aarav Sharma',
            academic: {
              create: {
                collegeName: 'IIT Delhi',
                degree: 'B.Tech',
                specialization: 'Computer Science',
                currentYear: '3rd Year',
              },
            },
          },
        },
      },
      include: { studentProfile: true },
    })
    studentAId = userA.studentProfile!.id

    const userB = await prisma.user.create({
      data: {
        email: 'studentB@test.edu.in',
        passwordHash: 'dummyhash',
        role: 'STUDENT',
        isActive: true,
        studentProfile: {
          create: {
            fullName: 'Bhavna Patel',
            academic: {
              create: {
                collegeName: 'IIT Bombay',
                degree: 'B.Tech',
                specialization: 'Electronics',
                currentYear: 'Final Year',
              },
            },
          },
        },
      },
      include: { studentProfile: true },
    })
    studentBId = userB.studentProfile!.id
  })

  // Test 1: Database internship retrieval
  it('1. Database internship retrieval fetches opportunities with mapped domain relations', async () => {
    const opportunities = await getDatabaseInternships()
    expect(opportunities.length).toBeGreaterThanOrEqual(2)

    const devInternship = opportunities.find((o) => o.id === testInternship1Id)
    expect(devInternship).toBeDefined()
    expect(devInternship?.title).toBe('Full Stack Web Developer Intern')
    expect(devInternship?.organization).toBe('Digital India Innovation Lab')
    expect(devInternship?.workMode).toBe('remote')
    expect(devInternship?.requiredSkills).toEqual(
      expect.arrayContaining(['React', 'TypeScript', 'Node.js'])
    )
    expect(devInternship?.mandatoryEducation).toEqual(
      expect.arrayContaining(['B.Tech', 'B.Tech Computer Science'])
    )
    expect(devInternship?.provenance.verificationStatus).toBe('independently_verified')
    expect(devInternship?.compensation?.amount).toBe(25000)
  })

  // Test 2: Empty internship catalog
  it('2. Empty internship catalog returns empty array cleanly without throwing', async () => {
    const results = await getDatabaseInternships({
      search: 'NONEXISTENT_KEYWORD_XYZ_9999',
    })
    expect(results).toEqual([])
  })

  // Test 3: Search by keyword
  it('3. Search by keyword filters across title, organization, and description', async () => {
    const titleSearch = await getDatabaseInternships({ search: 'Full Stack' })
    expect(titleSearch.some((o) => o.id === testInternship1Id)).toBe(true)
    expect(titleSearch.some((o) => o.id === testInternship2Id)).toBe(false)

    const orgSearch = await getDatabaseInternships({ search: 'Semiconductor' })
    expect(orgSearch.some((o) => o.id === testInternship2Id)).toBe(true)
    expect(orgSearch.some((o) => o.id === testInternship1Id)).toBe(false)
  })

  // Test 4: Combined filters
  it('4. Combined filters evaluate workMode, location, and minimum stipend conjunctively', async () => {
    const filtered = await getDatabaseInternships({
      workMode: 'remote',
      location: 'Bengaluru',
      minStipend: 20000,
    })
    expect(filtered.length).toBe(1)
    expect(filtered[0].id).toBe(testInternship1Id)

    // Unmatched combined filter
    const emptyMatch = await getDatabaseInternships({
      workMode: 'remote',
      location: 'Hyderabad', // int1 is Bengaluru
    })
    expect(emptyMatch.length).toBe(0)
  })

  // Test 5: Education eligibility
  it('5. Education eligibility differentiates mandatory and preferred qualifications', async () => {
    const matchingProfile: StudentRecommendationProfile = {
      education: 'B.Tech Computer Science',
      currentYear: '3rd Year',
      skills: ['React', 'TypeScript'],
    }
    const results = await getDatabaseScoredRecommendations(matchingProfile)
    const match = results.find((r) => r.id === testInternship1Id)
    expect(match).toBeDefined()
    expect(match?.eligibility.status).toBe('ELIGIBLE')

    const mismatchedProfile: StudentRecommendationProfile = {
      education: 'B.Com Accounting',
      currentYear: '3rd Year',
      skills: ['React'],
    }
    const mismatchedResults = await getDatabaseScoredRecommendations(mismatchedProfile)
    // Mandatory education mismatch causes ineligibility and exclusion from recommendations
    expect(mismatchedResults.some((r) => r.id === testInternship1Id)).toBe(false)

    const target = (await getDatabaseInternshipById(testInternship1Id))!
    const { RecommendationService } = await import(
      '@/features/recommendations/services/recommendation-service'
    )
    const evalResult = RecommendationService.getRecommendations(mismatchedProfile, [target])
    expect(evalResult.ineligible.length).toBe(1)
    expect(evalResult.ineligible[0].eligibility.status).toBe('INELIGIBLE')
  })

  // Test 6: Deadline handling
  it('6. Deadline handling filters or marks past deadline opportunities as expired/ineligible', async () => {
    const profile: StudentRecommendationProfile = {
      skills: ['Python', 'Statistics'],
    }
    // In active recommendations, past deadline opportunities are excluded from eligible results
    const recs = await getDatabaseScoredRecommendations(profile)
    expect(recs.some((r) => r.id === expiredInternshipId)).toBe(false)

    // Direct opportunity evaluation marks expired opportunity as INELIGIBLE
    const expiredOpp = await getDatabaseInternshipById(expiredInternshipId)
    expect(expiredOpp).not.toBeNull()
    const { RecommendationService } = await import(
      '@/features/recommendations/services/recommendation-service'
    )
    const result = RecommendationService.getRecommendations(profile, [expiredOpp!])
    expect(result.ineligible.length).toBe(1)
    expect(result.ineligible[0].id).toBe(expiredInternshipId)
    expect(result.ineligible[0].eligibility.status).toBe('INELIGIBLE')
    expect(
      result.ineligible[0].eligibility.reasons.some((r) => r.toLowerCase().includes('deadline'))
    ).toBe(true)
  })

  // Test 7: Recommendation engine scores real database opportunities deterministically
  it('7. Recommendation engine scores real database opportunities deterministically', async () => {
    const studentProfile: StudentRecommendationProfile = {
      education: 'B.Tech Computer Science',
      currentYear: 'Final Year',
      skills: ['React', 'TypeScript', 'Node.js'],
      location: 'Bengaluru',
      interests: ['Software & Information Technology'],
    }
    const recommendations = await getDatabaseScoredRecommendations(studentProfile)
    expect(recommendations.length).toBeGreaterThan(0)

    const topMatch = recommendations[0]
    expect(topMatch.id).toBe(testInternship1Id)
    expect(topMatch.score).toBeGreaterThanOrEqual(70)
    expect(topMatch.matchReasons.length).toBeGreaterThan(0)
    expect(topMatch.scoreBreakdown.coverage).toBeDefined()
  })

  // Test 8: Unknown eligibility
  it('8. Unknown eligibility is preserved when student education criteria is missing', async () => {
    const incompleteProfile: StudentRecommendationProfile = {
      // education is missing (undefined)
      skills: ['React', 'TypeScript'],
    }
    const results = await getDatabaseScoredRecommendations(incompleteProfile)
    const target = results.find((r) => r.id === testInternship1Id)
    expect(target).toBeDefined()
    expect(target?.eligibility.status).toBe('UNKNOWN')
    expect(target?.eligibility.missingCriteria.length).toBeGreaterThan(0)
  })

  // Test 9: Internship detail retrieval
  it('9. Internship detail retrieval returns complete domain opportunity by ID', async () => {
    const opportunity = await getDatabaseInternshipById(testInternship1Id)
    expect(opportunity).not.toBeNull()
    expect(opportunity?.id).toBe(testInternship1Id)
    expect(opportunity?.title).toBe('Full Stack Web Developer Intern')
    expect(opportunity?.provenance.officialApplicationUrl).toBe(
      'https://digitalindia.gov.in/internships/apply'
    )
    expect(opportunity?.eligibleAcademicYears).toEqual(
      expect.arrayContaining(['3rd Year', 'Final Year'])
    )
  })

  // Test 10: Invalid internship ID
  it('10. Invalid internship ID returns null without throwing', async () => {
    const result = await getDatabaseInternshipById('non-existent-guid-9999')
    expect(result).toBeNull()
  })

  // Test 11: Safe and unsafe application URLs
  it('11. Safe and unsafe application URLs strictly enforce HTTPS and reject risky schemes', () => {
    // Valid HTTPS URLs
    expect(isSafeHttpsUrl('https://pminternship.mca.gov.in/apply')).toBe(true)
    expect(isSafeHttpsUrl('https://isro.gov.in/fellowship/apply')).toBe(true)
    expect(isSafeHttpsUrl('  https://portal.digitalindia.gov.in/page?id=12  ')).toBe(true)

    // Unsafe or non-HTTPS rejected
    expect(isSafeHttpsUrl('http://insecure-site.org/apply')).toBe(false)
    expect(isSafeHttpsUrl('javascript:alert(document.cookie)')).toBe(false)
    expect(isSafeHttpsUrl('data:text/html,<script>alert(1)</script>')).toBe(false)
    expect(isSafeHttpsUrl('vbscript:msgbox("test")')).toBe(false)
    expect(isSafeHttpsUrl('file:///C:/passwords.txt')).toBe(false)
    expect(isSafeHttpsUrl('')).toBe(false)
    expect(isSafeHttpsUrl(null)).toBe(false)
    expect(isSafeHttpsUrl(undefined)).toBe(false)
  })

  // Test 12: Bookmark creation
  it('12. Bookmark creation saves internship to student profile in database', async () => {
    const result = await toggleSavedInternship(studentAId, testInternship1Id)
    expect(result.saved).toBe(true)

    const savedRecord = await prisma.savedInternship.findUnique({
      where: {
        studentProfileId_internshipId: {
          studentProfileId: studentAId,
          internshipId: testInternship1Id,
        },
      },
    })
    expect(savedRecord).not.toBeNull()
    expect(savedRecord?.internshipId).toBe(testInternship1Id)
  })

  // Test 13: Bookmark removal
  it('13. Bookmark removal deletes saved record when toggled again', async () => {
    // Save first
    await toggleSavedInternship(studentAId, testInternship1Id)

    // Toggle off
    const result = await toggleSavedInternship(studentAId, testInternship1Id)
    expect(result.saved).toBe(false)

    const savedRecord = await prisma.savedInternship.findUnique({
      where: {
        studentProfileId_internshipId: {
          studentProfileId: studentAId,
          internshipId: testInternship1Id,
        },
      },
    })
    expect(savedRecord).toBeNull()
  })

  // Test 14: Cross-student bookmark isolation
  it('14. Cross-student bookmark isolation ensures student actions do not affect others', async () => {
    // Both students save the same opportunity
    await toggleSavedInternship(studentAId, testInternship1Id)
    await toggleSavedInternship(studentBId, testInternship1Id)

    // Student A removes their bookmark
    await toggleSavedInternship(studentAId, testInternship1Id)

    // Student A's bookmark is gone
    const recordA = await prisma.savedInternship.findUnique({
      where: {
        studentProfileId_internshipId: {
          studentProfileId: studentAId,
          internshipId: testInternship1Id,
        },
      },
    })
    expect(recordA).toBeNull()

    // Student B's bookmark remains intact
    const recordB = await prisma.savedInternship.findUnique({
      where: {
        studentProfileId_internshipId: {
          studentProfileId: studentBId,
          internshipId: testInternship1Id,
        },
      },
    })
    expect(recordB).not.toBeNull()
    expect(recordB?.studentProfileId).toBe(studentBId)
  })

  // Test 15: Institution directory API search
  it('15. Institution directory API searches Indian institutions by keyword', async () => {
    const request = new NextRequest(
      'http://localhost/api/institutions?search=Indian+Institute+of+Technology'
    )
    const response = await getInstitutionsApi(request)
    const body = await response.json()

    expect(body.success).toBe(true)
    expect(body.institutions.length).toBeGreaterThan(0)
    expect(
      body.institutions.some((inst: any) =>
        inst.name.toLowerCase().includes('indian institute of technology')
      )
    ).toBe(true)
  })

  // Test 16: Institution type and state filtering
  it('16. Institution type and state filtering retrieves matching polytechnics', async () => {
    const request = new NextRequest(
      'http://localhost/api/institutions?type=POLYTECHNIC_DIPLOMA&state=Maharashtra'
    )
    const response = await getInstitutionsApi(request)
    const body = await response.json()

    expect(body.success).toBe(true)
    expect(body.institutions.length).toBeGreaterThan(0)
    expect(
      body.institutions.every(
        (inst: any) => inst.type === 'POLYTECHNIC_DIPLOMA' && inst.state === 'Maharashtra'
      )
    ).toBe(true)
  })

  // Test 17: Custom institution selection
  it('17. Custom institution selection preserves unlisted institution entries without failure', async () => {
    const customInstitutionName = 'Government Polytechnic, Amravati'
    // Verify directory allows querying and falling back cleanly to unlisted custom values
    const searchRequest = new NextRequest(
      `http://localhost/api/institutions?search=${encodeURIComponent('NonExistentCustomAcademy123')}`
    )
    const response = await getInstitutionsApi(searchRequest)
    const body = await response.json()

    expect(body.success).toBe(true)
    expect(body.institutions.length).toBe(0) // Unlisted in directory

    // A student registration with custom unlisted institution can be persisted
    const studentWithCustomInst = await prisma.studentProfile.create({
      data: {
        fullName: 'Custom College Student',
        academic: {
          create: {
            collegeName: customInstitutionName,
            currentYear: '2nd Year',
            degree: 'Diploma',
            specialization: 'Mechanical Engineering',
          },
        },
        user: {
          create: {
            email: 'custom.student@polytechnic.edu.in',
            passwordHash: 'dummyhash',
            role: 'STUDENT',
            isActive: true,
          },
        },
      },
      include: {
        academic: true,
      },
    })

    expect(studentWithCustomInst.academic?.collegeName).toBe(customInstitutionName)
  })
})
