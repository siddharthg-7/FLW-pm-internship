import { notFound } from "next/navigation"
import Link from "next/link"
import { Header } from "@/components/header"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { getDatabaseInternshipById } from "@/features/internships/services/internship-service"
import { isSafeHttpsUrl } from "@/features/internships/utils/url"
import { getSession } from "@/features/authentication/lib/session"
import { getStudentProfileByUserId } from "@/features/student/lib/profile"
import { prisma } from "@/lib/db"
import { DetailsBookmarkButton } from "@/components/internships/details-bookmark-button"
import {
  Building,
  MapPin,
  Clock,
  IndianRupee,
  Calendar,
  ShieldCheck,
  CheckCircle,
  AlertCircle,
  ExternalLink,
  ArrowLeft,
  GraduationCap,
  Sparkles,
  Info,
  Check,
} from "lucide-react"

interface InternshipPageProps {
  params: {
    id: string
  }
}

export default async function InternshipDetailPage({ params }: InternshipPageProps) {
  const session = await getSession()
  const isAdminViewer =
    session?.user?.isActive &&
    (session.user.role === "ADMIN" || (session.user.role as string) === "SUPER_ADMIN")

  const internship = await getDatabaseInternshipById(params.id, {
    includeUnpublished: Boolean(isAdminViewer),
  })

  if (!internship) {
    notFound()
  }

  // Check if authenticated student has already saved this internship
  let initialSaved = false
  if (session?.user && session.user.role === "STUDENT") {
    const studentProfile = await getStudentProfileByUserId(session.user.id)
    if (studentProfile) {
      const saved = await prisma.savedInternship.findUnique({
        where: {
          studentProfileId_internshipId: {
            studentProfileId: studentProfile.id,
            internshipId: internship.id,
          },
        },
      })
      initialSaved = Boolean(saved)
    }
  }

  const workMode = internship.workMode ?? internship.type ?? "onsite"
  const getModeColor = (mode: string) => {
    switch (mode) {
      case "remote":
        return "bg-green-100 text-green-800"
      case "hybrid":
        return "bg-blue-100 text-blue-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const getVerificationBadge = () => {
    const status = internship.provenance?.verificationStatus ?? "unverified"
    switch (status) {
      case "independently_verified":
        return {
          label: "Verified Official Listing",
          className: "bg-emerald-50 text-emerald-700 border-emerald-300",
          icon: <ShieldCheck className="h-4 w-4 mr-1.5 text-emerald-600" />,
          description:
            "This opportunity has been independently verified against official government or institutional records.",
        }
      case "application_link_checked":
        return {
          label: "Application Link Checked",
          className: "bg-cyan-50 text-cyan-700 border-cyan-300",
          icon: <CheckCircle className="h-4 w-4 mr-1.5 text-cyan-600" />,
          description:
            "The external application link has been confirmed active and points to an official partner domain.",
        }
      case "source_checked":
        return {
          label: "Source Domain Checked",
          className: "bg-amber-50 text-amber-700 border-amber-300",
          icon: <CheckCircle className="h-4 w-4 mr-1.5 text-amber-600" />,
          description:
            "The publishing entity has been verified, but students should review the portal terms.",
        }
      default:
        return {
          label: "Unverified Listing",
          className: "bg-gray-50 text-gray-700 border-gray-300",
          icon: <AlertCircle className="h-4 w-4 mr-1.5 text-gray-500" />,
          description:
            "This opportunity has not yet completed full editorial verification. Verify terms independently before applying.",
        }
    }
  }

  const verification = getVerificationBadge()
  const applicationUrl = internship.provenance?.officialApplicationUrl
  const hasSafeUrl = isSafeHttpsUrl(applicationUrl)

  const formatCompensation = () => {
    if (internship.compensation) {
      if (!internship.compensation.isPaid || internship.compensation.amount === 0) {
        return "Unpaid / Volunteer"
      }
      return `₹${internship.compensation.amount?.toLocaleString("en-IN")} / ${internship.compensation.period}`
    }
    return internship.stipend || "Stipend not disclosed"
  }

  const formatDeadline = (deadlineStr?: string) => {
    if (!deadlineStr) return "Rolling admissions / Open"
    try {
      const date = new Date(deadlineStr)
      if (isNaN(date.getTime())) return deadlineStr
      return date.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    } catch {
      return deadlineStr
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Header />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-8">
        {/* Navigation / Breadcrumb */}
        <div className="mb-6">
          <Button asChild variant="ghost" size="sm" className="gap-2 text-muted-foreground hover:text-foreground">
            <Link href="/">
              <ArrowLeft className="h-4 w-4" />
              Back to Internship Catalog
            </Link>
          </Button>
        </div>

        {/* Header Hero Card */}
        <Card className="mb-6 shadow-sm border-gray-200">
          <CardHeader className="pb-4">
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge className={getModeColor(workMode)} variant="secondary">
                    {workMode.toUpperCase()}
                  </Badge>
                  {internship.organizationType && (
                    <Badge variant="outline" className="capitalize text-xs">
                      {internship.organizationType}
                    </Badge>
                  )}
                  {internship.engagementType && (
                    <Badge variant="outline" className="capitalize text-xs">
                      {internship.engagementType.replace("_", "-")}
                    </Badge>
                  )}
                </div>

                <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">
                  {internship.title}
                </h1>

                <div className="flex items-center gap-2 text-muted-foreground">
                  <Building className="h-5 w-5 text-gray-500 flex-shrink-0" />
                  <span className="font-medium text-gray-800 text-lg">{internship.organization}</span>
                </div>
              </div>

              {/* Action Buttons: Bookmark */}
              <div className="flex items-center gap-3">
                <DetailsBookmarkButton internshipId={internship.id} initialSaved={initialSaved} />
              </div>
            </div>
          </CardHeader>

          {/* Quick Metrics Strip */}
          <CardContent className="pt-2 border-t border-gray-100 bg-gray-50/50 rounded-b-lg">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-2">
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-blue-600 flex-shrink-0" />
                <div>
                  <p className="text-xs text-muted-foreground">Location</p>
                  <p className="text-sm font-medium text-gray-900 truncate">
                    {internship.location || "Flexible"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-blue-600 flex-shrink-0" />
                <div>
                  <p className="text-xs text-muted-foreground">Duration</p>
                  <p className="text-sm font-medium text-gray-900 truncate">
                    {internship.duration}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <IndianRupee className="h-4 w-4 text-blue-600 flex-shrink-0" />
                <div>
                  <p className="text-xs text-muted-foreground">Stipend</p>
                  <p className="text-sm font-medium text-gray-900 truncate">
                    {formatCompensation()}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-blue-600 flex-shrink-0" />
                <div>
                  <p className="text-xs text-muted-foreground">Application Deadline</p>
                  <p className="text-sm font-medium text-gray-900 truncate">
                    {formatDeadline(internship.applicationDeadline)}
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Verification Status Banner */}
        <div
          className={`mb-6 p-4 rounded-lg border flex items-start gap-3 ${verification.className}`}
        >
          {verification.icon}
          <div>
            <div className="font-semibold text-sm flex items-center gap-2">
              <span>{verification.label}</span>
              {internship.provenance?.sourceOrganization && (
                <span className="text-xs opacity-75 font-normal">
                  • Source: {internship.provenance.sourceOrganization}
                </span>
              )}
            </div>
            <p className="text-xs mt-1 leading-relaxed">{verification.description}</p>
          </div>
        </div>

        {/* Main Details Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          {/* Left Column: Description, Responsibilities, Education */}
          <div className="lg:col-span-2 space-y-6">
            {/* Description */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg font-semibold flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-blue-600" />
                  About the Opportunity
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-700 leading-relaxed whitespace-pre-line text-sm sm:text-base">
                  {internship.description}
                </p>
              </CardContent>
            </Card>

            {/* Education Eligibility */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg font-semibold flex items-center gap-2">
                  <GraduationCap className="h-5 w-5 text-blue-600" />
                  Educational Eligibility
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {internship.mandatoryEducation && internship.mandatoryEducation.length > 0 && (
                  <div>
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
                      Mandatory Qualifications
                    </h4>
                    <ul className="space-y-1.5">
                      {internship.mandatoryEducation.map((edu: string, idx: number) => (
                        <li key={idx} className="flex items-center gap-2 text-sm text-gray-800">
                          <Check className="h-4 w-4 text-emerald-600 flex-shrink-0" />
                          <span>{edu}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {internship.preferredEducation && internship.preferredEducation.length > 0 && (
                  <div>
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
                      Preferred Qualifications
                    </h4>
                    <ul className="space-y-1.5">
                      {internship.preferredEducation.map((edu: string, idx: number) => (
                        <li key={idx} className="flex items-center gap-2 text-sm text-gray-700">
                          <Check className="h-4 w-4 text-blue-500 flex-shrink-0" />
                          <span>{edu}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {internship.eligibleAcademicYears && internship.eligibleAcademicYears.length > 0 && (
                  <div>
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
                      Eligible Academic Years
                    </h4>
                    <div className="flex flex-wrap gap-1.5">
                      {internship.eligibleAcademicYears.map((year, idx) => (
                        <Badge key={idx} variant="outline" className="bg-gray-50 text-gray-800">
                          {year}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Skills */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg font-semibold flex items-center gap-2">
                  <CheckCircle className="h-5 w-5 text-blue-600" />
                  Required & Relevant Skills
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {internship.requiredSkills && internship.requiredSkills.length > 0 ? (
                    internship.requiredSkills.map((skill, idx) => (
                      <Badge
                        key={idx}
                        variant="secondary"
                        className="bg-blue-50 text-blue-800 border-blue-200 text-sm px-3 py-1 font-medium"
                      >
                        {skill}
                      </Badge>
                    ))
                  ) : (
                    <p className="text-sm text-muted-foreground">No specific skill prerequisites required.</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right Column: Application Portal Box & Provenance */}
          <div className="space-y-6">
            {/* Apply Action Card */}
            <Card className="border-blue-200 shadow-sm">
              <CardHeader className="pb-3 bg-blue-50/50 rounded-t-lg">
                <CardTitle className="text-base font-semibold text-blue-900">
                  Ready to Apply?
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4 space-y-4">
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Our platform helps you discover and evaluate internships. Final applications are
                  submitted externally on the organization&apos;s official portal.
                </p>

                {hasSafeUrl ? (
                  <Button asChild size="lg" className="w-full gap-2 bg-blue-600 hover:bg-blue-700">
                    <a
                      href={applicationUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <span>Apply on Official Portal</span>
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  </Button>
                ) : (
                  <div className="space-y-2">
                    <Button disabled size="lg" variant="outline" className="w-full">
                      Application Link Pending Verification
                    </Button>
                    <p className="text-[11px] text-amber-700">
                      The official application link for this listing is currently undergoing validation.
                    </p>
                  </div>
                )}

                <div className="p-3 bg-gray-50 rounded-md border border-gray-200 text-xs space-y-1.5 text-gray-600">
                  <div className="flex items-center gap-1.5 font-medium text-gray-800">
                    <Info className="h-3.5 w-3.5 text-blue-600" />
                    <span>Application Safety Advisory</span>
                  </div>
                  <p className="text-[11px] leading-relaxed">
                    Always confirm you are on the legitimate official host domain. Never pay any fee or deposit for internship opportunities.
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Provenance & Verification Metadata */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold text-gray-900">
                  Listing Provenance
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5 text-xs text-gray-600">
                <div className="flex justify-between py-1 border-b border-gray-100">
                  <span className="text-muted-foreground">Source Provider:</span>
                  <span className="font-medium text-gray-900">
                    {internship.provenance?.sourceOrganization || "Official Partner Directory"}
                  </span>
                </div>

                <div className="flex justify-between py-1 border-b border-gray-100">
                  <span className="text-muted-foreground">Source Type:</span>
                  <span className="font-medium text-gray-900 capitalize">
                    {internship.provenance?.sourceType?.replace("_", " ") || "Portal"}
                  </span>
                </div>

                <div className="flex justify-between py-1 border-b border-gray-100">
                  <span className="text-muted-foreground">Audit Status:</span>
                  <span className="font-medium text-gray-900 capitalize">
                    {internship.provenance?.verificationStatus?.replace("_", " ") || "Audited"}
                  </span>
                </div>

                {internship.provenance?.lastVerifiedAt && (
                  <div className="flex justify-between py-1 border-b border-gray-100">
                    <span className="text-muted-foreground">Last Verified:</span>
                    <span className="font-medium text-gray-900">
                      {new Date(internship.provenance.lastVerifiedAt).toLocaleDateString("en-IN")}
                    </span>
                  </div>
                )}

                <div className="flex justify-between py-1">
                  <span className="text-muted-foreground">Catalog ID:</span>
                  <span className="font-mono text-[11px] text-gray-500">{internship.id}</span>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>

      <footer className="bg-gray-900 text-white py-8 mt-auto">
        <div className="max-w-5xl mx-auto px-4 text-center text-xs text-gray-400">
          <p>© 2024 PM Internship Scheme Discovery Platform. All rights reserved.</p>
        </div>
      </footer>
    </div>
  )
}
