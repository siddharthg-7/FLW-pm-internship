import { getDMMF } from '@prisma/internals'
import fs from 'node:fs'
import path from 'node:path'

async function verifySchemaParity() {
  const sqliteSchemaPath = path.resolve(process.cwd(), 'prisma/sqlite/schema.prisma')
  const postgresSchemaPath = path.resolve(process.cwd(), 'prisma/postgresql/schema.prisma')

  if (!fs.existsSync(sqliteSchemaPath)) {
    throw new Error(`SQLite schema not found at ${sqliteSchemaPath}`)
  }
  if (!fs.existsSync(postgresSchemaPath)) {
    throw new Error(`PostgreSQL schema not found at ${postgresSchemaPath}`)
  }

  const sqliteDmmf = await getDMMF({ datamodel: fs.readFileSync(sqliteSchemaPath, 'utf8') })
  const postgresDmmf = await getDMMF({ datamodel: fs.readFileSync(postgresSchemaPath, 'utf8') })

  const errors: string[] = []

  // 1. Compare Enums
  const sqliteEnums = new Map(sqliteDmmf.datamodel.enums.map((e) => [e.name, e]))
  const postgresEnums = new Map(postgresDmmf.datamodel.enums.map((e) => [e.name, e]))

  for (const [name, sEnum] of sqliteEnums.entries()) {
    const pEnum = postgresEnums.get(name)
    if (!pEnum) {
      errors.push(`Enum "${name}" exists in SQLite schema but missing in PostgreSQL schema`)
      continue
    }
    const sValues = sEnum.values.map((v) => v.name).sort()
    const pValues = pEnum.values.map((v) => v.name).sort()
    if (JSON.stringify(sValues) !== JSON.stringify(pValues)) {
      errors.push(`Enum "${name}" values differ: SQLite [${sValues.join(', ')}] vs PostgreSQL [${pValues.join(', ')}]`)
    }
  }

  for (const name of postgresEnums.keys()) {
    if (!sqliteEnums.has(name)) {
      errors.push(`Enum "${name}" exists in PostgreSQL schema but missing in SQLite schema`)
    }
  }

  // 2. Compare Models
  const sqliteModels = new Map(sqliteDmmf.datamodel.models.map((m) => [m.name, m]))
  const postgresModels = new Map(postgresDmmf.datamodel.models.map((m) => [m.name, m]))

  for (const [modelName, sModel] of sqliteModels.entries()) {
    const pModel = postgresModels.get(modelName)
    if (!pModel) {
      errors.push(`Model "${modelName}" exists in SQLite schema but missing in PostgreSQL schema`)
      continue
    }

    const sFields = new Map(sModel.fields.map((f) => [f.name, f]))
    const pFields = new Map(pModel.fields.map((f) => [f.name, f]))

    for (const [fieldName, sField] of sFields.entries()) {
      const pField = pFields.get(fieldName)
      if (!pField) {
        errors.push(`Field "${modelName}.${fieldName}" exists in SQLite but missing in PostgreSQL`)
        continue
      }

      if (sField.type !== pField.type) {
        errors.push(
          `Field "${modelName}.${fieldName}" type mismatch: SQLite "${sField.type}" vs PostgreSQL "${pField.type}"`
        )
      }
      if (sField.isRequired !== pField.isRequired) {
        errors.push(
          `Field "${modelName}.${fieldName}" isRequired mismatch: SQLite ${sField.isRequired} vs PostgreSQL ${pField.isRequired}`
        )
      }
      if (sField.isList !== pField.isList) {
        errors.push(
          `Field "${modelName}.${fieldName}" isList mismatch: SQLite ${sField.isList} vs PostgreSQL ${pField.isList}`
        )
      }
      if (sField.isUnique !== pField.isUnique) {
        errors.push(
          `Field "${modelName}.${fieldName}" isUnique mismatch: SQLite ${sField.isUnique} vs PostgreSQL ${pField.isUnique}`
        )
      }
      if (sField.isId !== pField.isId) {
        errors.push(
          `Field "${modelName}.${fieldName}" isId mismatch: SQLite ${sField.isId} vs PostgreSQL ${pField.isId}`
        )
      }
    }

    for (const fieldName of pFields.keys()) {
      if (!sFields.has(fieldName)) {
        errors.push(`Field "${modelName}.${fieldName}" exists in PostgreSQL but missing in SQLite`)
      }
    }
  }

  for (const modelName of postgresModels.keys()) {
    if (!sqliteModels.has(modelName)) {
      errors.push(`Model "${modelName}" exists in PostgreSQL schema but missing in SQLite schema`)
    }
  }

  if (errors.length > 0) {
    console.error(`❌ Schema parity validation failed with ${errors.length} error(s):`)
    for (const err of errors) {
      console.error(`  - ${err}`)
    }
    process.exit(1)
  }

  console.log(`✅ Schema parity check passed: SQLite and PostgreSQL domain models are strictly equivalent.`)
}

verifySchemaParity().catch((err) => {
  console.error('Fatal error during schema parity check:', err)
  process.exit(1)
})
