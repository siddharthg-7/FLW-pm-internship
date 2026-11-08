import { z } from 'zod'

export const RegisterSchema = z.object({
  email: z.string().email('Please enter a valid email address').toLowerCase().trim(),
  password: z.string().min(15, 'Password must be at least 15 characters long').max(128, 'Password must not exceed 128 characters'),
  fullName: z.string().min(2, 'Full name is required').trim(),
  contactNumber: z.string().optional().nullable(),
  city: z.string().optional().nullable(),
  state: z.string().optional().nullable(),
  collegeName: z.string().optional().nullable(),
  degree: z.string().optional().nullable(),
  specialization: z.string().optional().nullable(),
  currentYear: z.string().optional().nullable(),
  academicScoreValue: z.number().optional().nullable(),
  academicScoreType: z.enum(['CGPA', 'PERCENTAGE']).optional().nullable(),
  academicScoreScale: z.number().optional().nullable(),
})

export type RegisterInput = z.infer<typeof RegisterSchema>

export const LoginSchema = z.object({
  email: z.string().email('Please enter a valid email address').toLowerCase().trim(),
  password: z.string().min(1, 'Password is required'),
})

export type LoginInput = z.infer<typeof LoginSchema>

export const ChangePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(15, 'New password must be at least 15 characters long').max(128, 'Password must not exceed 128 characters'),
})

export type ChangePasswordInput = z.infer<typeof ChangePasswordSchema>

export const ResetPasswordSchema = z.object({
  email: z.string().email('Please enter a valid email address').toLowerCase().trim(),
  otp: z.string().length(6, 'Verification code must be exactly 6 digits'),
  newPassword: z.string().min(15, 'New password must be at least 15 characters long').max(128, 'Password must not exceed 128 characters'),
})

export type ResetPasswordInput = z.infer<typeof ResetPasswordSchema>

