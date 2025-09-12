"use client"

import { Header } from "@/components/header"
import { useLanguage } from "@/hooks/use-language"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { CheckCircle, Users, Building, Award } from "lucide-react"

export default function AboutPage() {
  const { t } = useLanguage()

  const features = [
    {
      icon: <CheckCircle className="h-8 w-8 text-blue-600" />,
      title: "AI-Powered Matching",
      description:
        "Advanced algorithms match students with perfect internship opportunities based on skills, interests, and career goals.",
    },
    {
      icon: <Users className="h-8 w-8 text-blue-600" />,
      title: "Comprehensive Support",
      description: "End-to-end guidance from application to placement with dedicated mentorship and career counseling.",
    },
    {
      icon: <Building className="h-8 w-8 text-blue-600" />,
      title: "Top Organizations",
      description:
        "Partnerships with leading companies across various sectors including technology, finance, healthcare, and more.",
    },
    {
      icon: <Award className="h-8 w-8 text-blue-600" />,
      title: "Skill Development",
      description:
        "Structured learning programs and skill enhancement workshops to prepare students for industry challenges.",
    },
  ]

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <div className="py-12 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <h1 className="text-4xl font-bold text-gray-900 mb-4">{t.nav.about}</h1>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              The PM Internship Scheme is a flagship initiative designed to bridge the gap between academic learning and
              industry requirements, providing students with meaningful internship opportunities.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-12">
            {features.map((feature, index) => (
              <Card key={index} className="border-0 shadow-lg">
                <CardHeader>
                  <div className="flex items-center gap-4">
                    {feature.icon}
                    <CardTitle className="text-xl">{feature.title}</CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  <CardDescription className="text-gray-600 text-base">{feature.description}</CardDescription>
                </CardContent>
              </Card>
            ))}
          </div>

          <Card className="bg-blue-50 border-blue-200">
            <CardHeader>
              <CardTitle className="text-2xl text-blue-900">Our Mission</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-blue-800 text-lg leading-relaxed">
                To empower every student with access to quality internship opportunities that align with their career
                aspirations, while helping organizations discover and nurture the next generation of talent. Through our
                AI-powered platform, we ensure that no deserving student is left behind in their journey towards
                professional success.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
