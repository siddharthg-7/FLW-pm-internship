"use client"

import { useState } from "react"
import Link from "next/link"
import { InternshipCard } from "@/components/internship-card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Bookmark, Sparkles, ArrowLeft, AlertCircle } from "lucide-react"
import type { Internship } from "@/features/internships/types/internship"
import { toggleSaveInternshipAction } from "@/features/student/actions"
import { toast } from "sonner"

interface SavedInternshipsViewProps {
  initialSavedInternships: Internship[]
}

export function SavedInternshipsView({
  initialSavedInternships,
}: SavedInternshipsViewProps) {
  const [savedItems, setSavedItems] = useState<Internship[]>(initialSavedInternships)
  const [removingId, setRemovingId] = useState<string | null>(null)

  const handleToggleBookmark = async (internshipId: string) => {
    setRemovingId(internshipId)
    // Find item to allow rollback on failure
    const targetItem = savedItems.find((i) => i.id === internshipId)
    // Optimistic removal
    setSavedItems((prev) => prev.filter((i) => i.id !== internshipId))

    try {
      const result = await toggleSaveInternshipAction(internshipId)
      if (!result.success) {
        // Rollback
        if (targetItem) {
          setSavedItems((prev) => [targetItem, ...prev])
        }
        toast.error(result.error || "Unable to update bookmark.")
        return
      }

      if (!result.saved) {
        toast.info("Removed from saved bookmarks.")
      }
    } catch {
      // Rollback
      if (targetItem) {
        setSavedItems((prev) => [targetItem, ...prev])
      }
      toast.error("Failed to remove bookmark.")
    } finally {
      setRemovingId(null)
    }
  }

  const today = new Date().toISOString().split("T")[0]
  const activeCount = savedItems.filter(
    (i) => !i.applicationDeadline || i.applicationDeadline >= today
  ).length
  const expiredCount = savedItems.length - activeCount

  return (
    <div className="space-y-6">
      {/* Top Navigation & Breadcrumbs */}
      <div className="flex items-center justify-between">
        <Button asChild variant="ghost" size="sm" className="gap-2 text-muted-foreground hover:text-foreground">
          <Link href="/">
            <ArrowLeft className="h-4 w-4" />
            Back to Opportunities
          </Link>
        </Button>
      </div>

      {/* Header Banner */}
      <div className="bg-white rounded-lg border border-gray-200 p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-blue-50 text-blue-600 rounded-lg">
              <Bookmark className="h-6 w-6 fill-blue-600" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Saved Internships</h1>
              <p className="text-sm text-gray-500">
                Track and manage opportunities you have bookmarked for application.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Badge variant="secondary" className="px-3 py-1 text-sm bg-blue-50 text-blue-700 border-blue-200">
              {savedItems.length} {savedItems.length === 1 ? "Saved Opportunity" : "Saved Opportunities"}
            </Badge>
            {expiredCount > 0 && (
              <Badge variant="outline" className="px-2.5 py-1 text-xs text-amber-700 bg-amber-50 border-amber-200">
                {expiredCount} Expired
              </Badge>
            )}
          </div>
        </div>
      </div>

      {/* Saved Opportunities List */}
      {savedItems.length === 0 ? (
        <div className="bg-white rounded-lg border border-gray-200 p-12 text-center shadow-sm">
          <div className="h-16 w-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4 text-gray-400">
            <Bookmark className="h-8 w-8" />
          </div>
          <h2 className="text-lg font-semibold text-gray-900 mb-2">No Saved Internships Yet</h2>
          <p className="text-sm text-gray-500 max-w-md mx-auto mb-6">
            Browse our catalog of verified opportunities and bookmark the ones that match your
            academic qualifications to review and apply later.
          </p>
          <Button asChild className="gap-2 bg-blue-600 hover:bg-blue-700">
            <Link href="/">
              <Sparkles className="h-4 w-4" />
              Explore Opportunities
            </Link>
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          {savedItems.map((internship) => {
            const isExpired =
              Boolean(internship.applicationDeadline) &&
              (internship.applicationDeadline as string) < today

            return (
              <div key={internship.id} className="relative">
                {isExpired && (
                  <div className="mb-2 p-2 bg-amber-50 border border-amber-200 rounded-md flex items-center gap-2 text-xs text-amber-800">
                    <AlertCircle className="h-4 w-4 flex-shrink-0 text-amber-600" />
                    <span>
                      The application deadline for this internship has passed (
                      {internship.applicationDeadline}). Applications may no longer be accepted.
                    </span>
                  </div>
                )}
                <InternshipCard
                  internship={{
                    ...internship,
                    isSaved: true,
                  }}
                  onToggleBookmark={handleToggleBookmark}
                />
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
