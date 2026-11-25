"use client"

import { useState } from "react"
import { RefHeader } from "@/components/landing/ref-header"
import { RefHero } from "@/components/landing/ref-hero"
import { RefStreams } from "@/components/landing/ref-streams"
import { RefJourney } from "@/components/landing/ref-journey"
import { RefPackages } from "@/components/landing/ref-packages"
import { RefAssurance } from "@/components/landing/ref-assurance"
import { RefAbout } from "@/components/landing/ref-about"
import { RefStories } from "@/components/landing/ref-stories"
import { RefFaq } from "@/components/landing/ref-faq"
import { RefFooter } from "@/components/landing/ref-footer"
import { AspirationalStage } from "@/components/landing/aspirational-stage"
import { InternshipForm } from "@/components/internship-form"
import { ResultsSection } from "@/components/results-section"
import { InternshipFilter } from "@/components/internship-filter"
import { useRecommendations } from "@/hooks/use-recommendations"
import { useLanguage } from "@/hooks/use-language"
import { useScrollReveal } from "@/hooks/use-scroll-reveal"
import { ArrowLeft, Sparkles, Filter } from "lucide-react"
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

  // Trigger fluid editorial scroll reveal observer across landing sections
  useScrollReveal([showResults])

  const handleFormSubmit = async (data: RecommendationProfile) => {
    await getRecommendations(data)
    setShowResults(true)
    // Scroll to top of results
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  const handleBrowseAll = async () => {
    await getRecommendations()
    setShowResults(true)
    window.scrollTo({ top: 0, behavior: "smooth" })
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
    <div className="ref-root min-h-screen w-full">
      <RefHeader />

      {!showResults ? (
        <main>
          {/* 1. Grand Editorial Hero with Double Background & Marquee */}
          <RefHero />

          {/* 2. Statutory Scheme Pillars for Qualifications */}
          <RefStreams />

          {/* 3. 3-Step Zero-Friction Journey */}
          <RefJourney />

          {/* Living Editorial Stage: Hand-Inked Kinematic Aspirational Journey */}
          <AspirationalStage />

          {/* 4. Interactive Stream Entitlements Selector */}
          <RefPackages />

          {/* 5. Top 500 Corporate Partners Ticker */}
          <RefAssurance />

          {/* 6. Direct Benefit Transfer Transparency Mission */}
          <RefAbout />

          {/* 7. Candidate Aspirations & Testimonials */}
          <RefStories />

          {/* 8. Scheme FAQ Accordion */}
          <RefFaq />

          {/* 9. Live Opportunity Discovery & Pre-Check Module */}
          <section className="section" id="internship-form">
            <div className="wrap contact__grid">
              <div className="contact__copy reveal-l">
                <span className="eyebrow">Deterministic Matching</span>
                <h2>Discover Verified Opportunities Near You</h2>
                <p>
                  Enter your education stream, key skills, and preferred location to calculate instant mathematical relevance scores across genuine corporate openings.
                </p>
                <div className="pt-4">
                  <button
                    onClick={handleBrowseAll}
                    disabled={loading}
                    className="pill pill--ghost"
                  >
                    <span>Browse All Database Opportunities</span>
                    <span className="ico">
                      <Sparkles className="w-3.5 h-3.5 text-[#1e3626]" />
                    </span>
                  </button>
                </div>
              </div>

              <div className="bg-[var(--surface)] p-6 sm:p-8 rounded-[var(--r-lg)] border border-[var(--hair)] shadow-sm reveal-r">
                <InternshipForm onSubmit={handleFormSubmit} loading={loading} />
              </div>
            </div>
          </section>
        </main>
      ) : (
        <main className="pt-28 pb-16">
          <InternshipFilter
            onFiltersChange={handleFiltersChange}
            isOpen={showFilters}
            onToggle={() => setShowFilters(!showFilters)}
            activeFilters={filters}
          />

          {/* Results Navigation Bar */}
          <div className="wrap mb-8">
            <div className="bg-[var(--surface)] border border-[var(--hair)] rounded-[var(--r-md)] p-4 sm:p-6 flex flex-wrap items-center justify-between gap-4 shadow-sm">
              <div className="flex items-center gap-4">
                <button
                  onClick={handleBackToForm}
                  className="pill pill--ghost !py-2 !px-4 !text-xs sm:!text-sm"
                >
                  <ArrowLeft className="w-4 h-4 text-[#1e3626]" />
                  <span>Back to Discovery</span>
                </button>
                <div>
                  <h1 className="font-serif text-xl sm:text-2xl text-[var(--moss)]">
                    {t.topMatches}
                  </h1>
                  <p className="text-xs sm:text-sm text-[var(--muted)]">
                    Deterministic score calculation across active verified opportunities
                  </p>
                </div>
              </div>

              <button
                onClick={() => setShowFilters(!showFilters)}
                className="pill pill--ghost !py-2 !px-4 !text-xs sm:!text-sm lg:hidden"
              >
                <Filter className="w-4 h-4 text-[#1e3626]" />
                <span>Filters</span>
              </button>
            </div>
          </div>

          {/* Results List */}
          <div className="wrap">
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
        </main>
      )}

      {/* 10. Multi-column Editorial Footer */}
      <RefFooter />
    </div>
  )
}
