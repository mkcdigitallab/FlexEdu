import { z } from 'zod'
export const categoryIdParamsSchema = z.object({ id: z.string().uuid() })
export const createCategorySchema = z.object({ name: z.string().trim().min(2).max(80), slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(80), description: z.string().trim().max(500).nullable().optional(), position: z.number().int().positive().optional(), is_active: z.boolean().default(true) })
export const updateCategorySchema = z.object({ name: z.string().trim().min(2).max(80).optional(), slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(80).optional(), description: z.string().trim().max(500).nullable().optional(), position: z.number().int().positive().optional(), is_active: z.boolean().optional() }).refine((value) => Object.keys(value).length > 0)
export type CreateCategoryBody = z.infer<typeof createCategorySchema>
export type UpdateCategoryBody = z.infer<typeof updateCategorySchema>
