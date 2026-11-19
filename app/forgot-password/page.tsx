"use client"

import type React from "react"
import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { useLanguage } from "@/hooks/use-language"
import Link from "next/link"
import { Header } from "@/components/header"
import { requestPasswordResetAction, resetPasswordWithOtpAction } from "@/features/authentication/actions/password-reset"
import { toast } from "sonner"
import { ArrowLeft, Loader2, KeyRound, CheckCircle2, AlertCircle } from "lucide-react"

export default function ForgotPasswordPage() {
  const { t } = useLanguage()
  const router = useRouter()

  const [step, setStep] = useState<"request" | "verify">("request")
  const [email, setEmail] = useState("")
  const [otp, setOtp] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email.trim()) return

    setIsLoading(true)
    setErrorMessage(null)
    setMessage(null)

    try {
      const result = await requestPasswordResetAction(email.trim())
      if (result.success) {
        setMessage(result.message)
        setStep("verify")
        toast.success("Verification code dispatched!")
      } else {
        setErrorMessage(result.message || "Failed to dispatch code.")
        toast.error(result.message || "Failed to dispatch code.")
      }
    } catch {
      setErrorMessage("An unexpected network error occurred. Please try again.")
    } finally {
      setIsLoading(false)
    }
  }

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault()

    if (otp.length !== 6) {
      setErrorMessage("Verification code must be exactly 6 digits.")
      return
    }

    if (newPassword.length < 15) {
      setErrorMessage("New password must be at least 15 characters long.")
      return
    }

    if (newPassword !== confirmPassword) {
      setErrorMessage("Passwords do not match.")
      return
    }

    setIsLoading(true)
    setErrorMessage(null)

    try {
      const result = await resetPasswordWithOtpAction({
        email: email.trim(),
        otp: otp.trim(),
        newPassword,
      })

      if (result.success) {
        toast.success("Password reset successfully! Redirecting to login...")
        router.push("/login")
      } else {
        setErrorMessage(result.error || "Password reset failed.")
        toast.error(result.error || "Password reset failed.")
      }
    } catch {
      setErrorMessage("An unexpected error occurred. Please try again.")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <div className="flex items-center justify-center py-12 px-4">
        <Card className="w-full max-w-md shadow-sm">
          <CardHeader className="text-center">
            <div className="mx-auto w-12 h-12 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600 mb-3">
              <KeyRound className="h-6 w-6" />
            </div>
            <CardTitle className="text-2xl font-bold text-gray-900">
              {step === "request" ? "Reset Account Password" : "Enter Verification Code"}
            </CardTitle>
            <CardDescription>
              {step === "request"
                ? "Enter your registered email address to receive an authentication OTP code."
                : `Enter the 6-digit verification code sent to ${email}`}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {message && (
              <Alert className="mb-4 border-blue-200 bg-blue-50 text-blue-900">
                <CheckCircle2 className="h-4 w-4 text-blue-600" />
                <AlertDescription>{message}</AlertDescription>
              </Alert>
            )}

            {errorMessage && (
              <Alert variant="destructive" className="mb-4">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{errorMessage}</AlertDescription>
              </Alert>
            )}

            {step === "request" ? (
              <form onSubmit={handleRequestOtp} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email">{t.login.email}</Label>
                  <Input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    required
                    disabled={isLoading}
                  />
                </div>
                <Button type="submit" className="w-full bg-blue-600 hover:bg-blue-700" disabled={isLoading}>
                  {isLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Dispatching Code...
                    </>
                  ) : (
                    "Send Verification Code"
                  )}
                </Button>
              </form>
            ) : (
              <form onSubmit={handleResetPassword} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="otp">6-Digit Verification Code</Label>
                  <Input
                    id="otp"
                    type="text"
                    maxLength={6}
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/[^0-9]/g, ""))}
                    placeholder="123456"
                    required
                    disabled={isLoading}
                    className="tracking-widest text-center text-lg font-mono"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="newPassword">New Password (Min 15 characters)</Label>
                  <Input
                    id="newPassword"
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Enter new strong passphrase"
                    required
                    disabled={isLoading}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="confirmPassword">Confirm New Password</Label>
                  <Input
                    id="confirmPassword"
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter new passphrase"
                    required
                    disabled={isLoading}
                  />
                </div>
                <Button type="submit" className="w-full bg-blue-600 hover:bg-blue-700" disabled={isLoading}>
                  {isLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Updating Password...
                    </>
                  ) : (
                    "Reset Password & Sign In"
                  )}
                </Button>
                <div className="text-center pt-2">
                  <button
                    type="button"
                    onClick={() => setStep("request")}
                    className="text-xs text-blue-600 hover:underline"
                    disabled={isLoading}
                  >
                    Change Email Address
                  </button>
                </div>
              </form>
            )}

            <div className="mt-6 text-center">
              <Link
                href="/login"
                className="text-gray-600 hover:text-gray-900 text-sm flex items-center justify-center gap-2"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to Login
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
