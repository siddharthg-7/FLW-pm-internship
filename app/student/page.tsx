import { redirect } from "next/navigation"
import { getSession } from "@/features/authentication/lib/session"
import {
  getStudentProfileByUserId,
  adaptStudentProfileToRecommendationProfile,
} from "@/features/student/lib/profile"
import { getDatabaseScoredRecommendations } from "@/features/internships/services/internship-service"
import { Header } from "@/components/header"
import { StudentDashboardView } from "@/components/student/student-dashboard-view"

export const metadata = {
  title: "Student Dashboard | PM Internship Scheme",
  description: "Personalized internship recommendations and profile management.",
}

export default async function StudentDashboardPage() {
  const session = await getSession()

  // 1. Strict server-side authorization: only authenticated students
  if (!session?.user || session.user.role !== "STUDENT") {
    redirect("/login?redirect=/student")
  }

  // 2. Fetch full student profile graph
  const studentProfile = await getStudentProfileByUserId(session.user.id)
  if (!studentProfile) {
    redirect("/login?redirect=/student")
  }

  // 3. Adapt profile and compute ranked recommendations
  const adaptedProfile = adaptStudentProfileToRecommendationProfile(studentProfile)
  const scoredRecommendations = await getDatabaseScoredRecommendations(adaptedProfile)

  // 4. Map saved status
  const savedIds = new Set(studentProfile.savedInternships?.map((s) => s.internshipId) || [])
  const enrichedRecommendations = scoredRecommendations.map((item) => ({
    ...item,
    isSaved: savedIds.has(item.id),
  }))

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Header />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <StudentDashboardView
          studentProfile={studentProfile}
          recommendations={enrichedRecommendations}
        />
      </main>

      <footer className="bg-gray-900 text-white py-8 mt-auto">
        <div className="max-w-7xl mx-auto px-4 text-center text-xs text-gray-400">
          <p>© {new Date().getFullYear()} PM Internship Scheme Discovery Platform. All rights reserved.</p>
        </div>
      </footer>
    </div>
  )
}
