import {  z } from 'zod'

export const courseCategorySchema = z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(80).refine((value) => !/^[0-9]+$/.test(value), 'Le slug de catégorie ne peut pas être uniquement numérique.')

const courseCategoryFilterSchema = z.preprocess((value) => {
  if (value === '1' || value === 1) return 'dev'
  if (value === '2' || value === 2) return 'data'
  if (value === '3' || value === 3) return 'other'
  if (value === 'Dev') return 'dev'
  if (value === 'Data') return 'data'
  return value
}, z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(80).refine((value) => !/^[0-9]+$/.test(value), 'Catégorie invalide.'))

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
  category: z.preprocess((value) => value === 'Dev' ? 'dev' : value === 'Data' ? 'data' : value, z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(80).refine((value) => !/^[0-9]+$/.test(value))).default('other'),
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
    category: z.preprocess((value) => value === 'Dev' ? 'dev' : value === 'Data' ? 'data' : value, courseCategorySchema).optional(),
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
