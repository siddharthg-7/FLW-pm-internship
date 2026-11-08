import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3'
import { PrismaClient } from './generated/sqlite/client'
import path from 'node:path'

const dbPath = path.resolve(process.cwd(), 'prisma/sqlite/dev.db')
const adapter = new PrismaBetterSqlite3({ url: `file:${dbPath}` })

export const sqlitePrisma = new PrismaClient({ adapter })
