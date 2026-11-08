import { sqlitePrisma } from './sqlite'
import { postgresPrisma } from './postgresql'
import type { PrismaClient } from './generated/sqlite/client'

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient | undefined }

const prismaInstance: PrismaClient =
  process.env.DATABASE_PROVIDER === 'postgresql'
    ? (postgresPrisma as unknown as PrismaClient)
    : sqlitePrisma

export const prisma = globalForPrisma.prisma ?? prismaInstance

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma
}

export * from './generated/sqlite/client'
