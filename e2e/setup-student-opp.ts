import { prisma } from '../lib/db'

async function main() {
  const existing = await prisma.internship.findFirst({
    where: { title: 'E2E Quantum Simulation Intern' },
  })

  if (!existing) {
    await prisma.internship.create({
      data: {
        title: 'E2E Quantum Simulation Intern',
        organization: 'E2E Test Ministry of Science',
        organizationType: 'GOVERNMENT',
        description: 'Research on quantum error correction codes and algorithms.',
        sector: 'Deep Tech',
        workMode: 'REMOTE',
        location: 'Pune',
        duration: '6 months',
        stipendAmount: 35000,
        applicationDeadline: '2026-12-31',
        status: 'active',
        sourceOrganization: 'Department of Science and Technology',
        sourceType: 'Official Portal',
        verificationStatus: 'INDEPENDENTLY_VERIFIED',
        applicationUrl: 'https://dst.gov.in/apply/quantum-2026',
      },
    })
  }
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
