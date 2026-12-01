import { z } from 'zod'

export const courseModuleParamsSchema = z.object({ courseId: z.string().uuid(), moduleId: z.string().uuid().optional() })
export const createCourseModuleSchema = z.object({ title: z.string().trim().min(2).max(120), description: z.string().trim().max(5000).nullable().optional(), position: z.number().int().positive().optional(), is_published: z.boolean().default(false) })
export const updateCourseModuleSchema = z.object({ title: z.string().trim().min(2).max(120).optional(), description: z.string().trim().max(5000).nullable().optional(), position: z.number().int().positive().optional(), is_published: z.boolean().optional() }).refine((value) => Object.keys(value).length > 0)
export const reorderCourseModulesSchema = z.object({ module_ids: z.array(z.string().uuid()).min(1).max(100) })
export type CreateCourseModuleBody = z.infer<typeof createCourseModuleSchema>
export type UpdateCourseModuleBody = z.infer<typeof updateCourseModuleSchema>
