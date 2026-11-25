"use client"

import { useRouter } from "next/navigation"
import { ArrowLeft } from "lucide-react"

interface BackButtonProps {
  label?: string
  fallbackHref?: string
  className?: string
}

export function BackButton({
  label = "Back",
  fallbackHref = "/",
  className = "",
}: BackButtonProps) {
  const router = useRouter()

  const handleBack = () => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back()
    } else {
      router.push(fallbackHref)
    }
  }

  return (
    <button
      type="button"
      onClick={handleBack}
      className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-xs sm:text-sm font-medium text-[#0f2b48] bg-white/90 hover:bg-white border border-slate-200 shadow-xs hover:shadow-sm transition-all duration-200 group ${className}`}
    >
      <ArrowLeft className="w-4 h-4 text-[#0f2b48] transition-transform duration-200 group-hover:-translate-x-0.5" />
      <span>{label}</span>
    </button>
  )
}
