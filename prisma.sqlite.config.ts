import { defineConfig } from 'prisma/config'

export default defineConfig({
  schema: 'prisma/sqlite/schema.prisma',
  migrations: {
    path: 'prisma/sqlite/migrations',
  },
  datasource: {
    url: 'file:./prisma/sqlite/dev.db',
  },
})
