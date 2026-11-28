'use server'

import crypto from 'crypto'
import { prisma } from '@/lib/db'
import { requirePermission, requireSuperAdmin } from '../lib/guard'
import { recordAdminAuditLog } from '../lib/audit'
import { isSafeHttpsUrl } from '@/features/internships/utils/url'

export interface BulkImportResult {
  success: boolean
  importId?: string
  status?: string
  totalRecords?: number
  successRecords?: number
  failedRecords?: number
  duplicateRecords?: number
  error?: string
}

/**
 * Computes a deterministic multi-factor content fingerprint for duplicate detection
 * across normalized organization, title, applicationUrl, and deadline.
 */
export function computeInternshipFingerprint(fields: {
  organization: string
  title: string
  applicationUrl?: string | null
  applicationDeadline?: string | null
}): string {
  const norm = (s?: string | null) =>
    (s || '').trim().toLowerCase().replace(/\s+/g, ' ')
  const raw = [
    norm(fields.organization),
    norm(fields.title),
    norm(fields.applicationUrl),
    norm(fields.applicationDeadline),
  ].join('|')
  return crypto.createHash('sha256').update(raw).digest('hex')
}

/**
 * Minimal RFC-4180 CSV line parser supporting quoted fields and escaped quotes.
 */
function parseCsvLine(line: string): string[] {
  const result: string[] = []
  let current = ''
  let inQuotes = false
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"'
        i++
      } else {
        inQuotes = !inQuotes
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim())
      current = ''
    } else {
      current += ch
    }
  }
  result.push(current.trim())
  return result
}

function isValidIsoDate(val: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(val)) return false
  const d = new Date(val + 'T00:00:00Z')
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(val)
}

/**
 * Bulk CSV Dataset Import Pipeline:
 * 1. Enforces JOB_BULK_IMPORT permission.
 * 2. Prevents duplicate file uploads via SHA-256 fileHash idempotency.
 * 3. Validates headers, dates, HTTPS URLs, and multi-factor content fingerprints.
 * 4. Stages valid records as DRAFT + UNVERIFIED (never auto-published to students).
 * 5. Records row-level errors & summary in DatasetImport / DatasetImportRow.
 */
