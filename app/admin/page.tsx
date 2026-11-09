import { getSession } from "@/features/authentication/lib/session"
import { redirect } from "next/navigation"
import { AdminPortalView } from "@/components/admin/admin-portal-view"

export const metadata = {
  title: "Admin Portal | Prime Minister's Internship Scheme",
  description: "Official administrative dashboard for opportunity verification and lifecycle management.",
}

export default async function AdminPage() {
  const session = await getSession()

  // 1. Unauthenticated users redirected to login
  if (!session || !session.user) {
    redirect("/login?redirect=/admin")
  }

  // 2. Non-admin users forbidden from accessing administrative console
  if (session.user.role !== "ADMIN" || !session.user.isActive) {
    redirect("/")
  }

  return (
    <AdminPortalView
      adminUser={{
        id: session.user.id,
        email: session.user.email,
        role: session.user.role,
      }}
    />
  )
}
