import { prisma } from '../lib/db'

export const E2E_ADMIN_EMAIL = 'admin.e2e@gov.in'
export const E2E_STUDENT_EMAIL = 'student.e2e@national.edu'

async function main() {
  // Purge test bookmarks
  const student = await prisma.user.findUnique({
    where: { email: E2E_STUDENT_EMAIL },
    include: { studentProfile: true },
  })

  if (student?.studentProfile) {
    await prisma.savedInternship.deleteMany({
      where: { studentProfileId: student.studentProfile.id },
    })
  }

  // Delete test student user (cascades profiles)
  await prisma.user.deleteMany({
    where: { email: E2E_STUDENT_EMAIL },
  })

  // Purge test opportunities created in E2E
  await prisma.adminAuditLog.deleteMany({
    where: { adminEmail: E2E_ADMIN_EMAIL },
  })

  await prisma.internship.deleteMany({
    where: {
      OR: [
        { organization: 'E2E Test Ministry of Science' },
        { organization: 'AIIMS New Delhi E2E' },
      ],
    },
  })
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
