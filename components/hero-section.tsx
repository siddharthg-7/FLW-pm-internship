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
    <div className="relative bg-gradient-to-br from-blue-600 via-blue-700 to-blue-800 text-white overflow-hidden min-h-[600px]">
      <div className="absolute inset-0 bg-black/10" />
      <div className="absolute inset-0 opacity-20">
        <div className="absolute top-20 left-10 w-32 h-32 bg-white/10 rounded-full blur-xl" />
        <div className="absolute top-40 right-20 w-48 h-48 bg-white/5 rounded-full blur-2xl" />
        <div className="absolute bottom-20 left-1/3 w-24 h-24 bg-white/10 rounded-full blur-lg" />
      </div>

      <div className="relative z-10 px-4 py-16 sm:py-20 lg:py-24">
        <div className="max-w-4xl mx-auto text-center">
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold mb-6 text-balance leading-tight text-white">
            {t.title}
          </h1>
          <p className="text-xl sm:text-2xl mb-8 font-medium text-balance text-white">{t.subtitle}</p>
          <p className="text-base sm:text-lg max-w-3xl mx-auto mb-12 text-pretty leading-relaxed text-white/90">
            {t.description}
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <Button
              size="lg"
              className="bg-white text-blue-700 hover:bg-gray-50 font-semibold px-8 py-3 text-lg gap-2 shadow-lg"
              onClick={scrollToForm}
            >
              {t.findInternships}
              <ArrowRight className="h-5 w-5" />
            </Button>
            <Button
              variant="outline"
              size="lg"
              className="border-2 border-white text-white hover:bg-white hover:text-blue-700 font-semibold px-8 py-3 text-lg bg-transparent transition-all duration-200"
            >
              {t.learnMore}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
