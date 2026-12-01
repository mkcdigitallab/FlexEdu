import { z } from 'zod'

export const courseIdParamsSchema = z.object({
  courseId: z.string().uuid('L’identifiant du cours doit être un UUID valide'),
})
export type CourseIdParams = z.infer<typeof courseIdParamsSchema>

export const lessonParamsSchema = z.object({
  courseId: z.string().uuid('L’identifiant du cours doit être un UUID valide'),
  lessonId: z.string().uuid('L’identifiant de la leçon doit être un UUID valide'),
})
export type LessonParams = z.infer<typeof lessonParamsSchema>

const durationMinutesSchema = z.preprocess(
  (value) => value === null || value === undefined ? value : Number(value),
  z.number().int().min(1).max(1000).nullable().optional(),
)

export const lessonTypeSchema = z.enum(['video', 'text', 'document', 'quiz', 'external_link'])

export const createLessonSchema = z.object({
  title: z.string().trim().min(3).max(160),
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(180).optional(),
  lesson_type: lessonTypeSchema.default('text'),
  content_format: z.literal('markdown').default('markdown'),
  module_title: z.string().trim().min(1).max(120).default('Module 1'),
  module_id: z.string().uuid().optional(),
  description: z.string().trim().max(500).nullable().optional(),
  content: z.string().trim().min(1).max(100000),
  video_url: z.string().url().max(2048).nullable().optional(),
  duration_minutes: durationMinutesSchema,
  position: z.coerce.number().int().min(1).max(10000).optional(),
  is_published: z.boolean().default(false),
  is_preview: z.boolean().default(false),
})
export type CreateLessonBody = z.infer<typeof createLessonSchema>

export const updateLessonSchema = z.object({
  title: z.string().trim().min(3).max(160).optional(),
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(180).optional(),
  lesson_type: lessonTypeSchema.optional(),
  content_format: z.literal('markdown').optional(),
  module_title: z.string().trim().min(1).max(120).optional(),
  module_id: z.string().uuid().optional(),
  description: z.string().trim().max(500).nullable().optional(),
  content: z.string().trim().min(1).max(100000).optional(),
  video_url: z.string().url().max(2048).nullable().optional(),
  duration_minutes: durationMinutesSchema,
  position: z.coerce.number().int().min(1).max(10000).optional(),
  is_published: z.boolean().optional(),
  is_preview: z.boolean().optional(),
}).refine((data) => Object.keys(data).length > 0, {
  message: 'Au moins un champ doit être fourni pour la mise à jour.',
})
export type UpdateLessonBody = z.infer<typeof updateLessonSchema>

export const reorderLessonsSchema = z.object({ lesson_ids: z.array(z.string().uuid()).min(1).max(200) })
