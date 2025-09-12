"use client"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { useLanguage } from "@/hooks/use-language"
import { MapPin, Clock, IndianRupee, Building, CheckCircle } from "lucide-react"
import type { Internship } from "@/lib/internship-data"

interface ScoredInternship extends Internship {
  score: number
  matchReasons: string[]
}

interface InternshipCardProps {
  internship: ScoredInternship
  onApply: (internshipId: string) => void
}

export function InternshipCard({ internship, onApply }: InternshipCardProps) {
  const { t } = useLanguage()

  const getTypeColor = (type: string) => {
    switch (type) {
      case "remote":
        return "bg-green-100 text-green-800"
      case "hybrid":
        return "bg-blue-100 text-blue-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  return (
    <Card className="w-full hover:shadow-md transition-shadow">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-lg leading-tight text-balance">{internship.title}</h3>
            <div className="flex items-center gap-1 mt-1 text-muted-foreground">
              <Building className="h-4 w-4 flex-shrink-0" />
              <span className="text-sm truncate">{internship.organization}</span>
            </div>
          </div>
          <Badge className={getTypeColor(internship.type)} variant="secondary">
            {internship.type}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Location and Duration */}
        <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
          <div className="flex items-center gap-1">
            <MapPin className="h-4 w-4" />
            <span>{internship.location}</span>
          </div>
          <div className="flex items-center gap-1">
            <Clock className="h-4 w-4" />
            <span>{internship.duration}</span>
          </div>
          {internship.stipend && (
            <div className="flex items-center gap-1">
              <IndianRupee className="h-4 w-4" />
              <span>{internship.stipend}</span>
            </div>
          )}
        </div>

        {/* Description */}
        <p className="text-sm text-muted-foreground text-pretty">{internship.description}</p>

        {/* Match Reasons */}
        {internship.matchReasons.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center gap-1 text-sm font-medium text-green-700">
              <CheckCircle className="h-4 w-4" />
              {t.match}:
            </div>
            <div className="flex flex-wrap gap-1">
              {internship.matchReasons.map((reason, index) => (
                <Badge key={index} variant="outline" className="text-xs bg-green-50 text-green-700 border-green-200">
                  {reason}
                </Badge>
              ))}
            </div>
          </div>
        )}

        {/* Apply Button */}
        <Button onClick={() => onApply(internship.id)} className="w-full mt-4" size="sm">
          {t.applyNow}
        </Button>
      </CardContent>
    </Card>
  )
}
