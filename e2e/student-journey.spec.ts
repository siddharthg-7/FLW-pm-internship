import { test, expect } from '@playwright/test'
import {
  cleanE2eTestData,
  provisionE2eStudentOpp,
  E2E_STUDENT_EMAIL,
  E2E_STUDENT_PASSWORD,
} from './fixtures'

test.describe.serial('E2E: Complete Student Journey', () => {
  test.beforeAll(async () => {
    cleanE2eTestData()
    provisionE2eStudentOpp()
  })

  test.afterAll(async () => {
    cleanE2eTestData()
  })

  test('Step 1: Student Registration Flow', async ({ page }) => {
    await page.goto('/register')
    await expect(page).toHaveTitle(/FLW|Internship/i)

    // Fill Basic Information
    await page.fill('#fullName', 'Pooja Bhattacharya')
    await page.fill('#emailId', E2E_STUDENT_EMAIL)
    await page.fill('#contactNumber', '9876543210')
    await page.fill('#city', 'Pune')
    await page.fill('#state', 'Maharashtra')

    // Fill Passwords (minimum 15 characters per OWASP policy)
    await page.fill('#password', E2E_STUDENT_PASSWORD)
    await page.fill('#confirmPassword', E2E_STUDENT_PASSWORD)

    // Educational performance
    await page.fill('#academicPerformance', '8.9 CGPA')

    // Submit Registration
    await page.click('button[type="submit"]')

    // Expect successful redirect to login with query param registered=true
    await expect(page).toHaveURL(/.*\/login\?registered=true/, { timeout: 15000 })
  })

  test('Step 2: Duplicate Registration Rejection', async ({ page }) => {
    await page.goto('/register')

    await page.fill('#fullName', 'Pooja Bhattacharya')
    await page.fill('#emailId', E2E_STUDENT_EMAIL) // duplicate email
    await page.fill('#password', E2E_STUDENT_PASSWORD)
    await page.fill('#confirmPassword', E2E_STUDENT_PASSWORD)

    await page.click('button[type="submit"]')

    // Expect toast or alert rejecting duplicate email
    await expect(page.locator('text=already exists').first()).toBeVisible({ timeout: 10000 })
  })

  test('Step 3: Student Authentication Flow', async ({ page }) => {
    await page.goto('/login')

    await page.fill('#email', E2E_STUDENT_EMAIL)
    await page.fill('#password', E2E_STUDENT_PASSWORD)

    await page.click('button[type="submit"]')

    // Successful login redirects to home (or profile)
    await expect(page).toHaveURL(/\/(#.*)?$/, { timeout: 15000 })
  })

  test('Step 4: Internship Discovery, Detail View, and Bookmarking', async ({ page }) => {
    // 1. Log in
    await page.goto('/login')
    await page.fill('#email', E2E_STUDENT_EMAIL)
    await page.fill('#password', E2E_STUDENT_PASSWORD)
    await page.click('button[type="submit"]')
    await page.waitForURL(/\/(#.*)?$/, { timeout: 15000 })

    // 2. Open homepage and browse opportunities
    await page.goto('/')
    const browseBtn = page.locator('button:has-text("Browse All Database Opportunities")')
    await expect(browseBtn).toBeVisible({ timeout: 15000 })
    await browseBtn.click()

    // 3. Locate the opportunity in results
    await expect(page.locator('text=E2E Quantum Simulation Intern').first()).toBeVisible({ timeout: 15000 })

    // 4. Open Detail Page by clicking on the opportunity link
    await page.click('a:has-text("E2E Quantum Simulation Intern")')
    await expect(page).toHaveURL(/.*\/internships\/.+/, { timeout: 15000 })
    await expect(page.locator('text=E2E Quantum Simulation Intern')).toBeVisible()
    await expect(page.locator('text=E2E Test Ministry of Science')).toBeVisible()

    // 5. Save / Bookmark the opportunity
    const bookmarkButton = page.locator('button:has-text("Save Opportunity"), button[aria-label="Save opportunity"]').first()
    await expect(bookmarkButton).toBeVisible({ timeout: 15000 })
    await bookmarkButton.click()
    // Wait for state to toggle to Saved
    await expect(page.locator('button:has-text("Saved"), button[aria-label="Remove from bookmarks"]').first()).toBeVisible({ timeout: 10000 })

    // 6. Navigate to /student/saved and verify it appears
    await page.goto('/student/saved')
    await expect(page.locator('text=E2E Quantum Simulation Intern').first()).toBeVisible({ timeout: 15000 })
  })
})
