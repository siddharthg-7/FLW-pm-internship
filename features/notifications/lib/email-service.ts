export interface EmailService {
  sendPasswordResetOtp(to: string, otp: string): Promise<{ success: boolean; error?: string }>
  sendSecurityAlert(to: string, message: string): Promise<{ success: boolean; error?: string }>
}

export class ConsoleEmailProvider implements EmailService {
  async sendPasswordResetOtp(to: string, otp: string): Promise<{ success: boolean }> {
    console.log(`\n==================================================`)
    console.log(`[EMAIL DISPATCH - CONSOLE MOCK]`)
    console.log(`To: ${to}`)
    console.log(`Subject: Your Password Reset Verification Code`)
    console.log(`Verification Code: ${otp}`)
    console.log(`Validity: 5 minutes`)
    console.log(`==================================================\n`)
    return { success: true }
  }

  async sendSecurityAlert(to: string, message: string): Promise<{ success: boolean }> {
    console.log(`\n[SECURITY ALERT - CONSOLE MOCK] To: ${to} | Message: ${message}`)
    return { success: true }
  }
}

export class ResendEmailProvider implements EmailService {
  private apiKey: string
  private from: string

  constructor(apiKey: string, from: string = 'FLW PM Internship <noreply@flwinternship.gov.in>') {
    this.apiKey = apiKey
    this.from = from
  }

  async sendPasswordResetOtp(to: string, otp: string): Promise<{ success: boolean; error?: string }> {
    try {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: this.from,
          to,
          subject: 'Your Password Reset Verification Code - PM Internship Scheme',
          html: `<p>Your verification code is: <strong>${otp}</strong></p><p>This code expires in 5 minutes. If you did not request this, please ignore this email.</p>`,
        }),
      })

      if (!response.ok) {
        const errorData = await response.text()
        return { success: false, error: `Resend API Error: ${errorData}` }
      }

      return { success: true }
    } catch (err) {
      return { success: false, error: (err as Error).message }
    }
  }

  async sendSecurityAlert(to: string, message: string): Promise<{ success: boolean; error?: string }> {
    try {
      await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: this.from,
          to,
          subject: 'Security Alert - PM Internship Scheme Account',
          html: `<p>${message}</p>`,
        }),
      })
      return { success: true }
    } catch (err) {
      return { success: false, error: (err as Error).message }
    }
  }
}

let activeEmailService: EmailService | null = null

export function getEmailService(): EmailService {
  if (activeEmailService) return activeEmailService

  const resendApiKey = process.env.RESEND_API_KEY
  if (resendApiKey && resendApiKey.trim() !== '') {
    activeEmailService = new ResendEmailProvider(resendApiKey, process.env.EMAIL_FROM)
  } else {
    activeEmailService = new ConsoleEmailProvider()
  }

  return activeEmailService
}
