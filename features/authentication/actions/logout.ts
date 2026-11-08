'use server'

import { readSessionCookie, clearSessionCookie } from '../lib/auth-cookie'
import { revokeSession } from '../lib/session'

export async function logoutAction(): Promise<{ success: boolean }> {
  const token = readSessionCookie()
  if (token) {
    await revokeSession(token)
  }
  clearSessionCookie()
  return { success: true }
}
