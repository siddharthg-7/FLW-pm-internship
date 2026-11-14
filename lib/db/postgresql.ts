import dotenv from 'dotenv'
dotenv.config({ path: '.env.local' })
dotenv.config()

import { Pool } from 'pg'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from './generated/postgresql/client'

const globalForPostgres = globalThis as unknown as {
  postgresPrisma?: PrismaClient
}

export function getPostgresClient(): PrismaClient {
  if (globalForPostgres.postgresPrisma) {
    return globalForPostgres.postgresPrisma
  }

  const connectionString =
    process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/flw_internship'
  const pool = new Pool({ connectionString })
  const adapter = new PrismaPg(pool)
  const client = new PrismaClient({ adapter })

  if (process.env.NODE_ENV !== 'production') {
    globalForPostgres.postgresPrisma = client
  }
  return client
}

export const postgresPrisma = getPostgresClient()
