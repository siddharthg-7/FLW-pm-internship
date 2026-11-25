"use client"

import type React from "react"
import { useState, useEffect, Suspense } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useLanguage } from "@/hooks/use-language"
import Link from "next/link"
import { Header } from "@/components/header"
import { BackButton } from "@/components/ui/back-button"
import { loginAction } from "@/features/authentication/actions/login"
import { toast } from "sonner"
import { Loader2, AlertCircle, CheckCircle2, ShieldAlert, GraduationCap } from "lucide-react"

function LoginForm() {
  const { t } = useLanguage()
  const router = useRouter()
  const searchParams = useSearchParams()

  const redirectParam = searchParams.get("redirect")
  const isDirectingToAdmin = redirectParam?.startsWith("/admin")

  const [activeTab, setActiveTab] = useState<"student" | "admin">(
    isDirectingToAdmin ? "admin" : "student"
  )

  const [formData, setFormData] = useState({
    email: "",
    password: "",
  })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[] | undefined>>({})
  const [registeredSuccess, setRegisteredSuccess] = useState(false)

  useEffect(() => {
    if (searchParams.get("registered") === "true") {
      setRegisteredSuccess(true)
      toast.success("Account created successfully! Please sign in with your credentials.")
    }

    if (redirectParam?.startsWith("/admin")) {
      setActiveTab("admin")
    }
  }, [searchParams, redirectParam])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!formData.email.trim() || !formData.password) {
      const err = "Please enter both your email address and password."
      setErrorMessage(err)
      toast.error(err)
      return
    }

    setIsSubmitting(true)
    setErrorMessage(null)
    setFieldErrors({})

    try {
      const result = await loginAction({
        email: formData.email.trim(),
        password: formData.password,
      })

      if (!result.success) {
        const errorText = result.error || "Invalid email or password."
        setErrorMessage(errorText)
        if (result.fieldErrors) {
          setFieldErrors(result.fieldErrors)
        }
        toast.error(errorText)
        return
      }

      // Check role authorization when logging into Admin tab
      if (activeTab === "admin" && result.user?.role !== "ADMIN") {
        const adminDeniedMsg = "Access denied: This student account does not have administrator privileges."
        setErrorMessage(adminDeniedMsg)
        toast.error(adminDeniedMsg)
        return
      }

      toast.success("Signed in successfully!")

      if (redirectParam && redirectParam.startsWith("/")) {
        router.push(redirectParam)
      } else if (result.user?.role === "ADMIN") {
        router.push("/admin")
      } else {
        router.push("/student")
      }
      router.refresh()
    } catch {
      const genericError = "An unexpected error occurred during login. Please try again."
      setErrorMessage(genericError)
      toast.error(genericError)
    } finally {
      setIsSubmitting(false)
    }
  }

  const isAdminMode = activeTab === "admin"

  return (
    <Card className="w-full max-w-md">
      <CardHeader className="text-center pb-4">
        {/* Role Toggle Tabs */}
        <div className="flex justify-center mb-3">
          <Tabs
            value={activeTab}
            onValueChange={(val) => {
              setActiveTab(val as "student" | "admin")
              setErrorMessage(null)
              setFieldErrors({})
            }}
            className="w-full"
          >
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="student" className="gap-2">
                <GraduationCap className="h-4 w-4" />
                Student
              </TabsTrigger>
              <TabsTrigger value="admin" className="gap-2">
                <ShieldAlert className="h-4 w-4" />
                Administrator
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        <CardTitle className="text-2xl font-bold text-gray-900">
          {isAdminMode ? "Admin Portal Login" : t.login.title}
        </CardTitle>
        <CardDescription>
          {isAdminMode
            ? "Authorized government scheme officials and administrators"
            : t.login.subtitle}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {registeredSuccess && !isAdminMode && (
          <Alert className="mb-4 border-green-200 bg-green-50 text-green-900">
            <CheckCircle2 className="h-4 w-4 text-green-600" />
            <AlertDescription>
              Account created successfully! Please enter your credentials to log in.
            </AlertDescription>
          </Alert>
        )}

        {errorMessage && (
          <Alert variant="destructive" className="mb-4">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{errorMessage}</AlertDescription>
          </Alert>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">
              {isAdminMode ? "Official Email ID" : t.login.email}
            </Label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              value={formData.email}
              onChange={(e) => setFormData((prev) => ({ ...prev, email: e.target.value }))}
              placeholder={isAdminMode ? "admin@pminternship.gov.in" : "you@example.com"}
              disabled={isSubmitting}
              required
              aria-invalid={Boolean(fieldErrors.email)}
            />
            {fieldErrors.email?.[0] && (
              <p className="text-xs text-red-600">{fieldErrors.email[0]}</p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">{t.login.password}</Label>
            <Input
              id="password"
              type="password"
              autoComplete="current-password"
              value={formData.password}
              onChange={(e) => setFormData((prev) => ({ ...prev, password: e.target.value }))}
              disabled={isSubmitting}
              required
              aria-invalid={Boolean(fieldErrors.password)}
            />
            {fieldErrors.password?.[0] && (
              <p className="text-xs text-red-600">{fieldErrors.password[0]}</p>
            )}
          </div>
          <Button
            type="submit"
            className={`w-full ${isAdminMode ? "bg-slate-900 hover:bg-slate-800" : "bg-blue-600 hover:bg-blue-700"}`}
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Signing in...
              </>
            ) : (
              isAdminMode ? "Sign In to Admin Portal" : t.login.login
            )}
          </Button>
        </form>

        <div className="mt-6 text-center space-y-2">
          {!isAdminMode ? (
            <Link href="/register" className="text-blue-600 hover:text-blue-700 text-sm">
              {t.login.register}
            </Link>
          ) : (
            <p className="text-xs text-gray-500">
              Government Administrative Access Only. Provisioned accounts only.
            </p>
          )}
          <div>
            <Link href="/forgot-password" className="text-gray-600 hover:text-gray-900 text-sm">
              {t.login.forgotPassword}
            </Link>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-[#f8fafc]">
      <Header />
      <div className="flex flex-col items-center justify-center py-10 px-4">
        <div className="w-full max-w-md mb-4">
          <BackButton label="Back" fallbackHref="/" />
        </div>
        <Suspense fallback={<div className="text-center text-sm text-gray-500">Loading login...</div>}>
          <LoginForm />
        </Suspense>
      </div>
    </div>
  )
}
