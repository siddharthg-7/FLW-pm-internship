export type WorkMode = "remote" | "onsite" | "hybrid"

export interface Internship {
  id: string
  title: string
  organization: string
  location?: string
  type: WorkMode
  workMode?: WorkMode
  requiredEducation?: string[]
  mandatoryEducation?: string[]
  preferredEducation?: string[]
  requiredSkills?: string[]
  sector?: string
  description?: string
  duration?: string
  stipend?: string
  applicationDeadline?: string
}

export interface InternshipFilterState {
  stipendRange: string[]
  skills: string[]
  mode: string[]
  orgType: string[]
  eligibility: string[]
  sortBy: string
}
