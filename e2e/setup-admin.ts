import { prisma } from '../lib/db'
import { hashPassword } from '../features/authentication/lib/password'

export const E2E_ADMIN_EMAIL = 'admin.e2e@gov.in'
export const E2E_ADMIN_PASSWORD = 'NationalAdmin2026!Secure'

async function main() {
  const passwordHash = await hashPassword(E2E_ADMIN_PASSWORD)

  const existing = await prisma.user.findUnique({
    where: { email: E2E_ADMIN_EMAIL },
  })

  if (!existing) {
    await prisma.user.create({
      data: {
        email: E2E_ADMIN_EMAIL,
        passwordHash,
        role: 'ADMIN',
        isActive: true,
      },
    })
  } else {
    await prisma.user.update({
      where: { email: E2E_ADMIN_EMAIL },
      data: { passwordHash, role: 'ADMIN', isActive: true },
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
