import type React from "react"
import type { Metadata } from "next"
import { GeistSans } from "geist/font/sans"
import { GeistMono } from "geist/font/mono"
import { Analytics } from "@vercel/analytics/next"
import { LanguageProvider } from "@/hooks/use-language"
import { Toaster } from "@/components/ui/sonner"
import { Suspense } from "react"
import { headers, cookies } from "next/headers"
import "./globals.css"

export const metadata: Metadata = {
  title: "PM Internship Scheme - AI-Powered Recommendations",
  description:
    "Find your perfect internship match with AI-powered recommendations. Connect with top organizations under the PM Internship Scheme.",
  generator: "v0.app",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const headersList = headers()
  const cookiesList = cookies()
  const initialLang =
    headersList.get("x-next-locale") ||
    cookiesList.get("NEXT_LOCALE")?.value ||
    "en"

  return (
    <html lang={initialLang} suppressHydrationWarning>
      <body className={`font-sans ${GeistSans.variable} ${GeistMono.variable}`}>
        <Suspense fallback={<div>Loading...</div>}>
          <LanguageProvider initialLanguage={initialLang}>{children}</LanguageProvider>
          <Toaster position="top-right" richColors />
          {process.env.VERCEL === "1" && <Analytics />}
        </Suspense>
      </body>
    </html>
  )
}
