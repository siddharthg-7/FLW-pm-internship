import dotenv from "dotenv"
dotenv.config({ path: ".env.local" })

import { postgresPrisma } from "../lib/db/postgresql"

async function main() {
  console.log("=== Testing Neon PostgreSQL connection via PrismaPg adapter ===")
  const userCount = await postgresPrisma.user.count()
  console.log("Current user count in Neon PostgreSQL:", userCount)

  const internshipCount = await postgresPrisma.internship.count()
  console.log("Current internship count in Neon PostgreSQL:", internshipCount)

  console.log("✅ Neon PostgreSQL query succeeded!")
  await postgresPrisma.$disconnect()
}

main().catch((err) => {
  console.error("❌ Neon PostgreSQL query failed:", err)
  process.exit(1)
})
