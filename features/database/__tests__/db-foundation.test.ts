import { describe, it, expect, afterAll } from 'vitest'
import { prisma } from '@/lib/db'

describe('Database Foundation & Schema Integrity', () => {
  afterAll(async () => {
    await prisma.$disconnect()
  })

  it('can query the SQLite database successfully', async () => {
    const userCount = await prisma.user.count()
    expect(typeof userCount).toBe('number')
  })

  it('enforces unique email constraint on User model', async () => {
    const email = `test-${Date.now()}@example.com`
    const user1 = await prisma.user.create({
      data: {
        email,
        passwordHash: 'dummy-hash-test',
        role: 'STUDENT',
      },
    })
    expect(user1.id).toBeDefined()

    await expect(
      prisma.user.create({
        data: {
          email,
          passwordHash: 'another-hash',
          role: 'STUDENT',
        },
      })
    ).rejects.toThrow()

    // Clean up
    await prisma.user.delete({ where: { id: user1.id } })
  })

  it('cascades delete from User to StudentProfile and AcademicProfile', async () => {
    const email = `cascade-${Date.now()}@example.com`
    const user = await prisma.user.create({
      data: {
        email,
        passwordHash: 'dummy-hash',
        role: 'STUDENT',
        studentProfile: {
          create: {
            fullName: 'Cascade Test Student',
            academic: {
              create: {
                collegeName: 'Test College',
                degree: 'B.Tech',
              },
            },
          },
        },
      },
      include: {
        studentProfile: {
          include: {
            academic: true,
          },
        },
      },
    })

    expect(user.studentProfile).toBeDefined()
    expect(user.studentProfile?.academic?.degree).toBe('B.Tech')

    // Delete user
    await prisma.user.delete({ where: { id: user.id } })

    // Verify cascaded deletion
    const profileCount = await prisma.studentProfile.count({
      where: { userId: user.id },
    })
    expect(profileCount).toBe(0)
  })
})