export async function importInternshipDatasetAction(input: {
  fileName: string
  csvContent: string
}): Promise<BulkImportResult> {
  try {
    const actor = await requirePermission('JOB_BULK_IMPORT')

    const fileName = input.fileName?.trim()
    if (!fileName || !fileName.toLowerCase().endsWith('.csv')) {
      return { success: false, error: 'Incorrect file format: only .csv files are accepted.' }
    }

    const rawCsv = input.csvContent?.trim()
    if (!rawCsv) {
      return { success: false, error: 'Empty CSV upload rejected.' }
    }

    const lines = rawCsv.split(/\r?\n/).filter((l) => l.trim().length > 0)
    if (lines.length < 2) {
      return { success: false, error: 'CSV must contain a header row and at least one data row.' }
    }

    const headers = parseCsvLine(lines[0]).map((h) => h.toLowerCase())
    const requiredCols = ['title', 'organization', 'sector', 'duration']
    const missingCols = requiredCols.filter((c) => !headers.includes(c))
    if (missingCols.length > 0) {
      return {
        success: false,
        error: `Missing required CSV columns: ${missingCols.join(', ')}`,
      }
    }

    // Idempotent file-hash check
    const fileHash = crypto.createHash('sha256').update(rawCsv).digest('hex')
    const existingImport = await prisma.datasetImport.findUnique({
      where: { fileHash },
    })
    if (existingImport) {
      return {
        success: false,
        importId: existingImport.id,
        error: `Duplicate dataset upload detected (already imported as "${existingImport.fileName}").`,
      }
    }

    const importJob = await prisma.datasetImport.create({
      data: {
        uploadedById: actor.id,
        fileName,
        fileHash,
        status: 'PROCESSING',
        totalRecords: lines.length - 1,
      },
    })

    const colIdx = (name: string) => headers.indexOf(name)
    const todayStr = new Date().toISOString().split('T')[0]

    // Preload existing fingerprints for fast duplicate detection
    const existingFingerprints = new Set(
      (
        await prisma.internship.findMany({
          where: { contentFingerprint: { not: null } },
          select: { contentFingerprint: true },
        })
      ).map((r) => r.contentFingerprint!)
    )
    const batchFingerprints = new Set<string>()

    let successRecords = 0
    let failedRecords = 0
    let duplicateRecords = 0

    // Process rows in bounded chunks of 100
    const CHUNK_SIZE = 100
    for (let start = 1; start < lines.length; start += CHUNK_SIZE) {
      // Mid-import suspension guard for non-Super-Admins
      if (actor.role === 'ADMIN') {
        const profile = await prisma.adminProfile.findUnique({
          where: { userId: actor.id },
          select: { isSuspended: true },
        })
        if (profile?.isSuspended) {
          await prisma.datasetImport.update({
            where: { id: importJob.id },
            data: { status: 'CANCELLED', completedAt: new Date() },
          })
          return {
            success: false,
            importId: importJob.id,
            status: 'CANCELLED',
            error: 'Import cancelled because administrator account was suspended.',
          }
        }
      }

      const end = Math.min(lines.length, start + CHUNK_SIZE)
      for (let i = start; i < end; i++) {
        const rowNum = i
        const cols = parseCsvLine(lines[i])
        const get = (name: string) => {
          const idx = colIdx(name)
          return idx >= 0 && idx < cols.length ? cols[idx].trim() : ''
        }

        const title = get('title')
        const organization = get('organization')
        const sector = get('sector')
        const duration = get('duration')
        const description = get('description') || `${title} at ${organization}`
        const applicationUrl = get('applicationurl') || get('application_url') || null
        const applicationDeadline = get('applicationdeadline') || get('application_deadline') || null
        const sourceOrganization = get('sourceorganization') || get('source_organization') || organization
        const sourceType = get('sourcetype') || get('source_type') || 'official_organization'
        const location = get('location') || null
        const stipendRaw = get('stipend') || get('stipendamount') || ''
        const stipendAmount = stipendRaw ? parseInt(stipendRaw, 10) : null

        // Row validation
        if (!title || !organization || !sector || !duration) {
          failedRecords++
          await prisma.datasetImportRow.create({
            data: {
              importId: importJob.id,
              rowNumber: rowNum,
              rawTitle: title || null,
              rawOrganization: organization || null,
              status: 'FAILED',
              errorMessage: 'Missing required fields (title, organization, sector, or duration).',
            },
          })
          continue
        }

        if (applicationUrl && !isSafeHttpsUrl(applicationUrl)) {
          failedRecords++
          await prisma.datasetImportRow.create({
            data: {
              importId: importJob.id,
              rowNumber: rowNum,
              rawTitle: title,
              rawOrganization: organization,
              status: 'FAILED',
              errorMessage: `Invalid or unsafe application URL: "${applicationUrl}". Must be HTTPS.`,
            },
          })
          continue
        }

        if (applicationDeadline && !isValidIsoDate(applicationDeadline)) {
          failedRecords++
          await prisma.datasetImportRow.create({
            data: {
              importId: importJob.id,
              rowNumber: rowNum,
              rawTitle: title,
              rawOrganization: organization,
              status: 'FAILED',
              errorMessage: `Invalid date format "${applicationDeadline}". Expected YYYY-MM-DD.`,
            },
          })
          continue
        }

        const fingerprint = computeInternshipFingerprint({
          organization,
          title,
          applicationUrl,
          applicationDeadline,
        })

        if (existingFingerprints.has(fingerprint) || batchFingerprints.has(fingerprint)) {
          duplicateRecords++
          await prisma.datasetImportRow.create({
            data: {
              importId: importJob.id,
              rowNumber: rowNum,
              rawTitle: title,
              rawOrganization: organization,
              contentFingerprint: fingerprint,
              status: 'DUPLICATE',
              errorMessage: 'Duplicate internship detected via content fingerprint.',
            },
          })
          continue
        }

        batchFingerprints.add(fingerprint)
        const isExpired = Boolean(applicationDeadline && applicationDeadline < todayStr)

        const created = await prisma.internship.create({
          data: {
            title,
            organization,
            description,
            sector,
            duration,
            location,
            stipendAmount: Number.isFinite(stipendAmount) ? stipendAmount : null,
            isPaid: Boolean(stipendAmount && stipendAmount > 0),
            applicationUrl,
            applicationDeadline,
            sourceOrganization,
            sourceType,
            status: isExpired ? 'archived' : 'draft',
            verificationStatus: 'UNVERIFIED',
            createdByAdminId: actor.id,
            contentFingerprint: fingerprint,
          },
        })

        successRecords++
        await prisma.datasetImportRow.create({
          data: {
            importId: importJob.id,
            rowNumber: rowNum,
            rawTitle: title,
            rawOrganization: organization,
            contentFingerprint: fingerprint,
            status: 'IMPORTED',
            internshipId: created.id,
          },
        })
      }
    }

    const finalStatus = successRecords === 0 && failedRecords > 0 ? 'FAILED' : 'PENDING_REVIEW'

    await prisma.datasetImport.update({
      where: { id: importJob.id },
      data: {
        status: finalStatus,
        successRecords,
        failedRecords,
        duplicateRecords,
        completedAt: new Date(),
      },
    })

    await recordAdminAuditLog({
      admin: actor,
      action: 'DATASET_IMPORTED',
      details: `Imported "${fileName}": ${successRecords} staged, ${duplicateRecords} duplicates, ${failedRecords} failed.`,
    })

    return {
      success: true,
      importId: importJob.id,
      status: finalStatus,
      totalRecords: lines.length - 1,
      successRecords,
      failedRecords,
      duplicateRecords,
    }
  } catch (err) {
    return { success: false, error: (err as Error).message }
  }
}

