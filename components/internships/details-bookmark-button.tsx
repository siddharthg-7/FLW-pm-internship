"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Bookmark } from "lucide-react"
import { toggleSaveInternshipAction } from "@/features/student/actions"
import { toast } from "sonner"

interface DetailsBookmarkButtonProps {
  internshipId: string
  initialSaved?: boolean
}

export function DetailsBookmarkButton({
  internshipId,
  initialSaved = false,
}: DetailsBookmarkButtonProps) {
  const [isSaved, setIsSaved] = useState(initialSaved)
  const [loading, setLoading] = useState(false)

  const handleToggle = async () => {
    setLoading(true)
    try {
      const result = await toggleSaveInternshipAction(internshipId)
      if (!result.success) {
        if (
          result.error?.includes("Authentication required") ||
          result.error?.includes("Unauthorized")
        ) {
          toast.error("Please sign in as a student to save this opportunity.", {
            action: {
              label: "Sign In",
              onClick: () => {
                window.location.href = `/login?redirect=/internships/${internshipId}`
              },
            },
          })
        } else {
          toast.error(result.error || "Failed to update bookmark.")
        }
        return
      }

      const nextSaved = Boolean(result.saved)
      setIsSaved(nextSaved)
      if (nextSaved) {
        toast.success("Saved to your bookmarks!")
      } else {
        toast.info("Bookmark removed.")
      }
    } catch {
      toast.error("An error occurred while updating bookmarks.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <Button
      variant={isSaved ? "default" : "outline"}
      size="sm"
      onClick={handleToggle}
      disabled={loading}
      className={`gap-2 ${
        isSaved ? "bg-blue-600 hover:bg-blue-700 text-white" : "border-gray-300"
      }`}
      aria-label={isSaved ? "Remove from bookmarks" : "Save opportunity"}
    >
      <Bookmark className={`h-4 w-4 ${isSaved ? "fill-white" : ""}`} />
      <span>{isSaved ? "Saved" : "Save Opportunity"}</span>
    </Button>
  )
}
