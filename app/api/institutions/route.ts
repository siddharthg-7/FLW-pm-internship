import { NextRequest, NextResponse } from 'next/server'
import {
  INDIAN_INSTITUTIONS_DIRECTORY,
  INDIAN_STATES_AND_UTS,
  ACADEMIC_QUALIFICATIONS,
  SPECIALIZATIONS_LIST,
  type InstitutionEntry,
} from '@/features/student/data/academic-directory'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const search = searchParams.get('search')?.toLowerCase().trim() || ''
  const state = searchParams.get('state')?.toLowerCase().trim() || ''
  const type = searchParams.get('type')?.toUpperCase().trim() || ''
  const limit = Math.min(parseInt(searchParams.get('limit') || '50', 10), 100)

  // Filter institutions based on search term, state, and type
  let filtered: InstitutionEntry[] = INDIAN_INSTITUTIONS_DIRECTORY

  if (state) {
    filtered = filtered.filter((inst) => inst.state.toLowerCase() === state)
  }

  if (type && (type === 'UNIVERSITY' || type === 'COLLEGE' || type === 'POLYTECHNIC_DIPLOMA')) {
    filtered = filtered.filter((inst) => inst.type === type)
  }

  if (search) {
    const searchTerms = search.split(/\s+/).filter(Boolean)
    filtered = filtered.filter((inst) => {
      const target = `${inst.name} ${inst.state} ${inst.type}`.toLowerCase()
      return searchTerms.every((term) => target.includes(term))
    })
  }

  const results = filtered.slice(0, limit)

  return NextResponse.json({
    success: true,
    total: filtered.length,
    count: results.length,
    institutions: results,
    metadata: {
      hasDataGovKey: Boolean(process.env.DATA_GOV_IN_API_KEY),
      statesCount: INDIAN_STATES_AND_UTS.length,
      qualificationsCount: ACADEMIC_QUALIFICATIONS.length,
      specializationsCount: SPECIALIZATIONS_LIST.length,
    },
  })
}
