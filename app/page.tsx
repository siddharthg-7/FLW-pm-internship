"use client"

import { useState } from "react"
import { Header } from "@/components/header"
import { HeroSection } from "@/components/hero-section"
import { StatsSection } from "@/components/stats-section"
import { FeaturesSection } from "@/components/features-section"
import { InternshipForm } from "@/components/internship-form"
import { ResultsSection } from "@/components/results-section"
import { InternshipFilter } from "@/components/internship-filter"
import { useRecommendations } from "@/hooks/use-recommendations"
import { useLanguage } from "@/hooks/use-language"
import { Button } from "@/components/ui/button"
import { ArrowLeft } from "lucide-react"

interface FormData {
  education: string
  skills: string
  interest: string
  location: string
}

interface FilterState {
  stipendRange: string[]
  skills: string[]
  mode: string[]
  orgType: string[]
  eligibility: string[]
  sortBy: string
}

export default function HomePage() {
  const { t } = useLanguage()
  const { recommendations, loading, error, getRecommendations, clearRecommendations } = useRecommendations()
  const [showResults, setShowResults] = useState(false)
  const [showFilters, setShowFilters] = useState(false)
  const [filters, setFilters] = useState<FilterState>({
    stipendRange: [],
    skills: [],
    mode: [],
    orgType: [],
    eligibility: [],
    sortBy: "relevance",
  })

  const handleFormSubmit = async (data: FormData) => {
    await getRecommendations(data)
    setShowResults(true)
  }

  const handleApply = (internshipId: string) => {
    // In a real app, this would redirect to application page or open modal
    alert(`Applying for internship: ${internshipId}`)
  }

  const handleBackToForm = () => {
    setShowResults(false)
    clearRecommendations()
    setShowFilters(false)
  }

  const handleFiltersChange = (newFilters: FilterState) => {
    setFilters(newFilters)
    // In a real app, this would filter the recommendations
    console.log("[v0] Filters updated:", newFilters)
  }

  return (
    <div className="min-h-screen bg-white">
      <Header />

      {!showResults ? (
        <>
          <HeroSection />
          <StatsSection />
          <FeaturesSection />

          <div id="internship-form" className="py-16 px-4 bg-gray-50">
            <div className="max-w-4xl mx-auto">
              <div className="text-center mb-12">
                <h2 className="text-3xl font-bold text-gray-900 mb-4 text-balance">{t.findInternships}</h2>
                <p className="text-lg text-gray-600 text-pretty max-w-2xl mx-auto">{t.description}</p>
              </div>

              <InternshipForm onSubmit={handleFormSubmit} loading={loading} />
            </div>
          </div>
        </>
      ) : (
        <>
          <InternshipFilter
            onFiltersChange={handleFiltersChange}
            isOpen={showFilters}
            onToggle={() => setShowFilters(!showFilters)}
          />

          {/* Results Header */}
          <div className="bg-white border-b border-gray-200 py-4 px-4">
            <div className="max-w-6xl mx-auto flex items-center gap-4">
              <Button variant="outline" size="sm" onClick={handleBackToForm} className="gap-2 bg-transparent">
                <ArrowLeft className="h-4 w-4" />
                {t.nav.home}
              </Button>
              <div>
                <h1 className="text-xl font-semibold text-gray-900">{t.topMatches}</h1>
                <p className="text-sm text-gray-600">{t.subtitle}</p>
              </div>
            </div>
          </div>

          {/* Results Section */}
          <div className="py-8 bg-gray-50">
            <ResultsSection
              recommendations={recommendations}
              loading={loading}
              error={error}
              onApply={handleApply}
              filters={filters}
            />
          </div>
        </>
      )}

      <footer className="bg-gray-900 text-white py-12">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <div className="flex items-center justify-center gap-3 mb-6">
            <div className="bg-blue-600 text-white px-3 py-2 rounded-lg font-bold text-lg">PM</div>
            <span className="font-bold text-xl">{t.title}</span>
          </div>
          <p className="text-gray-400 text-lg mb-4">{t.subtitle}</p>
          <p className="text-gray-500 text-sm">© 2024 {t.title}. All rights reserved.</p>
        </div>
      </footer>
    </div>
  )
}
