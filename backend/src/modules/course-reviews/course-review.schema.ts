import { z } from 'zod'
export const courseReviewParamsSchema = z.object({ courseId: z.string().uuid() })
export const reviewIdParamsSchema = z.object({ reviewId: z.string().uuid() })
export const createCourseReviewSchema = z.object({ rating: z.number().int().min(1).max(5), comment: z.string().trim().max(3000).nullable().optional() })
export const updateCourseReviewSchema = z.object({ rating: z.number().int().min(1).max(5).optional(), comment: z.string().trim().max(3000).nullable().optional() }).refine((value) => Object.keys(value).length > 0)
export const moderateCourseReviewSchema = z.object({ is_approved: z.boolean() })
export const listCourseReviewsSchema = z.object({ page: z.coerce.number().int().min(1).default(1), per_page: z.coerce.number().int().min(1).max(50).default(20) })
export type CreateCourseReviewBody = z.infer<typeof createCourseReviewSchema>
export type UpdateCourseReviewBody = z.infer<typeof updateCourseReviewSchema>

export const listReviewModerationSchema = z.object({ page: z.coerce.number().int().min(1).default(1), per_page: z.coerce.number().int().min(1).max(50).default(20), status: z.enum(['pending', 'approved', 'all']).default('pending') })
