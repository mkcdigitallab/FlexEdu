import {  z } from 'zod'

export const courseCategorySchema = z.enum(['Dev', 'Data', 'other'])

const courseCategoryFilterSchema = z.preprocess((value) => {
  if (value === '1' || value === 1) return 'Dev'
  if (value === '2' || value === 2) return 'Data'
  if (value === '3' || value === 3) return 'other'
  return value
}, courseCategorySchema)

export const listCoursesSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  per_page: z.coerce.number().int().min(1).max(50).default(20),
  search: z.string().trim().min(1).max(64).optional(),
  level: z.enum(['beginner', 'intermediate', 'advanced']).optional(),
  category: courseCategoryFilterSchema.optional(),
})

export type ListCoursesQuery = z.infer<typeof listCoursesSchema>

export const listTeacherCoursesSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  per_page: z.coerce.number().int().min(1).max(50).default(20),
  status: z.enum(['draft', 'published', 'archived']).optional(),
  teacher_id: z.string().uuid().optional(),
})

export type ListTeacherCoursesQuery = z.infer<typeof listTeacherCoursesSchema>

export const createCourseSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, 'Le titre doit contenir au moins 3 caractères')
    .max(160, 'Le titre ne peut pas dépasser 160 caractères'),
  description: z
    .string()
    .trim()
    .max(5000, 'La description ne peut pas dépasser 5000 caractères')
    .nullable()
    .optional(),
  level: z.enum(['beginner', 'intermediate', 'advanced']).default('beginner'),
  category: courseCategorySchema.default('other'),
})

export type CreateCourseBody = z.infer<typeof createCourseSchema>

export const courseIdParamsSchema = z.object({
  id: z.string().uuid('L’identifiant du cours doit être un UUID valide'),
})

export type CourseIdParams = z.infer<typeof courseIdParamsSchema>

export const updateCourseSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(3, 'Le titre doit contenir au moins 3 caractères')
      .max(160, 'Le titre ne peut pas dépasser 160 caractères')
      .optional(),
    description: z
      .string()
      .trim()
      .max(5000, 'La description ne peut pas dépasser 5000 caractères')
      .nullable()
      .optional(),
    level: z.enum(['beginner', 'intermediate', 'advanced']).optional(),
    category: courseCategorySchema.optional(),
    status: z.enum(['draft', 'published', 'archived']).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Au moins un champ doit être fourni pour la mise à jour',
  })

export type UpdateCourseBody = z.infer<typeof updateCourseSchema>

export const testCoursesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  per_page: z.coerce.number().int().min(1).max(50).default(2),
  search: z.string().trim().min(1).max(64).optional(),
  category: courseCategoryFilterSchema.optional(),
})
export type TestCoursesQuery = z.infer<typeof testCoursesQuerySchema>
