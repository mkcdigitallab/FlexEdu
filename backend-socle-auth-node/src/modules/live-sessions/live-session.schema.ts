import { z } from 'zod'

export const liveSessionIdSchema = z.object({
  id: z.string().uuid(),
})

export const createLiveSessionSchema = z.object({
  course_id: z.string().uuid(),
  title: z.string().trim().min(3).max(120),
  starts_at: z.iso.datetime(),
  duration_minutes: z.number().int().min(15).max(240),
})

export const updateLiveSessionSchema = z
  .object({
    title: z.string().trim().min(3).max(120).optional(),
    starts_at: z.iso.datetime().optional(),
    duration_minutes: z.number().int().min(15).max(240).optional(),
  })
  .refine((value) => Object.keys(value).length > 0)

export type CreateLiveSessionInput = z.infer<typeof createLiveSessionSchema>
export type UpdateLiveSessionInput = z.infer<typeof updateLiveSessionSchema>
