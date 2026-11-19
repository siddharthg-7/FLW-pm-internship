"use client"

import { useState } from "react"
import Link from "next/link"
import { InternshipCard } from "@/components/internship-card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import {
  GraduationCap,
  Sparkles,
  Bookmark,
  MapPin,
  Building,
  CheckCircle2,
  BookOpen,
  ArrowRight,
  UserCheck,
} from "lucide-react"
import type { FullStudentProfile } from "@/features/student/lib/profile"
import type { ScoredInternship } from "@/features/recommendations/types"
import { toggleSaveInternshipAction } from "@/features/student/actions"
import { toast } from "sonner"

interface StudentDashboardViewProps {
  studentProfile: FullStudentProfile
  recommendations: (ScoredInternship & { isSaved?: boolean })[]
}

export function StudentDashboardView({
  studentProfile,
  recommendations: initialRecommendations,
}: StudentDashboardViewProps) {
  const [recommendations, setRecommendations] = useState(initialRecommendations)
  const savedCount = studentProfile.savedInternships?.length || 0

  const handleToggleBookmark = async (internshipId: string) => {
    // Optimistic toggle
    setRecommendations((prev) =>
      prev.map((item) =>
        item.id === internshipId ? { ...item, isSaved: !item.isSaved } : item
      )
    )

    try {
      const result = await toggleSaveInternshipAction(internshipId)
      if (!result.success) {
        // Rollback
        setRecommendations((prev) =>
          prev.map((item) =>
            item.id === internshipId ? { ...item, isSaved: !item.isSaved } : item
          )
        )
        toast.error(result.error || "Unable to update bookmark.")
        return
      }

      if (result.saved) {
        toast.success("Internship saved to bookmarks!")
      } else {
        toast.info("Removed from bookmarks.")
      }
    } catch {
      // Rollback
      setRecommendations((prev) =>
        prev.map((item) =>
          item.id === internshipId ? { ...item, isSaved: !item.isSaved } : item
        )
      )
      toast.error("Failed to update bookmark.")
    }
  }

  const academic = studentProfile.academic

  return (
    <div className="space-y-8">
      {/* 1. Header Profile Banner */}
      <Card className="border border-blue-100 bg-linear-to-r from-blue-50 via-indigo-50/50 to-white shadow-xs overflow-hidden">
        <CardContent className="p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="flex items-start gap-4">
              <div className="w-14 h-14 rounded-2xl bg-blue-600 text-white flex items-center justify-center font-bold text-xl shadow-md shadow-blue-500/20 shrink-0">
                {studentProfile.fullName?.charAt(0).toUpperCase() || "S"}
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-2xl font-bold text-gray-900">
                    Welcome back, {studentProfile.fullName}
                  </h1>
                  <Badge variant="outline" className="border-blue-300 text-blue-700 bg-white">
                    <UserCheck className="w-3 h-3 mr-1" /> Student
                  </Badge>
                </div>
                <div className="flex items-center gap-3 text-xs sm:text-sm text-gray-600 flex-wrap">
                  {academic?.degree && (
                    <span className="flex items-center gap-1 font-medium text-gray-800">
                      <GraduationCap className="w-4 h-4 text-blue-600" />
                      {academic.degree} {academic.specialization ? `(${academic.specialization})` : ""}
                    </span>
                  )}
                  {academic?.collegeName && (
                    <span className="flex items-center gap-1">
                      <Building className="w-3.5 h-3.5 text-gray-400" />
                      {academic.collegeName}
                    </span>
                  )}
                  {studentProfile.state && (
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-gray-400" />
                      {studentProfile.state}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="flex items-center gap-3 shrink-0">
              <Link href="/student/saved">
                <Button variant="outline" className="gap-2 border-gray-300 bg-white hover:bg-gray-50">
                  <Bookmark className="w-4 h-4 text-blue-600" />
                  <span>Saved Bookmarks</span>
                  {savedCount > 0 && (
                    <Badge variant="secondary" className="ml-1 px-1.5 py-0.2 text-xs">
                      {savedCount}
                    </Badge>
                  )}
                </Button>
              </Link>
              <Link href="/#internship-form">
                <Button className="bg-blue-600 hover:bg-blue-700 gap-1.5 shadow-xs">
                  <span>Browse All</span>
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
            </div>
          </div>

          {/* Academic Summary Strip */}
          <div className="mt-6 pt-5 border-t border-gray-200/60 grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
            <div className="p-2.5 rounded-xl bg-white/80 border border-gray-100">
              <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider block">
                Academic Year
              </span>
              <span className="text-sm font-bold text-gray-900">
                {academic?.currentYear || "Not Specified"}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-white/80 border border-gray-100">
              <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider block">
                Score / GPA
              </span>
              <span className="text-sm font-bold text-gray-900">
                {academic?.academicScoreValue
                  ? `${academic.academicScoreValue} ${academic.academicScoreType || ""}`
                  : "N/A"}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-white/80 border border-gray-100">
              <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider block">
                Mapped Skills
              </span>
              <span className="text-sm font-bold text-blue-600">
                {studentProfile.skills?.length || 0} Skills
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-white/80 border border-gray-100">
              <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider block">
                Recommended For You
              </span>
              <span className="text-sm font-bold text-emerald-600">
                {recommendations.length} Matches
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 2. Personalized Matched Opportunities Feed */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-blue-100 text-blue-600">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-900">AI-Matched Opportunities</h2>
              <p className="text-xs sm:text-sm text-gray-500">
                Ranked and filtered against your academic qualifications, degree, and skills.
              </p>
            </div>
          </div>
          <Badge variant="outline" className="border-gray-200 bg-white">
            {recommendations.length} Available
          </Badge>
        </div>

        {recommendations.length === 0 ? (
          <Card className="border-dashed p-8 text-center bg-gray-50/50">
            <BookOpen className="w-10 h-10 text-gray-400 mx-auto mb-3" />
            <h3 className="text-base font-semibold text-gray-800">No active opportunities match yet</h3>
            <p className="text-sm text-gray-500 max-w-md mx-auto mt-1 mb-4">
              Try exploring the full directory or check back as new ministry and PSU opportunities are published.
            </p>
            <Link href="/#internship-form">
              <Button variant="outline" className="border-blue-600 text-blue-600 hover:bg-blue-50">
                Browse Full Database
              </Button>
            </Link>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {recommendations.map((item) => (
              <InternshipCard
                key={item.id}
                internship={item}
                onApply={() => {}}
                onToggleBookmark={handleToggleBookmark}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
