export type WorkMode = "remote" | "onsite" | "hybrid"
export type EngagementType = "internship" | "job" | "contract"
export type WorkSchedule = "full_time" | "part_time"
export type OrganizationType =
  | "government"
  | "corporate"
  | "startup"
  | "ngo"
  | "other"

export type AcademicYearRequirement =
  | "1st Year"
  | "2nd Year"
  | "3rd Year"
  | "Final Year"
  | "Fresh Graduate"
  | "Any"

export type ListingStatus = "active" | "archived" | "draft"

export type SourceType =
  | "official_organization"
  | "government_portal"
  | "partner"
  | "community"
  | "other"

export type VerificationStatus =
  | "unverified"
  | "source_checked"
  | "application_link_checked"
  | "independently_verified"

export interface Compensation {
  amount?: number
  currency: "INR"
  period: "hour" | "day" | "month" | "total"
  isPaid: boolean
}

export interface ListingProvenance {
  sourceOrganization: string
  sourceType: SourceType
  sourceUrl?: string
  officialApplicationUrl?: string
  lastVerifiedAt?: string
  verificationStatus: VerificationStatus
}

export interface Internship {
  id: string
  title: string
  organization: string
  organizationType: OrganizationType
  description: string
  sector: string

  // Distinct working arrangements
  workMode: WorkMode
  location?: string
  engagementType: EngagementType
  workSchedule: WorkSchedule
  duration: string
  compensation?: Compensation

  // Educational and skill requirements
  mandatoryEducation?: string[]
  preferredEducation?: string[]
  requiredSkills?: string[]
  eligibleAcademicYears?: AcademicYearRequirement[]

  // Schedule and lifecycle
  applicationDeadline?: string
  postedAt?: string
  updatedAt?: string
  status: ListingStatus
  provenance: ListingProvenance

  // Legacy compatibility fields (deprecated aliases preserved during migration)
  /** @deprecated Use workMode instead */
  type?: WorkMode
  /** @deprecated Use mandatoryEducation instead */
  requiredEducation?: string[]
  /** @deprecated Use compensation instead */
  stipend?: string
}

export interface InternshipFilterState {
  searchQuery?: string
  stipendRange: string[]
  skills: string[]
  workMode: string[]
  workSchedule: string[]
  orgType: string[]
  eligibility: string[]
  verificationStatus?: string[]
  location?: string
  activeOnly?: boolean
  sortBy: string
  /** @deprecated Use workMode / workSchedule instead */
  mode?: string[]
}
