import { test, expect } from '@playwright/test'
import {
  provisionE2eAdmin,
  cleanE2eTestData,
  E2E_ADMIN_EMAIL,
  E2E_ADMIN_PASSWORD,
} from './fixtures'

test.describe.serial('E2E: Complete Admin Portal Journey', () => {
  test.beforeAll(async () => {
    cleanE2eTestData()
    provisionE2eAdmin()
  })

  test.afterAll(async () => {
    cleanE2eTestData()
  })

  test('Step 1: Unauthenticated Guest Redirect from /admin to /login', async ({ page }) => {
    await page.goto('/admin')
    // Route guard redirects guests to login with redirect param
    await expect(page).toHaveURL(/.*\/login\?redirect=%2Fadmin/, { timeout: 15000 })
  })

  test('Step 2: Administrator Authentication', async ({ page }) => {
    await page.goto('/login?redirect=/admin')

    // Ensure Administrator tab is active
    await page.click('button[role="tab"]:has-text("Administrator")')

    // Fill credentials
    await page.fill('#email', E2E_ADMIN_EMAIL)
    await page.fill('#password', E2E_ADMIN_PASSWORD)

    await page.click('button[type="submit"]')

    // Expect redirect to /admin
    await expect(page).toHaveURL(/.*\/admin/, { timeout: 15000 })
    await expect(page.locator('text=Admin Management Portal')).toBeVisible({ timeout: 15000 })
  })

  test('Step 3: Opportunity Creation with Strict UNVERIFIED Invariant', async ({ page }) => {
    // 1. Log in
    await page.goto('/login?redirect=/admin')
    await page.click('button[role="tab"]:has-text("Administrator")')
    await page.fill('#email', E2E_ADMIN_EMAIL)
    await page.fill('#password', E2E_ADMIN_PASSWORD)
    await page.click('button[type="submit"]')
    await page.waitForURL(/.*\/admin/, { timeout: 15000 })

    // 2. Open Create Modal
    await page.click('button:has-text("Add Opportunity")')
    await expect(page.locator('text=Add New Internship Opportunity')).toBeVisible()

    // 3. Fill required fields
    await page.fill('#create-title', 'E2E Robotic Surgery Research Intern')
    await page.fill('#create-org', 'AIIMS New Delhi E2E')
    await page.fill('#create-sector', 'Healthcare AI')
    await page.fill('#create-duration', '6 months')
    await page.fill('#create-stipend', '40000')
    await page.fill('#create-sourceOrg', 'Ministry of Health and Family Welfare')
    await page.fill('#create-sourceType', 'Official Gazette Notification')
    await page.fill('#create-appUrl', 'https://aiims.edu/careers/robotic-surgery')
    await page.fill('#create-desc', 'Assist surgical teams in verification of robotic telemetry and AI assistance.')

    // 4. Submit
    await page.click('button[type="submit"]:has-text("Create Opportunity")')

    // 5. Switch to All Opportunities tab and verify listed as UNVERIFIED
    await page.click('button[role="tab"]:has-text("All Opportunities")')
    await expect(page.locator('text=E2E Robotic Surgery Research Intern').first()).toBeVisible({ timeout: 15000 })
    await expect(page.locator('text=Unverified').first()).toBeVisible()
  })

  test('Step 4: Independent Verification with Evidence & Audit Log Inspection', async ({ page }) => {
    // 1. Log in
    await page.goto('/login?redirect=/admin')
    await page.click('button[role="tab"]:has-text("Administrator")')
    await page.fill('#email', E2E_ADMIN_EMAIL)
    await page.fill('#password', E2E_ADMIN_PASSWORD)
    await page.click('button[type="submit"]')
    await page.waitForURL(/.*\/admin/, { timeout: 15000 })

    // 2. Switch to All Opportunities Tab
    await page.click('button[role="tab"]:has-text("All Opportunities")')

    // 3. Click Verify button on the created listing row
    const row = page.locator('tr:has-text("E2E Robotic Surgery Research Intern")').first()
    await expect(row).toBeVisible({ timeout: 15000 })
    await row.locator('button:has-text("Verify")').click()

    // 4. Fill verification evidence
    await expect(page.locator('text=Verify Opportunity Provenance')).toBeVisible()
    await page.fill('#verify-evidence', 'https://aiims.edu/notices/2026/gazette-circular-aiims.pdf')
    await page.fill(
      '#verify-notes',
      'Verified against official gazette notification AIIMS-2026-MED01 gazetted by Ministry of Health.'
    )

    // 5. Submit verification
    await page.click('button[type="submit"]:has-text("Save Verification")')

    // 6. Verify status badge updates to Verified
    await expect(page.locator('text=Verified').first()).toBeVisible({ timeout: 15000 })

    // 7. Check Audit Logs Tab
    await page.click('button[role="tab"]:has-text("Audit Logs")')
    await expect(page.locator('text=System Audit Trail')).toBeVisible({ timeout: 15000 })
    await expect(page.locator('text=admin.e2e@gov.in').first()).toBeVisible({ timeout: 15000 })
  })
})
