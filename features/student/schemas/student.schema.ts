import { z } from "zod"
import {
  AcademicYearRequirementSchema,
  EngagementTypeSchema,
  WorkModeSchema,
  WorkScheduleSchema,
} from "@/features/internships/schemas/internship.schema"

export const AcademicProfileSchema = z.object({
  collegeName: z.string().optional(),
  degree: z.string().optional(),
  specialization: z.string().optional(),
  currentYear: AcademicYearRequirementSchema.optional(),
  academicScore: z.number().min(0).max(100).optional(),
})

export const StudentPreferencesSchema = z.object({
  preferredLocations: z.array(z.string()).optional(),
  preferredWorkModes: z.array(WorkModeSchema).optional(),
  preferredWorkSchedules: z.array(WorkScheduleSchema).optional(),
  preferredEngagementTypes: z.array(EngagementTypeSchema).optional(),
  expectedMinStipend: z.number().nonnegative().optional(),
})

export const StudentProfileSchema = z.object({
  id: z.string().optional(),
  academic: AcademicProfileSchema.optional(),
  skills: z.array(z.string()).optional(),
  interests: z.array(z.string()).optional(),
  preferences: StudentPreferencesSchema.optional(),
})

export type StudentProfileInput = z.infer<typeof StudentProfileSchema>
