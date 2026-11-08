import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3'
import { PrismaClient } from './generated/sqlite/client'
import path from 'node:path'

const globalForSqlite = globalThis as unknown as {
  sqlitePrisma?: PrismaClient
}

function getSqliteClient(): PrismaClient {
  if (globalForSqlite.sqlitePrisma) {
    return globalForSqlite.sqlitePrisma
  }

  const dbPath = path.resolve(process.cwd(), 'prisma/sqlite/dev.db')
  const adapter = new PrismaBetterSqlite3({ url: `file:${dbPath}` })
  const client = new PrismaClient({ adapter })

  if (process.env.NODE_ENV !== 'production') {
    globalForSqlite.sqlitePrisma = client
  }
  return client
}

export const sqlitePrisma = getSqliteClient()
