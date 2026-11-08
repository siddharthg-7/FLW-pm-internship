import { prisma } from '../lib/db'
import { hashPassword, validatePasswordStrength } from '../features/authentication/lib/password'

export async function bootstrapAdmin(
  email = process.env.ADMIN_BOOTSTRAP_EMAIL,
  password = process.env.ADMIN_BOOTSTRAP_PASSWORD
) {
  if (!email || !password) {
    throw new Error('ADMIN_BOOTSTRAP_EMAIL and ADMIN_BOOTSTRAP_PASSWORD must be defined')
  }

  const strength = validatePasswordStrength(password)
  if (!strength.valid) {
    throw new Error(`Password policy violated: ${strength.error}`)
  }

  const normalizedEmail = email.toLowerCase().trim()
  const passwordHash = await hashPassword(password)

  const existing = await prisma.user.findUnique({
    where: { email: normalizedEmail },
  })

  if (existing) {
    const updated = await prisma.user.update({
      where: { id: existing.id },
      data: {
        role: 'ADMIN',
        passwordHash,
        isActive: true,
      },
    })
    return updated
  }

  const created = await prisma.user.create({
    data: {
      email: normalizedEmail,
      passwordHash,
      role: 'ADMIN',
      isActive: true,
    },
  })
  return created
}

if (typeof require !== 'undefined' && require.main === module) {
  bootstrapAdmin()
    .then((user) => {
      console.log(`Admin user provisioned: ${user.email} (${user.id})`)
      process.exit(0)
    })
    .catch((err) => {
      console.error('Admin bootstrap failed:', err)
      process.exit(1)
    })
}
