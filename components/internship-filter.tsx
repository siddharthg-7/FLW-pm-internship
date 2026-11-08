"use client"

import { useState, useEffect } from "react"
import { useLanguage } from "@/hooks/use-language"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Filter, X, ShieldCheck } from "lucide-react"
import type { InternshipFilterState } from "@/features/internships/types"

interface InternshipFilterProps {
  onFiltersChange: (filters: InternshipFilterState) => void
  isOpen: boolean
  onToggle: () => void
  activeFilters?: InternshipFilterState
}

export function InternshipFilter({
  onFiltersChange,
  isOpen,
  onToggle,
  activeFilters,
}: InternshipFilterProps) {
  const { t } = useLanguage()

  const defaultFilters: InternshipFilterState = {
    searchQuery: "",
    stipendRange: [],
    skills: [],
    workMode: [],
    workSchedule: [],
    mode: [],
    orgType: [],
    eligibility: [],
    verificationStatus: [],
    location: "",
    activeOnly: false,
    sortBy: "relevance",
  }

  const [filters, setFilters] = useState<InternshipFilterState>(activeFilters || defaultFilters)

  useEffect(() => {
    if (activeFilters) {
      setFilters(activeFilters)
    }
  }, [activeFilters])

  const updateFilter = (key: keyof InternshipFilterState, value: any) => {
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
    setFilters(defaultFilters)
    onFiltersChange(defaultFilters)
  }

  const getActiveFilterCount = () => {
    return (
      filters.stipendRange.length +
      filters.skills.length +
      (filters.mode?.length || 0) +
      filters.workMode.length +
      filters.workSchedule.length +
      filters.orgType.length +
      filters.eligibility.length +
      (filters.verificationStatus?.length || 0) +
      (filters.location ? 1 : 0) +
      (filters.activeOnly ? 1 : 0) +
      (filters.searchQuery ? 1 : 0)
    )
  }

  if (!isOpen) {
    return (
      <Button
        onClick={onToggle}
        variant="outline"
        className="fixed top-20 right-4 z-50 shadow-lg bg-white border-blue-200 hover:border-blue-300"
      >
        <Filter className="h-4 w-4 mr-2 text-blue-600" />
        <span>{t.filters.title}</span>
        {getActiveFilterCount() > 0 && (
          <Badge variant="secondary" className="ml-2 bg-blue-100 text-blue-800">
            {getActiveFilterCount()}
          </Badge>
        )}
      </Button>
    )
  }

  return (
    <Card className="fixed top-20 right-4 w-84 sm:w-96 max-h-[85vh] overflow-y-auto z-50 shadow-2xl border-gray-200">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3 border-b border-gray-100">
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-blue-600" />
          <CardTitle className="text-base font-semibold">{t.filters.title}</CardTitle>
          {getActiveFilterCount() > 0 && (
            <Badge variant="secondary" className="text-xs bg-blue-100 text-blue-800">
              {getActiveFilterCount()} active
            </Badge>
          )}
        </div>
        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={onToggle}>
          <X className="h-4 w-4" />
        </Button>
      </CardHeader>

      <CardContent className="space-y-5 pt-4">
        {/* Sort By */}
        <div>
          <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5 block">
            {t.filters.sortBy}
          </label>
          <Select value={filters.sortBy} onValueChange={(value) => updateFilter("sortBy", value)}>
            <SelectTrigger className="h-9 text-sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="relevance">{t.filters.sortOptions.relevance}</SelectItem>
              <SelectItem value="deadline">Application Deadline (Earliest)</SelectItem>
              <SelectItem value="stipend">{t.filters.sortOptions.stipend}</SelectItem>
              <SelectItem value="duration">{t.filters.sortOptions.duration}</SelectItem>
              <SelectItem value="location">{t.filters.sortOptions.location}</SelectItem>
              <SelectItem value="recent">{t.filters.sortOptions.recent}</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Location filter */}
        <div>
          <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5 block">
            Location / State
          </label>
          <Input
            placeholder="e.g. Bengaluru, Delhi, Maharashtra"
            value={filters.location || ""}
            onChange={(e) => updateFilter("location", e.target.value)}
            className="h-8 text-sm"
          />
        </div>

        {/* Verification Status */}
        <div>
          <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2 flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-blue-600" />
            Verification Level
          </label>
          <div className="space-y-1.5">
            {[
              { key: "independently_verified", label: "Verified Official Listing" },
              { key: "application_link_checked", label: "Application Link Checked" },
              { key: "source_checked", label: "Source Domain Checked" },
            ].map(({ key, label }) => (
              <div key={key} className="flex items-center space-x-2">
                <Checkbox
                  id={`verif-${key}`}
                  checked={(filters.verificationStatus || []).includes(key)}
                  onCheckedChange={() => toggleArrayFilter("verificationStatus", key)}
                />
                <label htmlFor={`verif-${key}`} className="text-xs text-gray-700 cursor-pointer">
                  {label}
                </label>
              </div>
            ))}
          </div>
        </div>

        {/* Deadline toggle */}
        <div className="pt-1">
          <div className="flex items-center space-x-2">
            <Checkbox
              id="active-deadline-only"
              checked={Boolean(filters.activeOnly)}
              onCheckedChange={(checked) => updateFilter("activeOnly", Boolean(checked))}
            />
            <label htmlFor="active-deadline-only" className="text-xs font-medium text-gray-800 cursor-pointer">
              Hide Expired Opportunities Only
            </label>
          </div>
        </div>

        {/* Work Arrangement / Mode */}
        <div>
          <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2 block">
            {t.filters.internshipMode}
          </label>
          <div className="space-y-1.5">
            {[
              { key: "remote", label: "Remote" },
              { key: "hybrid", label: "Hybrid" },
              { key: "onsite", label: "On-site" },
            ].map(({ key, label }) => (
              <div key={key} className="flex items-center space-x-2">
                <Checkbox
                  id={`workmode-${key}`}
                  checked={filters.workMode.includes(key)}
                  onCheckedChange={() => toggleArrayFilter("workMode", key)}
                />
                <label htmlFor={`workmode-${key}`} className="text-xs text-gray-700 cursor-pointer">
                  {label}
                </label>
              </div>
            ))}
          </div>
        </div>

        {/* Work Schedule */}
        <div>
          <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2 block">
            Work Schedule
          </label>
          <div className="space-y-1.5">
            {[
              { key: "full_time", label: "Full Time" },
              { key: "part_time", label: "Part Time" },
            ].map(({ key, label }) => (
              <div key={key} className="flex items-center space-x-2">
                <Checkbox
                  id={`schedule-${key}`}
                  checked={filters.workSchedule.includes(key)}
                  onCheckedChange={() => toggleArrayFilter("workSchedule", key)}
                />
                <label htmlFor={`schedule-${key}`} className="text-xs text-gray-700 cursor-pointer">
                  {label}
                </label>
              </div>
            ))}
          </div>
        </div>

        {/* Organization Type */}
        <div>
          <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2 block">
            {t.filters.organizationType}
          </label>
          <div className="space-y-1.5">
            {[
              { key: "government", label: "Government & Public Sector" },
              { key: "corporate", label: "Corporate / MNC" },
              { key: "startup", label: "Startup" },
              { key: "ngo", label: "Non-Profit / NGO" },
            ].map(({ key, label }) => (
              <div key={key} className="flex items-center space-x-2">
                <Checkbox
                  id={`org-${key}`}
                  checked={filters.orgType.includes(key)}
                  onCheckedChange={() => toggleArrayFilter("orgType", key)}
                />
                <label htmlFor={`org-${key}`} className="text-xs text-gray-700 cursor-pointer">
                  {label}
                </label>
              </div>
            ))}
          </div>
        </div>

        {/* Stipend Range */}
        <div>
          <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2 block">
            {t.filters.stipendRange}
          </label>
          <div className="space-y-1.5">
            {Object.entries(t.filters.stipendOptions).map(([key, label]) => (
              <div key={key} className="flex items-center space-x-2">
                <Checkbox
                  id={`stipend-${key}`}
                  checked={filters.stipendRange.includes(key)}
                  onCheckedChange={() => toggleArrayFilter("stipendRange", key)}
                />
                <label htmlFor={`stipend-${key}`} className="text-xs text-gray-700 cursor-pointer">
                  {label}
                </label>
              </div>
            ))}
          </div>
        </div>

        {/* Skills */}
        <div>
          <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2 block">
            {t.filters.skillRequirement}
          </label>
          <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
            {Object.entries(t.filters.skills).map(([key, label]) => (
              <div key={key} className="flex items-center space-x-2">
                <Checkbox
                  id={`skill-${key}`}
                  checked={filters.skills.includes(key)}
                  onCheckedChange={() => toggleArrayFilter("skills", key)}
                />
                <label htmlFor={`skill-${key}`} className="text-xs text-gray-700 cursor-pointer">
                  {label}
                </label>
              </div>
            ))}
          </div>
        </div>

        {/* Eligibility / Academic Year */}
        <div>
          <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2 block">
            {t.filters.eligibility}
          </label>
          <div className="space-y-1.5">
            {Object.entries(t.filters.eligibilityOptions).map(([key, label]) => (
              <div key={key} className="flex items-center space-x-2">
                <Checkbox
                  id={`eligibility-${key}`}
                  checked={filters.eligibility.includes(key)}
                  onCheckedChange={() => toggleArrayFilter("eligibility", key)}
                />
                <label htmlFor={`eligibility-${key}`} className="text-xs text-gray-700 cursor-pointer">
                  {label}
                </label>
              </div>
            ))}
          </div>
        </div>

        {/* Clear Filters Button */}
        {getActiveFilterCount() > 0 && (
          <Button
            variant="outline"
            size="sm"
            onClick={clearAllFilters}
            className="w-full text-xs text-red-600 border-red-200 hover:bg-red-50"
          >
            {t.filters.clearFilters}
          </Button>
        )}
      </CardContent>
    </Card>
  )
}
