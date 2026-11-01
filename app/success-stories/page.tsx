"use client"

import Image from "next/image"
import { Header } from "@/components/header"
import { useLanguage } from "@/hooks/use-language"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Star, MapPin, Building } from "lucide-react"

export default function SuccessStoriesPage() {
  const { t } = useLanguage()

  const stories = [
    {
      name: "Priya Sharma",
      role: "Software Developer",
      company: "TechCorp India",
      location: "Bangalore",
      image: "/professional-woman-developer.png",
      story:
        "Through the PM Internship Scheme, I found my dream internship at TechCorp. The AI matching system perfectly aligned my coding skills with their requirements. Today, I'm a full-time developer working on cutting-edge projects.",
      skills: ["React", "Node.js", "Python"],
      rating: 5,
    },
    {
      name: "Rahul Patel",
      role: "Data Analyst",
      company: "Analytics Pro",
      location: "Mumbai",
      image: "/professional-analyst.png",
      story:
        "The comprehensive support and mentorship I received during my internship was exceptional. The program not only helped me land an internship but also prepared me for the corporate world with valuable skills.",
      skills: ["Python", "SQL", "Tableau"],
      rating: 5,
    },
    {
      name: "Anjali Singh",
      role: "Marketing Executive",
      company: "Brand Solutions",
      location: "Delhi",
      image: "/professional-woman-marketing.png",
      story:
        "As a first-generation learner, I was unsure about career opportunities. The PM Internship Scheme guided me through every step, from skill assessment to final placement. I'm now leading marketing campaigns for major brands.",
      skills: ["Digital Marketing", "Content Strategy", "Analytics"],
      rating: 5,
    },
    {
      name: "Vikram Kumar",
      role: "Financial Analyst",
      company: "FinanceHub",
      location: "Chennai",
      image: "/professional-man-finance.png",
      story:
        "The platform's regional language support made it accessible for me to navigate and apply. The internship experience was transformative, and I learned practical skills that textbooks couldn't teach.",
      skills: ["Financial Modeling", "Excel", "Risk Analysis"],
      rating: 5,
    },
  ]

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <div className="py-12 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <h1 className="text-4xl font-bold text-gray-900 mb-4">{t.nav.success}</h1>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              Discover how the PM Internship Scheme has transformed the careers of thousands of students across India.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {stories.map((story, index) => (
              <Card key={index} className="border-0 shadow-lg hover:shadow-xl transition-shadow">
                <CardHeader>
                  <div className="flex items-start gap-4">
                    <Image
                      src={story.image || "/placeholder.svg"}
                      alt={story.name}
                      width={64}
                      height={64}
                      className="w-16 h-16 rounded-full object-cover"
                    />
                    <div className="flex-1">
                      <CardTitle className="text-xl text-gray-900">{story.name}</CardTitle>
                      <CardDescription className="text-blue-600 font-medium">{story.role}</CardDescription>
                      <div className="flex items-center gap-2 mt-2 text-sm text-gray-600">
                        <Building className="h-4 w-4" />
                        <span>{story.company}</span>
                        <MapPin className="h-4 w-4 ml-2" />
                        <span>{story.location}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      {[...Array(story.rating)].map((_, i) => (
                        <Star key={i} className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                      ))}
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-700 mb-4 leading-relaxed">{story.story}</p>
                  <div className="flex flex-wrap gap-2">
                    {story.skills.map((skill, skillIndex) => (
                      <Badge key={skillIndex} variant="secondary" className="bg-blue-100 text-blue-800">
                        {skill}
                      </Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="mt-12 text-center">
            <Card className="bg-gradient-to-r from-blue-600 to-blue-700 text-white border-0">
              <CardContent className="py-8">
                <h2 className="text-2xl font-bold mb-4">Ready to Start Your Success Story?</h2>
                <p className="text-blue-100 mb-6">
                  Join thousands of students who have transformed their careers through our internship program.
                </p>
                <div className="flex justify-center gap-4 text-lg font-semibold">
                  <div className="text-center">
                    <div className="text-3xl">95%</div>
                    <div className="text-blue-200">Success Rate</div>
                  </div>
                  <div className="text-center">
                    <div className="text-3xl">25,000+</div>
                    <div className="text-blue-200">Placements</div>
                  </div>
                  <div className="text-center">
                    <div className="text-3xl">5,000+</div>
                    <div className="text-blue-200">Partners</div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}
