"use client"

import type React from "react"
import { useState, useMemo } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { SearchableCombobox, type ComboboxOption } from "@/components/ui/searchable-combobox"
import { useLanguage } from "@/hooks/use-language"
import Link from "next/link"
import { Header } from "@/components/header"
import { BackButton } from "@/components/ui/back-button"
import { registerStudentAction } from "@/features/authentication/actions/register"
import {
  INDIAN_STATES_AND_UTS,
  ACADEMIC_QUALIFICATIONS,
  SPECIALIZATIONS_LIST,
  INDIAN_INSTITUTIONS_DIRECTORY,
} from "@/features/student/data/academic-directory"
import { toast } from "sonner"
import { Loader2, AlertCircle, CheckCircle2, ShieldCheck, GraduationCap } from "lucide-react"

export default function RegisterPage() {
  const { t } = useLanguage()
  const router = useRouter()

  const [formData, setFormData] = useState({
    // Basic Details
    fullName: "",
    dateOfBirth: "",
    gender: "",
    contactNumber: "",
    emailId: "",
    password: "",
    confirmPassword: "",
    address: "",
    city: "",
    state: "",
    pinCode: "",
    // Educational Details
    collegeName: "",
    customCollege: "",
    degree: "",
    customDegree: "",
    specialization: "",
    customSpecialization: "",
    currentYear: "",
    enrollmentNumber: "",
    academicPerformance: "",
  })

  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[] | undefined>>({})

  // Prepare institution options for the combobox with state tags and type markers
  const institutionOptions: ComboboxOption[] = useMemo(() => {
    return INDIAN_INSTITUTIONS_DIRECTORY.map((inst) => {
      let tagLabel = "College"
      if (inst.type === "POLYTECHNIC_DIPLOMA") tagLabel = "Diploma / Polytechnic"
      else if (inst.type === "UNIVERSITY") tagLabel = "University"

      return {
        value: inst.name,
        label: `${inst.name} (${inst.state})`,
        tag: tagLabel,
      }
    })
  }, [])

  const handleInputChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }))
    }
  }

  // Parse academic performance text (e.g., "8.5 CGPA" or "85%")
  const parseAcademicScore = (raw: string) => {
    const trimmed = raw.trim()
    if (!trimmed) return {}

    const numMatch = trimmed.match(/[0-9]+(\.[0-9]+)?/)
    if (!numMatch) return {}

    const value = parseFloat(numMatch[0])
    if (isNaN(value)) return {}

    const isPercentage = trimmed.includes("%") || value > 10
    return {
      academicScoreValue: value,
      academicScoreType: (isPercentage ? "PERCENTAGE" : "CGPA") as "CGPA" | "PERCENTAGE",
      academicScoreScale: isPercentage ? 100 : 10,
    }
  }

  const isOtherCollege = formData.collegeName === "Other"
  const isOtherDegree = formData.degree === "Other"
  const isOtherSpecialization = formData.specialization === "Other"

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    // 1. Resolve custom inputs for "Other" choices
    const resolvedCollege = isOtherCollege
      ? formData.customCollege.trim()
      : formData.collegeName.trim()

    const resolvedDegree = isOtherDegree
      ? formData.customDegree.trim()
      : formData.degree.trim()

    const resolvedSpecialization = isOtherSpecialization
      ? formData.customSpecialization.trim()
      : formData.specialization.trim()

    // 2. Client-side validations
    if (!formData.fullName.trim()) {
      const err = "Please enter your full name."
      setErrorMessage(err)
      toast.error(err)
      return
    }

    if (!formData.emailId.trim()) {
      const err = "Please enter your email address."
      setErrorMessage(err)
      toast.error(err)
      return
    }

    if (formData.password.length < 15) {
      const err = "Password must be at least 15 characters long."
      setErrorMessage(err)
      setFieldErrors({ password: [err] })
      toast.error(err)
      return
    }

    if (formData.password !== formData.confirmPassword) {
      const err = "Password confirmation does not match."
      setErrorMessage(err)
      setFieldErrors({ confirmPassword: [err] })
      toast.error(err)
      return
    }

    if (isOtherCollege && !resolvedCollege) {
      const err = "Please enter your College / Institute name."
      setErrorMessage(err)
      toast.error(err)
      return
    }

    if (isOtherDegree && !resolvedDegree) {
      const err = "Please enter your Degree / Diploma program."
      setErrorMessage(err)
      toast.error(err)
      return
    }

    setIsSubmitting(true)
    setErrorMessage(null)
    setFieldErrors({})

    const academicParsed = parseAcademicScore(formData.academicPerformance)

    try {
      const result = await registerStudentAction({
        email: formData.emailId.trim().toLowerCase(),
        password: formData.password,
        fullName: formData.fullName.trim(),
        contactNumber: formData.contactNumber.trim() || null,
        city: formData.city.trim() || null,
        state: formData.state.trim() || null,
        collegeName: resolvedCollege || null,
        degree: resolvedDegree || null,
        specialization: resolvedSpecialization || null,
        currentYear: formData.currentYear.trim() || null,
        ...academicParsed,
      })

      if (!result.success) {
        const errorText = result.error || "Unable to complete registration. Please check your details."
        setErrorMessage(errorText)
        if (result.fieldErrors) {
          setFieldErrors(result.fieldErrors)
        }
        toast.error(errorText)
        return
      }

      toast.success("Account registered successfully! Redirecting to login...")
      router.push("/login?registered=true")
    } catch (err) {
      console.error("Registration submission failed:", err)
      const genericError = "An unexpected error occurred during registration. Please try again."
      setErrorMessage(genericError)
      toast.error(genericError)
    } finally {
      setIsSubmitting(false)
    }
  }

  const isPasswordValidLength = formData.password.length >= 15
  const doPasswordsMatch = formData.password.length > 0 && formData.password === formData.confirmPassword

  return (
    <div className="min-h-screen bg-[#f8fafc]">
      <Header />
      <div className="py-10 px-4">
        <div className="max-w-2xl mx-auto">
          <div className="mb-4">
            <BackButton label="Back" fallbackHref="/" />
          </div>
          <Card className="shadow-sm">
            <CardHeader className="text-center">
              <CardTitle className="text-2xl font-bold text-gray-900">{t.register.title}</CardTitle>
              <CardDescription>{t.register.subtitle}</CardDescription>
            </CardHeader>
            <CardContent>
              {errorMessage && (
                <Alert variant="destructive" className="mb-6">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>{errorMessage}</AlertDescription>
                </Alert>
              )}

              <form onSubmit={handleSubmit} className="space-y-8">
                {/* Basic Details Section */}
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">{t.register.basicDetails}</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="fullName">{t.register.fullName} *</Label>
                      <Input
                        id="fullName"
                        value={formData.fullName}
                        onChange={(e) => handleInputChange("fullName", e.target.value)}
                        placeholder="Full Name"
                        disabled={isSubmitting}
                        required
                        aria-invalid={Boolean(fieldErrors.fullName)}
                      />
                      {fieldErrors.fullName?.[0] && (
                        <p className="text-xs text-red-600">{fieldErrors.fullName[0]}</p>
                      )}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="dateOfBirth">{t.register.dateOfBirth}</Label>
                      <Input
                        id="dateOfBirth"
                        type="date"
                        value={formData.dateOfBirth}
                        onChange={(e) => handleInputChange("dateOfBirth", e.target.value)}
                        disabled={isSubmitting}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="gender">{t.register.gender}</Label>
                      <Select
                        value={formData.gender}
                        onValueChange={(value) => handleInputChange("gender", value)}
                        disabled={isSubmitting}
                      >
                        <SelectTrigger id="gender">
                          <SelectValue placeholder="Select gender" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="male">Male</SelectItem>
                          <SelectItem value="female">Female</SelectItem>
                          <SelectItem value="other">Other</SelectItem>
                          <SelectItem value="prefer-not-to-say">Prefer not to say</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="contactNumber">{t.register.contactNumber}</Label>
                      <Input
                        id="contactNumber"
                        type="tel"
                        value={formData.contactNumber}
                        onChange={(e) => handleInputChange("contactNumber", e.target.value)}
                        placeholder="Mobile Number"
                        disabled={isSubmitting}
                      />
                    </div>
                    <div className="space-y-2 md:col-span-2">
                      <Label htmlFor="emailId">{t.register.emailId} *</Label>
                      <Input
                        id="emailId"
                        type="email"
                        autoComplete="email"
                        value={formData.emailId}
                        onChange={(e) => handleInputChange("emailId", e.target.value)}
                        placeholder="you@example.com"
                        disabled={isSubmitting}
                        required
                        aria-invalid={Boolean(fieldErrors.email)}
                      />
                      {fieldErrors.email?.[0] && (
                        <p className="text-xs text-red-600">{fieldErrors.email[0]}</p>
                      )}
                    </div>

                    {/* Security & Password Section */}
                    <div className="space-y-2">
                      <Label htmlFor="password">Password *</Label>
                      <Input
                        id="password"
                        type="password"
                        autoComplete="new-password"
                        value={formData.password}
                        onChange={(e) => handleInputChange("password", e.target.value)}
                        placeholder="At least 15 characters"
                        disabled={isSubmitting}
                        required
                        aria-invalid={Boolean(fieldErrors.password)}
                      />
                      {fieldErrors.password?.[0] && (
                        <p className="text-xs text-red-600">{fieldErrors.password[0]}</p>
                      )}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="confirmPassword">Confirm Password *</Label>
                      <Input
                        id="confirmPassword"
                        type="password"
                        autoComplete="new-password"
                        value={formData.confirmPassword}
                        onChange={(e) => handleInputChange("confirmPassword", e.target.value)}
                        placeholder="Re-enter password"
                        disabled={isSubmitting}
                        required
                        aria-invalid={Boolean(fieldErrors.confirmPassword)}
                      />
                      {fieldErrors.confirmPassword?.[0] && (
                        <p className="text-xs text-red-600">{fieldErrors.confirmPassword[0]}</p>
                      )}
                    </div>

                    {/* Password Policy Helper */}
                    <div className="md:col-span-2 rounded-md bg-blue-50/60 border border-blue-200/80 p-3 text-xs text-gray-700 space-y-1">
                      <div className="flex items-center gap-1.5 font-medium text-blue-900">
                        <ShieldCheck className="h-4 w-4 text-blue-600" />
                        <span>Security Requirement (Government Standard)</span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 pt-1">
                        <div className={`flex items-center gap-1.5 ${isPasswordValidLength ? "text-green-700 font-medium" : "text-gray-500"}`}>
                          <CheckCircle2 className={`h-3.5 w-3.5 ${isPasswordValidLength ? "text-green-600" : "text-gray-400"}`} />
                          <span>Minimum 15 characters ({formData.password.length}/15)</span>
                        </div>
                        <div className={`flex items-center gap-1.5 ${doPasswordsMatch ? "text-green-700 font-medium" : "text-gray-500"}`}>
                          <CheckCircle2 className={`h-3.5 w-3.5 ${doPasswordsMatch ? "text-green-600" : "text-gray-400"}`} />
                          <span>Passwords match</span>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2 md:col-span-2">
                      <Label htmlFor="address">{t.register.address}</Label>
                      <Input
                        id="address"
                        value={formData.address}
                        onChange={(e) => handleInputChange("address", e.target.value)}
                        placeholder="Current Address"
                        disabled={isSubmitting}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="city">{t.register.city}</Label>
                      <Input
                        id="city"
                        value={formData.city}
                        onChange={(e) => handleInputChange("city", e.target.value)}
                        placeholder="City"
                        disabled={isSubmitting}
                      />
                    </div>

                    {/* Searchable State Dropdown (All 36 Indian States & UTs) */}
                    <div className="space-y-2">
                      <Label htmlFor="state">{t.register.state}</Label>
                      <SearchableCombobox
                        id="state"
                        options={INDIAN_STATES_AND_UTS}
                        value={formData.state}
                        onChange={(val) => handleInputChange("state", val)}
                        placeholder="Search state or union territory..."
                        disabled={isSubmitting}
                        otherOptionLabel="Other (Specify State)"
                      />
                    </div>

                    <div className="space-y-2 md:col-span-2">
                      <Label htmlFor="pinCode">{t.register.pinCode}</Label>
                      <Input
                        id="pinCode"
                        value={formData.pinCode}
                        onChange={(e) => handleInputChange("pinCode", e.target.value)}
                        placeholder="6-digit PIN code"
                        disabled={isSubmitting}
                      />
                    </div>
                  </div>
                </div>

                {/* Educational Details Section */}
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">{t.register.educationalDetails}</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Searchable College / Polytechnic Combobox with "Other" */}
                    <div className="space-y-2 md:col-span-2">
                      <div className="flex items-center justify-between">
                        <Label htmlFor="collegeName">{t.register.collegeName} *</Label>
                        <span className="text-[11px] text-gray-500">
                          Search by college, university, or polytechnic
                        </span>
                      </div>

                      <SearchableCombobox
                        id="collegeName"
                        options={institutionOptions}
                        value={formData.collegeName}
                        onChange={(val) => handleInputChange("collegeName", val)}
                        placeholder="Type to search College, University, or Polytechnic..."
                        otherOptionLabel="Other (Institute not in list - Enter manually)"
                        disabled={isSubmitting}
                      />

                      {/* Conditional Custom College Input when "Other" is chosen */}
                      {isOtherCollege && (
                        <div className="mt-2 pl-3 border-l-2 border-blue-500 bg-blue-50/60 p-3 rounded-r-md">
                          <Label htmlFor="customCollege" className="text-xs font-semibold text-blue-900">
                            Enter your official College / Polytechnic / Institute Name *
                          </Label>
                          <Input
                            id="customCollege"
                            value={formData.customCollege}
                            onChange={(e) => handleInputChange("customCollege", e.target.value)}
                            placeholder="e.g., Government Polytechnic, Nagpur or St. Xavier's College"
                            required
                            className="mt-1 bg-white"
                            disabled={isSubmitting}
                          />
                        </div>
                      )}
                    </div>

                    {/* Searchable Degree / Diploma Combobox with "Other" */}
                    <div className="space-y-2 md:col-span-2">
                      <Label htmlFor="degree">{t.register.degree} *</Label>
                      <SearchableCombobox
                        id="degree"
                        options={ACADEMIC_QUALIFICATIONS}
                        value={formData.degree}
                        onChange={(val) => handleInputChange("degree", val)}
                        placeholder="Select Degree or Polytechnic Diploma..."
                        otherOptionLabel="Other Degree / Diploma (Specify)"
                        disabled={isSubmitting}
                      />

                      {/* Conditional Custom Degree Input */}
                      {isOtherDegree && (
                        <div className="mt-2 pl-3 border-l-2 border-blue-500 bg-blue-50/60 p-3 rounded-r-md">
                          <Label htmlFor="customDegree" className="text-xs font-semibold text-blue-900">
                            Specify your Degree / Diploma Name *
                          </Label>
                          <Input
                            id="customDegree"
                            value={formData.customDegree}
                            onChange={(e) => handleInputChange("customDegree", e.target.value)}
                            placeholder="e.g., Post Graduate Diploma in Advanced Computing"
                            required
                            className="mt-1 bg-white"
                            disabled={isSubmitting}
                          />
                        </div>
                      )}
                    </div>

                    {/* Searchable Specialization / Branch Combobox with "Other" */}
                    <div className="space-y-2 md:col-span-2">
                      <Label htmlFor="specialization">{t.register.specialization}</Label>
                      <SearchableCombobox
                        id="specialization"
                        options={SPECIALIZATIONS_LIST}
                        value={formData.specialization}
                        onChange={(val) => handleInputChange("specialization", val)}
                        placeholder="Search specialization or branch (e.g., CSE, Mechanical, Finance)..."
                        otherOptionLabel="Other Specialization (Specify)"
                        disabled={isSubmitting}
                      />

                      {/* Conditional Custom Specialization Input */}
                      {isOtherSpecialization && (
                        <div className="mt-2 pl-3 border-l-2 border-blue-500 bg-blue-50/60 p-3 rounded-r-md">
                          <Label htmlFor="customSpecialization" className="text-xs font-semibold text-blue-900">
                            Specify your Specialization / Branch *
                          </Label>
                          <Input
                            id="customSpecialization"
                            value={formData.customSpecialization}
                            onChange={(e) => handleInputChange("customSpecialization", e.target.value)}
                            placeholder="e.g., Mechatronics & Automation"
                            required
                            className="mt-1 bg-white"
                            disabled={isSubmitting}
                          />
                        </div>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="currentYear">{t.register.currentYear}</Label>
                      <Select
                        value={formData.currentYear}
                        onValueChange={(value) => handleInputChange("currentYear", value)}
                        disabled={isSubmitting}
                      >
                        <SelectTrigger id="currentYear">
                          <SelectValue placeholder="Select year" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="1st Year">1st Year</SelectItem>
                          <SelectItem value="2nd Year">2nd Year</SelectItem>
                          <SelectItem value="3rd Year">3rd Year</SelectItem>
                          <SelectItem value="4th Year">4th Year</SelectItem>
                          <SelectItem value="Final Year">Final Year</SelectItem>
                          <SelectItem value="Graduate">Recent Graduate / Passed Out</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="enrollmentNumber">{t.register.enrollmentNumber}</Label>
                      <Input
                        id="enrollmentNumber"
                        value={formData.enrollmentNumber}
                        onChange={(e) => handleInputChange("enrollmentNumber", e.target.value)}
                        placeholder="Roll or Enrollment Number"
                        disabled={isSubmitting}
                      />
                    </div>

                    <div className="space-y-2 md:col-span-2">
                      <Label htmlFor="academicPerformance">{t.register.academicPerformance}</Label>
                      <Input
                        id="academicPerformance"
                        value={formData.academicPerformance}
                        onChange={(e) => handleInputChange("academicPerformance", e.target.value)}
                        placeholder="e.g., 8.5 CGPA or 85%"
                        disabled={isSubmitting}
                      />
                    </div>
                  </div>
                </div>

                <Button
                  type="submit"
                  className="w-full bg-blue-600 hover:bg-blue-700 h-11 text-base font-semibold"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Creating Account...
                    </>
                  ) : (
                    t.register.submit
                  )}
                </Button>
              </form>

              <div className="mt-6 text-center">
                <Link href="/login" className="text-blue-600 hover:text-blue-700 text-sm">
                  {t.register.alreadyRegistered}
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
