import { defineConfig } from 'prisma/config'

export default defineConfig({
  schema: 'prisma/postgresql/schema.prisma',
  migrations: {
    path: 'prisma/postgresql/migrations',
  },
  datasource: {
    url: process.env.DIRECT_URL || process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/flw_internship',
  },
})
