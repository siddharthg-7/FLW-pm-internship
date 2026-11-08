import React from 'react'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { getSession } from '@/features/authentication/lib/session'
import { Header } from '@/components/header'
import { Button } from '@/components/ui/button'

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await getSession()

  if (!session || !session.user) {
    redirect('/login?redirect=/admin')
  }

  if (session.user.role !== 'ADMIN' || !session.user.isActive) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="container mx-auto px-4 py-16 flex flex-col items-center justify-center text-center">
          <div className="max-w-md p-8 border rounded-lg bg-card shadow-sm space-y-4">
            <h1 className="text-2xl font-bold text-destructive">403 - Forbidden</h1>
            <p className="text-muted-foreground text-sm">
              You do not have administrative privileges to access this area. If you believe this is an error, please contact your system administrator.
            </p>
            <div className="pt-4">
              <Button asChild variant="outline">
                <Link href="/">Return to Home</Link>
              </Button>
            </div>
          </div>
        </main>
      </div>
    )
  }

  return <>{children}</>
}
