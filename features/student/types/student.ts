import type {
  AcademicYearRequirement,
  EngagementType,
  WorkMode,
  WorkSchedule,
} from "@/features/internships/types/internship"

export interface AcademicProfile {
  collegeName?: string
  degree?: string
  specialization?: string
  currentYear?: AcademicYearRequirement
  academicScore?: number
}

export interface StudentPreferences {
  preferredLocations?: string[]
  preferredWorkModes?: WorkMode[]
  preferredWorkSchedules?: WorkSchedule[]
  preferredEngagementTypes?: EngagementType[]
  expectedMinStipend?: number
}

/**
 * Canonical StudentProfile domain model.
 * Note: Sensitive personal demographics (Aadhaar, gender, DOB, address)
 * are excluded from this matching profile.
 */
export interface StudentProfile {
  id?: string
  academic?: AcademicProfile
  skills?: string[]
  interests?: string[]
  preferences?: StudentPreferences
}

export interface StudentRegistrationData {
  fullName: string
  dateOfBirth: string
  gender: string
  contactNumber: string
  emailId: string
  address: string
  city: string
  state: string
  pinCode: string
  collegeName: string
  degree: string
  specialization: string
  currentYear: string
  enrollmentNumber?: string
  academicPerformance?: string
}

export interface StudentRecord {
  id: string
  name: string
  email: string
  phone: string
  college: string
  degree: string
  specialization: string
  year: string
  cgpa: string
  city: string
  state: string
  status: "Active" | "Placed" | "Interview" | string
  appliedInternships: number
  registrationDate: string
}
