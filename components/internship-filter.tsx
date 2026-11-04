"use client"

import { useState } from "react"
import { useLanguage } from "@/hooks/use-language"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Filter, X } from "lucide-react"
import type { InternshipFilterState } from "@/features/internships/types"

interface InternshipFilterProps {
  onFiltersChange: (filters: InternshipFilterState) => void
  isOpen: boolean
  onToggle: () => void
}

export function InternshipFilter({ onFiltersChange, isOpen, onToggle }: InternshipFilterProps) {
  const { t } = useLanguage()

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

  const updateFilter = (key: keyof InternshipFilterState, value: string | string[]) => {
    const newFilters = { ...filters, [key]: value }
    setFilters(newFilters)
    onFiltersChange(newFilters)
  }

  const toggleArrayFilter = (key: keyof InternshipFilterState, value: string) => {
    const currentArray = (filters[key] as string[]) || []
    const newArray = currentArray.includes(value)
      ? currentArray.filter((item) => item !== value)
      : [...currentArray, value]
    updateFilter(key, newArray)
  }

  const clearAllFilters = () => {
    const clearedFilters: InternshipFilterState = {
      stipendRange: [],
      skills: [],
      workMode: [],
      workSchedule: [],
      mode: [],
      orgType: [],
      eligibility: [],
      sortBy: "relevance",
    }
    setFilters(clearedFilters)
    onFiltersChange(clearedFilters)
  }

  const getActiveFilterCount = () => {
    return (
      filters.stipendRange.length +
      filters.skills.length +
      (filters.mode?.length || 0) +
      filters.workMode.length +
      filters.workSchedule.length +
      filters.orgType.length +
      filters.eligibility.length
    )
  }

  if (!isOpen) {
    return (
      <Button onClick={onToggle} variant="outline" className="fixed top-20 right-4 z-50 shadow-lg bg-transparent">
        <Filter className="h-4 w-4 mr-2" />
        {t.filters.title}
        {getActiveFilterCount() > 0 && (
          <Badge variant="secondary" className="ml-2">
            {getActiveFilterCount()}
          </Badge>
        )}
      </Button>
    )
  }

  return (
    <Card className="fixed top-20 right-4 w-80 max-h-[80vh] overflow-y-auto z-50 shadow-xl">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-lg">{t.filters.title}</CardTitle>
        <Button variant="ghost" size="sm" onClick={onToggle}>
          <X className="h-4 w-4" />
        </Button>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Sort By */}
        <div>
          <label className="text-sm font-medium mb-2 block">{t.filters.sortBy}</label>
          <Select value={filters.sortBy} onValueChange={(value) => updateFilter("sortBy", value)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="relevance">{t.filters.sortOptions.relevance}</SelectItem>
              <SelectItem value="stipend">{t.filters.sortOptions.stipend}</SelectItem>
              <SelectItem value="duration">{t.filters.sortOptions.duration}</SelectItem>
              <SelectItem value="location">{t.filters.sortOptions.location}</SelectItem>
              <SelectItem value="recent">{t.filters.sortOptions.recent}</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Stipend Range */}
        <div>
          <label className="text-sm font-medium mb-2 block">{t.filters.stipendRange}</label>
          <div className="space-y-2">
            {Object.entries(t.filters.stipendOptions).map(([key, label]) => (
              <div key={key} className="flex items-center space-x-2">
                <Checkbox
                  id={`stipend-${key}`}
                  checked={filters.stipendRange.includes(key)}
                  onCheckedChange={() => toggleArrayFilter("stipendRange", key)}
                />
                <label htmlFor={`stipend-${key}`} className="text-sm">
                  {label}
                </label>
              </div>
            ))}
          </div>
        </div>

        {/* Skills */}
        <div>
          <label className="text-sm font-medium mb-2 block">{t.filters.skillRequirement}</label>
          <div className="space-y-2 max-h-32 overflow-y-auto">
            {Object.entries(t.filters.skills).map(([key, label]) => (
              <div key={key} className="flex items-center space-x-2">
                <Checkbox
                  id={`skill-${key}`}
                  checked={filters.skills.includes(key)}
                  onCheckedChange={() => toggleArrayFilter("skills", key)}
                />
                <label htmlFor={`skill-${key}`} className="text-sm">
                  {label}
                </label>
              </div>
            ))}
          </div>
        </div>

        {/* Internship Mode */}
        <div>
          <label className="text-sm font-medium mb-2 block">{t.filters.internshipMode}</label>
          <div className="space-y-2">
            {Object.entries(t.filters.modes).map(([key, label]) => (
              <div key={key} className="flex items-center space-x-2">
                <Checkbox
                  id={`mode-${key}`}
                  checked={(filters.mode ?? []).includes(key)}
                  onCheckedChange={() => toggleArrayFilter("mode", key)}
                />
                <label htmlFor={`mode-${key}`} className="text-sm">
                  {label}
                </label>
              </div>
            ))}
          </div>
        </div>

        {/* Organization Type */}
        <div>
          <label className="text-sm font-medium mb-2 block">{t.filters.organizationType}</label>
          <div className="space-y-2">
            {Object.entries(t.filters.orgTypes).map(([key, label]) => (
              <div key={key} className="flex items-center space-x-2">
                <Checkbox
                  id={`org-${key}`}
                  checked={filters.orgType.includes(key)}
                  onCheckedChange={() => toggleArrayFilter("orgType", key)}
                />
                <label htmlFor={`org-${key}`} className="text-sm">
                  {label}
                </label>
              </div>
            ))}
          </div>
        </div>

        {/* Eligibility */}
        <div>
          <label className="text-sm font-medium mb-2 block">{t.filters.eligibility}</label>
          <div className="space-y-2">
            {Object.entries(t.filters.eligibilityOptions).map(([key, label]) => (
              <div key={key} className="flex items-center space-x-2">
                <Checkbox
                  id={`eligibility-${key}`}
                  checked={filters.eligibility.includes(key)}
                  onCheckedChange={() => toggleArrayFilter("eligibility", key)}
                />
                <label htmlFor={`eligibility-${key}`} className="text-sm">
                  {label}
                </label>
              </div>
            ))}
          </div>
        </div>

        {/* Clear Filters */}
        {getActiveFilterCount() > 0 && (
          <Button variant="outline" onClick={clearAllFilters} className="w-full bg-transparent">
            {t.filters.clearFilters}
          </Button>
        )}
      </CardContent>
    </Card>
  )
}
