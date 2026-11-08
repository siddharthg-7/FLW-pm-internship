"use client"

import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { useLanguage } from "@/hooks/use-language"
import {
  MapPin,
  Clock,
  IndianRupee,
  Building,
  CheckCircle,
  ExternalLink,
  ShieldCheck,
  AlertCircle,
  Bookmark,
} from "lucide-react"
import type { ScoredInternship } from "@/features/recommendations/types"
import type { Internship } from "@/features/internships/types/internship"
import { isSafeHttpsUrl } from "@/features/internships/utils/url"

export function isValidExternalUrl(url?: string): boolean {
  if (!url || typeof url !== "string") return false
  const trimmed = url.trim()
  try {
    const parsed = new URL(trimmed)
    return (
      (parsed.protocol === "http:" || parsed.protocol === "https:") &&
      !trimmed.toLowerCase().startsWith("javascript:") &&
      !trimmed.toLowerCase().startsWith("data:")
    )
  } catch {
    return false
  }
}

interface InternshipCardProps {
  internship: (Partial<ScoredInternship> & Internship) & { isSaved?: boolean }
  onApply?: (internshipId: string) => void
  onToggleBookmark?: (internshipId: string) => void
}

export function InternshipCard({ internship, onApply, onToggleBookmark }: InternshipCardProps) {
  const { t } = useLanguage()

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
          label: "Verified Official",
          className: "bg-emerald-50 text-emerald-700 border-emerald-200",
          icon: <ShieldCheck className="h-3 w-3 mr-1 text-emerald-600" />,
        }
      case "application_link_checked":
        return {
          label: "Link Verified",
          className: "bg-cyan-50 text-cyan-700 border-cyan-200",
          icon: <CheckCircle className="h-3 w-3 mr-1 text-cyan-600" />,
        }
      case "source_checked":
        return {
          label: "Source Checked",
          className: "bg-amber-50 text-amber-700 border-amber-200",
          icon: <CheckCircle className="h-3 w-3 mr-1 text-amber-600" />,
        }
      default:
        return {
          label: "Unverified Source",
          className: "bg-muted text-muted-foreground border-border",
          icon: <AlertCircle className="h-3 w-3 mr-1 text-muted-foreground" />,
        }
    }
  }

  const formatCompensation = () => {
    if (internship.compensation) {
      if (!internship.compensation.isPaid || internship.compensation.amount === 0) {
        return "Unpaid"
      }
      return `₹${internship.compensation.amount?.toLocaleString("en-IN")}/${internship.compensation.period}`
    }
    return internship.stipend || "Stipend not disclosed"
  }

  const verification = getVerificationBadge()
  const applicationUrl = internship.provenance?.officialApplicationUrl
  const hasValidUrl = isSafeHttpsUrl(applicationUrl)

  const getApplyButtonDetails = () => {
    if (!hasValidUrl) {
      return {
        enabled: false,
        label: "Application link pending verification",
      }
    }

    const verificationStatus = internship.provenance?.verificationStatus ?? "unverified"
    const sourceType = internship.provenance?.sourceType

    if (verificationStatus === "independently_verified" || sourceType === "government_portal") {
      return {
        enabled: true,
        label: "Apply on Official Portal",
      }
    }
    if (verificationStatus === "application_link_checked" || sourceType === "partner") {
      return {
        enabled: true,
        label: "Apply on Partner Portal",
      }
    }
    return {
      enabled: true,
      label: "Apply on External Portal",
    }
  }

  const applyButton = getApplyButtonDetails()

  return (
    <Card className="w-full hover:shadow-md transition-shadow">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-lg leading-tight text-balance">
              <Link
                href={`/internships/${internship.id}`}
                className="hover:text-blue-600 transition-colors"
              >
                {internship.title}
              </Link>
            </h3>
            <div className="flex items-center gap-1 mt-1 text-muted-foreground">
              <Building className="h-4 w-4 flex-shrink-0" />
              <span className="text-sm truncate">{internship.organization}</span>
              {internship.organizationType && (
                <span className="text-xs text-muted-foreground capitalize">
                  ({internship.organizationType})
                </span>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex flex-col items-end gap-1.5">
              <Badge className={getModeColor(workMode)} variant="secondary">
                {workMode}
              </Badge>
              <Badge
                variant="outline"
                className={`text-[11px] px-1.5 py-0.5 flex items-center ${verification.className}`}
              >
                {verification.icon}
                {verification.label}
              </Badge>
            </div>
            {onToggleBookmark && (
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-muted-foreground hover:text-blue-600 focus-visible:ring-1"
                onClick={(e) => {
                  e.preventDefault()
                  e.stopPropagation()
                  onToggleBookmark(internship.id)
                }}
                title={internship.isSaved ? "Remove bookmark" : "Save opportunity"}
                aria-label={internship.isSaved ? "Remove bookmark" : "Save opportunity"}
              >
                <Bookmark
                  className={`h-4 w-4 ${
                    internship.isSaved
                      ? "fill-blue-600 text-blue-600"
                      : "text-gray-400 hover:text-blue-600"
                  }`}
                />
              </Button>
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Location, Duration, Schedule, and Compensation */}
        <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
          {internship.location && (
            <div className="flex items-center gap-1">
              <MapPin className="h-4 w-4" />
              <span>{internship.location}</span>
            </div>
          )}
          <div className="flex items-center gap-1">
            <Clock className="h-4 w-4" />
            <span>
              {internship.duration}
              {internship.workSchedule && ` • ${internship.workSchedule.replace("_", " ")}`}
            </span>
          </div>
          <div className="flex items-center gap-1">
            <IndianRupee className="h-4 w-4" />
            <span>{formatCompensation()}</span>
          </div>
        </div>

        {/* Description */}
        <p className="text-sm text-muted-foreground text-pretty line-clamp-2">
          {internship.description}
        </p>

        {/* Scoring Coverage & Match Reasons */}
        <div className="space-y-2">
          {internship.scoreBreakdown?.coverage && (
            <div className="text-xs text-muted-foreground flex items-center justify-between">
              <span>{internship.scoreBreakdown.coverage.summary}</span>
              <span className="font-semibold text-blue-600">{internship.score}% match</span>
            </div>
          )}

          {internship.matchReasons && internship.matchReasons.length > 0 && (
            <div className="space-y-1">
              <div className="flex items-center gap-1 text-sm font-medium text-green-700">
                <CheckCircle className="h-4 w-4" />
                {t.match}:
              </div>
              <div className="flex flex-wrap gap-1">
                {internship.matchReasons.map((reason, index) => (
                  <Badge
                    key={index}
                    variant="outline"
                    className="text-xs bg-green-50 text-green-700 border-green-200"
                  >
                    {reason}
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Actions: View Details and External Application Button */}
        <div className="flex flex-col sm:flex-row items-center gap-2 pt-2">
          <Button asChild variant="outline" size="sm" className="w-full sm:w-auto flex-1">
            <Link href={`/internships/${internship.id}`}>
              View Details
            </Link>
          </Button>

          {applyButton.enabled ? (
            <Button
              asChild
              className="w-full sm:w-auto flex-1"
              size="sm"
              onClick={() => onApply?.(internship.id)}
            >
              <a
                href={applicationUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-1.5"
              >
                <span className="truncate">{applyButton.label}</span>
                <ExternalLink className="h-4 w-4 flex-shrink-0" />
              </a>
            </Button>
          ) : (
            <Button disabled className="w-full sm:w-auto flex-1" size="sm" variant="outline">
              <span className="truncate">{applyButton.label}</span>
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
