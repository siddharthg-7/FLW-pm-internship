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
import type { RecommendationProfile } from "@/features/recommendations/types"
import type { InternshipFilterState } from "@/features/internships/types"

export default function HomePage() {
  const { t } = useLanguage()
  const {
    recommendations,
    loading,
    error,
    getRecommendations,
    clearRecommendations,
    handleToggleBookmark,
  } = useRecommendations()
  const [showResults, setShowResults] = useState(false)
  const [showFilters, setShowFilters] = useState(false)
  const [filters, setFilters] = useState<InternshipFilterState>({
    stipendRange: [],
    skills: [],
    workMode: [],
    workSchedule: [],
    mode: [],
    orgType: [],
    eligibility: [],
    sortBy: "relevance",
  })

  const handleFormSubmit = async (data: RecommendationProfile) => {
    await getRecommendations(data)
    setShowResults(true)
  }

  const handleBrowseAll = async () => {
    await getRecommendations()
    setShowResults(true)
  }

  const handleApply = (_internshipId: string) => {
    // Official application redirects are performed directly via verified external HTTPS links
  }

  const handleBackToForm = () => {
    setShowResults(false)
    clearRecommendations()
    setShowFilters(false)
  }

  const handleFiltersChange = (newFilters: InternshipFilterState) => {
    setFilters(newFilters)
  }

  return (
    <div className="min-h-screen w-full relative">
      {/* Radial Gradient Background */}
      <div
        className="absolute inset-0 z-0 pointer-events-none"
        style={{
          background: "radial-gradient(125% 125% at 50% 10%, #fff 40%, #6366f1 100%)",
        }}
      />

      <div className="relative z-10">
        <Header />

        {!showResults ? (
          <>
            <HeroSection />
            <StatsSection />
            <FeaturesSection />

            <div id="internship-form" className="py-16 px-4 bg-white/60 backdrop-blur-sm">
              <div className="max-w-4xl mx-auto">
                <div className="text-center mb-12">
                  <h2 className="text-3xl font-bold text-gray-900 mb-4 text-balance">{t.findInternships}</h2>
                  <p className="text-lg text-gray-600 text-pretty max-w-2xl mx-auto mb-6">{t.description}</p>
                  <div className="flex justify-center">
                    <Button
                      variant="outline"
                      onClick={handleBrowseAll}
                      disabled={loading}
                      className="border-blue-600 text-blue-700 hover:bg-blue-50 bg-white shadow-sm"
                    >
                      Browse All Database Opportunities
                    </Button>
                  </div>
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
              activeFilters={filters}
            />

            {/* Results Header */}
            <div className="bg-white/80 backdrop-blur-md border-b border-gray-200 py-4 px-4">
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
            <div className="py-8 bg-transparent">
              <ResultsSection
                recommendations={recommendations}
                loading={loading}
                error={error}
                onApply={handleApply}
                onToggleBookmark={handleToggleBookmark}
                filters={filters}
                onFiltersChange={handleFiltersChange}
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
            <p className="text-gray-500 text-xs mt-2">
              <a href="https://lordicon.com/" target="_blank" rel="noopener noreferrer" className="hover:text-gray-400 underline">
                Icons by Lordicon.com
              </a>
            </p>
          </div>
        </footer>
      </div>
    </div>
  )
}
