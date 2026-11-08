import { prisma } from '../lib/db'
import { bootstrapAdmin } from '../scripts/bootstrap-admin'

const SAMPLE_INTERNSHIPS = [
  {
    id: 'seed-int-001',
    title: 'AI Research & Engineering Intern',
    organization: 'National AI Mission (IndiaAI)',
    organizationType: 'GOVERNMENT' as const,
    description: 'Work alongside lead researchers on foundational multilingual language models and public sector AI deployments.',
    sector: 'Artificial Intelligence',
    workMode: 'HYBRID' as const,
    location: 'New Delhi',
    engagementType: 'INTERNSHIP' as const,
    workSchedule: 'FULL_TIME' as const,
    duration: '6 months',
    stipendAmount: 45000,
    stipendCurrency: 'INR',
    stipendPeriod: 'month',
    isPaid: true,
    applicationDeadline: '2026-12-15',
    status: 'active',
    sourceOrganization: 'IndiaAI Portal',
    sourceType: 'GOVERNMENT_PORTAL',
    sourceUrl: 'https://indiaai.gov.in',
    applicationUrl: 'https://indiaai.gov.in/opportunities/research-intern',
    verificationStatus: 'INDEPENDENTLY_VERIFIED' as const,
    mandatoryEducations: ['B.Tech', 'M.Tech', 'B.Sc Computer Science'],
    preferredEducations: ['M.Tech AI/ML', 'M.S.'],
    requiredSkills: ['Python', 'PyTorch', 'Natural Language Processing', 'Transformers'],
    eligibleAcademicYears: ['3rd Year', 'Final Year', 'Fresh Graduate'],
  },
  {
    id: 'seed-int-002',
    title: 'Full Stack Product Engineering Intern',
    organization: 'Zerodha Technology Lab',
    organizationType: 'CORPORATE' as const,
    description: 'Build resilient trading infrastructure, modern web dashboards, and low-latency microservices with Go and TypeScript.',
    sector: 'Financial Technology',
    workMode: 'REMOTE' as const,
    location: 'Bengaluru',
    engagementType: 'INTERNSHIP' as const,
    workSchedule: 'FULL_TIME' as const,
    duration: '3 months',
    stipendAmount: 50000,
    stipendCurrency: 'INR',
    stipendPeriod: 'month',
    isPaid: true,
    applicationDeadline: '2026-11-30',
    status: 'active',
    sourceOrganization: 'Zerodha Careers',
    sourceType: 'CAREER_PORTAL',
    sourceUrl: 'https://zerodha.tech',
    applicationUrl: 'https://zerodha.tech/careers/internships',
    verificationStatus: 'APPLICATION_LINK_CHECKED' as const,
    mandatoryEducations: ['B.Tech', 'B.E.', 'BCA', 'MCA'],
    preferredEducations: ['B.Tech Computer Science'],
    requiredSkills: ['TypeScript', 'Go', 'PostgreSQL', 'React', 'Docker'],
    eligibleAcademicYears: ['2nd Year', '3rd Year', 'Final Year'],
  },
  {
    id: 'seed-int-003',
    title: 'Clean Energy Policy & Analytics Intern',
    organization: 'Council on Energy, Environment and Water (CEEW)',
    organizationType: 'NGO' as const,
    description: 'Analyze state-level rooftop solar adoption datasets, model energy transition scenarios, and author policy briefs.',
    sector: 'Renewable Energy & Policy',
    workMode: 'ONSITE' as const,
    location: 'New Delhi',
    engagementType: 'INTERNSHIP' as const,
    workSchedule: 'FULL_TIME' as const,
    duration: '4 months',
    stipendAmount: 25000,
    stipendCurrency: 'INR',
    stipendPeriod: 'month',
    isPaid: true,
    applicationDeadline: '2026-12-01',
    status: 'active',
    sourceOrganization: 'CEEW Research Portal',
    sourceType: 'OFFICIAL_ORGANIZATION',
    sourceUrl: 'https://ceew.in',
    applicationUrl: 'https://ceew.in/careers/internships',
    verificationStatus: 'SOURCE_CHECKED' as const,
    mandatoryEducations: ['B.A. Economics', 'B.Sc', 'B.Tech Energy Studies', 'M.A. Public Policy'],
    preferredEducations: ['M.Sc Data Science', 'M.A. Economics'],
    requiredSkills: ['Data Analysis', 'Python', 'R', 'Policy Writing', 'Excel'],
    eligibleAcademicYears: ['3rd Year', 'Final Year', 'Fresh Graduate'],
  },
  {
    id: 'seed-int-004',
    title: 'Biomedical Informatics Intern',
    organization: 'CareBio HealthTech Innovations',
    organizationType: 'STARTUP' as const,
    description: 'Work on predictive patient diagnostic pipelines and biomedical data pipelines for digital healthcare systems.',
    sector: 'Healthcare & Biotechnology',
    workMode: 'HYBRID' as const,
    location: 'Hyderabad',
    engagementType: 'INTERNSHIP' as const,
    workSchedule: 'PART_TIME' as const,
    duration: '3 months',
    stipendAmount: 30000,
    stipendCurrency: 'INR',
    stipendPeriod: 'month',
    isPaid: true,
    applicationDeadline: '2026-12-31',
    status: 'active',
    sourceOrganization: 'Aggregator Job Board',
    sourceType: 'THIRD_PARTY_AGGREGATOR',
    sourceUrl: 'https://example-jobs.in/carebio',
    applicationUrl: 'https://carebio-healthtech.example.com/apply',
    verificationStatus: 'UNVERIFIED' as const,
    mandatoryEducations: ['B.Tech Bioinformatics', 'B.Sc Biotechnology', 'B.Tech CS'],
    preferredEducations: ['M.Sc Bioinformatics'],
    requiredSkills: ['Python', 'Biopython', 'SQL', 'Data Visualization'],
    eligibleAcademicYears: ['2nd Year', '3rd Year', 'Final Year'],
  },
  {
    id: 'seed-int-005',
    title: 'Cloud Infrastructure & DevOps Intern',
    organization: 'Tata Consultancy Services',
    organizationType: 'CORPORATE' as const,
    description: 'Support cloud migration projects, CI/CD pipeline automation, and Kubernetes orchestration in enterprise environments.',
    sector: 'Information Technology',
    workMode: 'ONSITE' as const,
    location: 'Mumbai',
    engagementType: 'INTERNSHIP' as const,
    workSchedule: 'FULL_TIME' as const,
    duration: '6 months',
    stipendAmount: 35000,
    stipendCurrency: 'INR',
    stipendPeriod: 'month',
    isPaid: true,
    applicationDeadline: '2027-01-15',
    status: 'active',
    sourceOrganization: 'TCS NextStep Portal',
    sourceType: 'CAREER_PORTAL',
    sourceUrl: 'https://nextstep.tcs.com',
    applicationUrl: 'https://nextstep.tcs.com/campus/internship',
    verificationStatus: 'INDEPENDENTLY_VERIFIED' as const,
    mandatoryEducations: ['B.Tech', 'B.E.', 'MCA'],
    preferredEducations: ['B.Tech Computer Science / IT'],
    requiredSkills: ['Linux', 'Docker', 'Kubernetes', 'AWS', 'Shell Scripting', 'Git'],
    eligibleAcademicYears: ['Final Year', 'Fresh Graduate'],
  },
]

