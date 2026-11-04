import { z } from "zod"

export const WorkModeSchema = z.enum(["remote", "onsite", "hybrid"])
export const EngagementTypeSchema = z.enum(["internship", "job", "contract"])
export const WorkScheduleSchema = z.enum(["full_time", "part_time"])
export const OrganizationTypeSchema = z.enum([
  "government",
  "corporate",
  "startup",
  "ngo",
  "other",
])

export const AcademicYearRequirementSchema = z.enum([
  "1st Year",
  "2nd Year",
  "3rd Year",
  "Final Year",
  "Fresh Graduate",
  "Any",
])

export const ListingStatusSchema = z.enum(["active", "archived", "draft"])

export const SourceTypeSchema = z.enum([
  "official_organization",
  "government_portal",
  "partner",
  "community",
  "other",
])

export const VerificationStatusSchema = z.enum([
  "unverified",
  "source_checked",
  "application_link_checked",
  "independently_verified",
])

export const CompensationSchema = z.object({
  amount: z.number().nonnegative().optional(),
  currency: z.literal("INR").default("INR"),
  period: z.enum(["hour", "day", "month", "total"]).default("month"),
  isPaid: z.boolean(),
})

export const ListingProvenanceSchema = z.object({
  sourceOrganization: z.string().min(1, "Source organization is required"),
  sourceType: SourceTypeSchema,
  sourceUrl: z.string().url().optional().or(z.literal("")),
  officialApplicationUrl: z.string().url().optional().or(z.literal("")),
  lastVerifiedAt: z.string().optional(),
  verificationStatus: VerificationStatusSchema,
})

export const InternshipSchema = z.object({
  id: z.string().min(1, "Internship ID is required"),
  title: z.string().min(1, "Title is required"),
  organization: z.string().min(1, "Organization is required"),
  organizationType: OrganizationTypeSchema,
  description: z.string(),
  sector: z.string(),

  workMode: WorkModeSchema,
  location: z.string().optional(),
  engagementType: EngagementTypeSchema.default("internship"),
  workSchedule: WorkScheduleSchema.default("full_time"),
  duration: z.string(),
  compensation: CompensationSchema.optional(),

  mandatoryEducation: z.array(z.string()).optional(),
  preferredEducation: z.array(z.string()).optional(),
  requiredSkills: z.array(z.string()).optional(),
  eligibleAcademicYears: z.array(AcademicYearRequirementSchema).optional(),

  applicationDeadline: z.string().optional(),
  postedAt: z.string().optional(),
  updatedAt: z.string().optional(),
  status: ListingStatusSchema.default("active"),
  provenance: ListingProvenanceSchema,

  // Compatibility aliases
  type: WorkModeSchema.optional(),
  requiredEducation: z.array(z.string()).optional(),
  stipend: z.string().optional(),
})

export type InternshipInput = z.infer<typeof InternshipSchema>
