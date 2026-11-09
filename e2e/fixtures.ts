import { execSync } from 'node:child_process'

export const E2E_ADMIN_EMAIL = 'admin.e2e@gov.in'
export const E2E_ADMIN_PASSWORD = 'NationalAdmin2026!Secure'

export const E2E_STUDENT_EMAIL = 'student.e2e@national.edu'
export const E2E_STUDENT_PASSWORD = 'ScholarStudent2026!Secure'

export function provisionE2eAdmin() {
  execSync('npx tsx e2e/setup-admin.ts', { stdio: 'inherit' })
}

export function provisionE2eStudentOpp() {
  execSync('npx tsx e2e/setup-student-opp.ts', { stdio: 'inherit' })
}

export function cleanE2eTestData() {
  execSync('npx tsx e2e/cleanup.ts', { stdio: 'inherit' })
}