export async function seedDatabase() {
  console.log('Seeding database with verified & unverified sample internships...')

  for (const item of SAMPLE_INTERNSHIPS) {
    // Upsert internship
    const existing = await prisma.internship.findUnique({
      where: { id: item.id },
    })

    if (existing) {
      await prisma.internshipMandatoryEducation.deleteMany({ where: { internshipId: item.id } })
      await prisma.internshipPreferredEducation.deleteMany({ where: { internshipId: item.id } })
      await prisma.internshipSkill.deleteMany({ where: { internshipId: item.id } })
      await prisma.internshipAcademicYear.deleteMany({ where: { internshipId: item.id } })

      await prisma.internship.update({
        where: { id: item.id },
        data: {
          title: item.title,
          organization: item.organization,
          organizationType: item.organizationType,
          description: item.description,
          sector: item.sector,
          workMode: item.workMode,
          location: item.location,
          engagementType: item.engagementType,
          workSchedule: item.workSchedule,
          duration: item.duration,
          stipendAmount: item.stipendAmount,
          stipendCurrency: item.stipendCurrency,
          stipendPeriod: item.stipendPeriod,
          isPaid: item.isPaid,
          applicationDeadline: item.applicationDeadline,
          status: item.status,
          sourceOrganization: item.sourceOrganization,
          sourceType: item.sourceType,
          sourceUrl: item.sourceUrl,
          applicationUrl: item.applicationUrl,
          verificationStatus: item.verificationStatus,
          mandatoryEducations: {
            create: item.mandatoryEducations.map((deg) => ({ degreeName: deg })),
          },
          preferredEducations: {
            create: item.preferredEducations.map((deg) => ({ degreeName: deg })),
          },
          requiredSkills: {
            create: item.requiredSkills.map((sk) => ({ skillName: sk })),
          },
          eligibleAcademicYears: {
            create: item.eligibleAcademicYears.map((yr) => ({ yearName: yr })),
          },
        },
      })
    } else {
      await prisma.internship.create({
        data: {
          id: item.id,
          title: item.title,
          organization: item.organization,
          organizationType: item.organizationType,
          description: item.description,
          sector: item.sector,
          workMode: item.workMode,
          location: item.location,
          engagementType: item.engagementType,
          workSchedule: item.workSchedule,
          duration: item.duration,
          stipendAmount: item.stipendAmount,
          stipendCurrency: item.stipendCurrency,
          stipendPeriod: item.stipendPeriod,
          isPaid: item.isPaid,
          applicationDeadline: item.applicationDeadline,
          status: item.status,
          sourceOrganization: item.sourceOrganization,
          sourceType: item.sourceType,
          sourceUrl: item.sourceUrl,
          applicationUrl: item.applicationUrl,
          verificationStatus: item.verificationStatus,
          mandatoryEducations: {
            create: item.mandatoryEducations.map((deg) => ({ degreeName: deg })),
          },
          preferredEducations: {
            create: item.preferredEducations.map((deg) => ({ degreeName: deg })),
          },
          requiredSkills: {
            create: item.requiredSkills.map((sk) => ({ skillName: sk })),
          },
          eligibleAcademicYears: {
            create: item.eligibleAcademicYears.map((yr) => ({ yearName: yr })),
          },
        },
      })
    }
  }

  // Provision admin if bootstrap env vars are provided
  if (process.env.ADMIN_BOOTSTRAP_EMAIL && process.env.ADMIN_BOOTSTRAP_PASSWORD) {
    try {
      await bootstrapAdmin()
      console.log('Admin user provisioned from environment.')
    } catch (err) {
      console.warn('Bootstrap admin skipped or failed:', (err as Error).message)
    }
  }

  console.log(`Seeding complete: ${SAMPLE_INTERNSHIPS.length} sample opportunities seeded.`)
}

if (typeof require !== 'undefined' && require.main === module) {
  seedDatabase()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Seed execution error:', err)
      process.exit(1)
    })
}
