"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useLanguage } from "@/hooks/use-language"
import { educationOptions, skillsOptions, sectorOptions, locationOptions } from "@/lib/internship-data"
import { GraduationCap, Wrench, Building2, MapPin, Search } from "lucide-react"
import type { RecommendationProfile } from "@/features/recommendations/types"

interface InternshipFormProps {
  onSubmit: (data: RecommendationProfile) => void
  loading?: boolean
}

export function InternshipForm({ onSubmit, loading = false }: InternshipFormProps) {
  const { t } = useLanguage()
  const [formData, setFormData] = useState<RecommendationProfile>({
    education: "",
    skills: "",
    interest: "",
    location: "",
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (formData.education && formData.skills && formData.interest && formData.location) {
      onSubmit(formData)
    }
  }

  const isFormValid = formData.education && formData.skills && formData.interest && formData.location

  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader className="text-center pb-4">
        <CardTitle className="text-lg font-semibold text-balance">{t.findInternships}</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Education Level */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <GraduationCap className="h-4 w-4" />
              {t.education}
            </div>
            <Select
              value={formData.education}
              onValueChange={(value) => setFormData((prev) => ({ ...prev, education: value }))}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder={t.selectEducation} />
              </SelectTrigger>
              <SelectContent>
                {educationOptions.map((option) => (
                  <SelectItem key={option} value={option}>
                    {option}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Key Skills */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <Wrench className="h-4 w-4" />
              {t.skills}
            </div>
            <Select
              value={formData.skills}
              onValueChange={(value) => setFormData((prev) => ({ ...prev, skills: value }))}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder={t.selectSkills} />
              </SelectTrigger>
              <SelectContent>
                {skillsOptions.map((option) => (
                  <SelectItem key={option} value={option}>
                    {option}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Sector Interest */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <Building2 className="h-4 w-4" />
              {t.interest}
            </div>
            <Select
              value={formData.interest}
              onValueChange={(value) => setFormData((prev) => ({ ...prev, interest: value }))}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder={t.selectInterest} />
              </SelectTrigger>
              <SelectContent>
                {sectorOptions.map((option) => (
                  <SelectItem key={option} value={option}>
                    {option}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Location Preference */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <MapPin className="h-4 w-4" />
              {t.location}
            </div>
            <Select
              value={formData.location}
              onValueChange={(value) => setFormData((prev) => ({ ...prev, location: value }))}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder={t.selectLocation} />
              </SelectTrigger>
              <SelectContent>
                {locationOptions.map((option) => (
                  <SelectItem key={option} value={option}>
                    {option}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Submit Button */}
          <Button type="submit" className="w-full mt-6" disabled={!isFormValid || loading}>
            {loading ? (
              <div className="flex items-center gap-2">
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                {t.loading}
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Search className="h-4 w-4" />
                {t.getRecommendations}
              </div>
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
