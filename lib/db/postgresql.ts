import { Pool } from 'pg'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from './generated/postgresql/client'

const connectionString = process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/flw_internship'
const pool = new Pool({ connectionString })
const adapter = new PrismaPg(pool)

export const postgresPrisma = new PrismaClient({ adapter })