/**
 * Super Admin reviews a staged DatasetImport batch:
 * - APPROVED: Publishes staged draft internships (non-expired) and marks batch APPROVED.
 * - REJECTED: Rejects staged draft internships and preserves rejectionReason.
 */
export async function reviewDatasetImportAction(
  importId: string,
  decision: 'APPROVED' | 'REJECTED',
  rejectionReason?: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const superAdmin = await requireSuperAdmin()

    const batch = await prisma.datasetImport.findUnique({
      where: { id: importId },
      include: { rows: { where: { status: 'IMPORTED', internshipId: { not: null } } } },
    })

    if (!batch) {
      return { success: false, error: 'Dataset import batch not found.' }
    }

    if (decision === 'REJECTED' && (!rejectionReason || rejectionReason.trim().length < 5)) {
      return { success: false, error: 'A substantive rejection reason (>= 5 chars) is required.' }
    }

    const internshipIds = batch.rows.map((r) => r.internshipId!).filter(Boolean)

    await prisma.$transaction(async (tx) => {
      await tx.datasetImport.update({
        where: { id: importId },
        data: {
          status: decision,
          reviewedById: superAdmin.id,
          rejectionReason: decision === 'REJECTED' ? rejectionReason!.trim() : null,
        },
      })

      if (internshipIds.length > 0) {
        if (decision === 'APPROVED') {
          await tx.internship.updateMany({
            where: { id: { in: internshipIds }, status: 'draft' },
            data: { status: 'active' },
          })
        } else {
          await tx.internship.updateMany({
            where: { id: { in: internshipIds }, status: 'draft' },
            data: { status: 'rejected' },
          })
        }
      }
    })

    await recordAdminAuditLog({
      admin: superAdmin,
      action: `DATASET_BATCH_${decision}`,
      details: `Batch ${importId} (${batch.fileName}) ${decision.toLowerCase()}${rejectionReason ? `: ${rejectionReason}` : ''}`,
    })

    return { success: true }
  } catch (err) {
    return { success: false, error: (err as Error).message }
  }
}
