"use client"

import { useLanguage } from "@/hooks/use-language"
import { Button } from "@/components/ui/button"
import { ArrowRight } from "lucide-react"

export function HeroSection() {
  const { t } = useLanguage()

  const scrollToForm = () => {
    const formSection = document.getElementById("internship-form")
    if (formSection) {
      formSection.scrollIntoView({ behavior: "smooth" })
    }
  }

  return (
    <div className="relative overflow-hidden py-16 sm:py-20 lg:py-24 min-h-[560px] flex items-center justify-center">
      {/* Radial Gradient Background */}
      <div
        className="absolute inset-0 z-0 pointer-events-none"
        style={{
          background: "radial-gradient(125% 125% at 50% 10%, #fff 40%, #6366f1 100%)",
        }}
      />

      <div className="relative z-10 px-4 py-8 max-w-4xl mx-auto text-center">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 mb-6 rounded-full bg-blue-50/90 border border-blue-200/80 text-blue-700 text-xs sm:text-sm font-semibold shadow-sm backdrop-blur-sm">
          <span className="flex h-2 w-2 rounded-full bg-blue-600 animate-pulse" />
          PM Internship Scheme
        </div>

        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold mb-6 text-balance leading-tight text-gray-900 tracking-tight">
          {t.title}
        </h1>
        <p className="text-xl sm:text-2xl mb-6 font-semibold text-balance text-gray-800">
          {t.subtitle}
        </p>
        <p className="text-base sm:text-lg max-w-3xl mx-auto mb-10 text-pretty leading-relaxed text-gray-600">
          {t.description}
        </p>

        <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
          <Button
            size="lg"
            className="bg-blue-600 text-white hover:bg-blue-700 font-semibold px-8 py-3 text-lg gap-2 shadow-lg shadow-blue-500/25 transition-all rounded-xl"
            onClick={scrollToForm}
          >
            {t.findInternships}
            <ArrowRight className="h-5 w-5" />
          </Button>
          <Button
            variant="outline"
            size="lg"
            className="border-gray-300 bg-white/80 hover:bg-white text-gray-800 hover:text-blue-600 font-semibold px-8 py-3 text-lg backdrop-blur-sm shadow-sm transition-all rounded-xl"
            onClick={scrollToForm}
          >
            {t.learnMore}
          </Button>
        </div>
      </div>
    </div>
  )
}
