import { z } from 'zod'

export const courseIdParamsSchema = z.object({
  courseId: z.string().uuid('L’identifiant du cours doit être un UUID valide'),
})

export type CourseIdParams = z.infer<typeof courseIdParamsSchema>

export const bulkEnrollStudentsSchema = z.object({
  student_ids: z
    .array(z.string().uuid('Chaque identifiant étudiant doit être un UUID valide'))
    .min(1, 'Ajoutez au moins un étudiant.')
    .max(100, 'Vous pouvez ajouter au maximum 100 étudiants à la fois.')
    .refine((ids) => new Set(ids).size === ids.length, {
      message: 'La liste ne doit pas contenir deux fois le même étudiant.',
    }),
})

export type BulkEnrollStudentsInput = z.infer<typeof bulkEnrollStudentsSchema>

export const listMyEnrollmentsSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  per_page: z.coerce.number().int().min(1).max(100).default(20),
  status: z.enum(['active', 'completed', 'cancelled']).optional(),
})

export type ListMyEnrollmentsQuery = z.infer<typeof listMyEnrollmentsSchema>

export const listCourseStudentsSchema = z.object({ page: z.coerce.number().int().min(1).default(1), per_page: z.coerce.number().int().min(1).max(50).default(20), search: z.string().trim().min(1).max(64).optional(), status: z.enum(['active', 'completed', 'cancelled']).optional() })
export type ListCourseStudentsQuery = z.infer<typeof listCourseStudentsSchema>
