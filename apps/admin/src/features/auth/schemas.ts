import { z } from 'zod'

export const phoneSchema = z.object({
  phone: z.string().trim().regex(/^\+?\d{9,15}$/, 'validation.phone'),
})

export const otpSchema = z.object({
  code: z.string().trim().regex(/^\d{4,6}$/, 'validation.otp'),
})

export const passwordLoginSchema = z.object({
  email: z.string().trim().min(1, 'validation.required').email('validation.email'),
  password: z.string().min(1, 'validation.required'),
})

export type PhoneValues = z.infer<typeof phoneSchema>
export type OtpValues = z.infer<typeof otpSchema>
export type PasswordLoginValues = z.infer<typeof passwordLoginSchema>
