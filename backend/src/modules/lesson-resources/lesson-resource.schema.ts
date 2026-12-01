import { z } from 'zod'
export const presignUploadSchema = z.object({ file_name: z.string().trim().min(1).max(255), mime_type: z.string().trim().min(3).max(120), size_bytes: z.coerce.number().int().positive().max(100 * 1024 * 1024) })
export const createLessonResourceSchema = z.object({ title: z.string().trim().min(2).max(160), file_key: z.string().trim().min(10).max(512).regex(/^uploads\/[a-f0-9-]+\/[a-f0-9-]+\.[a-z0-9]+$/), mime_type: z.string().trim().min(3).max(120), size_bytes: z.coerce.number().int().positive().max(100 * 1024 * 1024) })
export const lessonResourceParamsSchema = z.object({ courseId: z.string().uuid(), lessonId: z.string().uuid() })
export const resourceIdParamsSchema = z.object({ resourceId: z.string().uuid() })
export type PresignUploadBody = z.infer<typeof presignUploadSchema>
export type CreateLessonResourceBody = z.infer<typeof createLessonResourceSchema>
