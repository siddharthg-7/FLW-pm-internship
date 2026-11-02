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
