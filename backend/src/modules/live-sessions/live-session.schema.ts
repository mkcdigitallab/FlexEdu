import { z } from 'zod'

export const liveSessionIdSchema = z.object({
  id: z.string().uuid(),
})

export const liveJoinRequestParamsSchema = z.object({
  id: z.string().uuid(),
  requestId: z.string().uuid(),
})

export const liveParticipantParamsSchema = z.object({
  id: z.string().uuid(),
  identity: z.string().uuid(),
})

export const screenSharePermissionSchema = z.object({
  allowed: z.boolean(),
})

export const muteLiveParticipantSchema = z.object({
  track_sid: z.string().trim().min(1).max(128),
})

export const createLiveSessionSchema = z.object({
  course_id: z.string().uuid(),
  title: z.string().trim().min(3).max(120),
  starts_at: z.iso.datetime(),
  duration_minutes: z.number().int().min(15).max(240),
  access_mode: z.enum(['course', 'public', 'public_waiting']).default('course'),
})

export const joinLiveSessionSchema = z.object({
  invite_token: z.string().min(32).max(128).optional(),
}).optional()

export const previewLiveSessionSchema = z.object({
  invite_token: z.string().min(32).max(128).optional(),
}).strict()

export const requestLiveSessionAccessSchema = z.object({
  invite_token: z.string().min(32).max(128),
})

export const decideLiveJoinRequestSchema = z.object({
  status: z.enum(['accepted', 'rejected']),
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
export type JoinLiveSessionInput = z.infer<typeof joinLiveSessionSchema>
