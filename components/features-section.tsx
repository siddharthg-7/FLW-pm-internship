"use client"

import { useLanguage } from "@/hooks/use-language"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { LordiconIcon } from "@/components/ui/lordicon-icon"
import aiMatchingAnimation from "@/public/animations/ai-matching.json"
import companiesAnimation from "@/public/animations/companies.json"
import mentorshipAnimation from "@/public/animations/mentorship.json"
import certificationAnimation from "@/public/animations/certification.json"

export function FeaturesSection() {
  const { t } = useLanguage()

  const features = [
    {
      animation: aiMatchingAnimation,
      title: t.features.aiMatching.title,
      description: t.features.aiMatching.description,
    },
    {
      animation: companiesAnimation,
      title: t.features.topCompanies.title,
      description: t.features.topCompanies.description,
    },
    {
      animation: mentorshipAnimation,
      title: t.features.mentorship.title,
      description: t.features.mentorship.description,
    },
    {
      animation: certificationAnimation,
      title: t.features.certification.title,
      description: t.features.certification.description,
    },
  ]

  return (
    <div className="py-16 bg-white/50 backdrop-blur-sm">
      <div className="max-w-7xl mx-auto px-4">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-gray-900 mb-4 text-balance">{t.features.title}</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((feature, index) => (
            <Card
              key={index}
              className="text-center border border-white/80 shadow-sm hover:shadow-md transition-all duration-200 group bg-white/85 backdrop-blur-md rounded-2xl"
            >
              <CardHeader className="pb-4">
                <div className="mx-auto w-16 h-16 bg-blue-50 rounded-xl flex items-center justify-center mb-4 transition-colors group-hover:bg-blue-100">
                  <LordiconIcon animationData={feature.animation} size={48} />
                </div>
                <CardTitle className="text-lg font-semibold text-balance text-gray-900">
                  {feature.title}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-gray-600 text-pretty leading-relaxed">
                  {feature.description}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="mt-8 text-center">
          <a
            href="https://lordicon.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-gray-400 hover:text-blue-600 transition-colors inline-block"
          >
            Icons by Lordicon.com
          </a>
        </div>
      </div>
    </div>
  )
}
