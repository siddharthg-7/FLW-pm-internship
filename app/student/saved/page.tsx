import { redirect } from "next/navigation"
import { getSession } from "@/features/authentication/lib/session"
import { getStudentProfileByUserId, getSavedInternships } from "@/features/student/lib/profile"
import { Header } from "@/components/header"
import { SavedInternshipsView } from "@/components/student/saved-internships-view"

export const metadata = {
  title: "Saved Internships | PM Internship Scheme",
  description: "View and manage your saved and bookmarked internship opportunities.",
}

export default async function SavedInternshipsPage() {
  const session = await getSession()

  // Strict server-side authorization: only authenticated students can access
  if (!session?.user || session.user.role !== "STUDENT") {
    redirect("/login?redirect=/student/saved")
  }

  const studentProfile = await getStudentProfileByUserId(session.user.id)
  if (!studentProfile) {
    redirect("/login?redirect=/student/saved")
  }

  const savedInternships = await getSavedInternships(studentProfile.id)

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Header />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-8">
        <SavedInternshipsView initialSavedInternships={savedInternships} />
      </main>

      <footer className="bg-gray-900 text-white py-8 mt-auto">
        <div className="max-w-5xl mx-auto px-4 text-center text-xs text-gray-400">
          <p>© 2024 PM Internship Scheme Discovery Platform. All rights reserved.</p>
        </div>
      </footer>
    </div>
  )
}
