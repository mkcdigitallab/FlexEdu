import { describe, expect, it } from 'vitest'
import { createCourseReviewSchema, moderateCourseReviewSchema, updateCourseReviewSchema } from './course-review.schema.js'
describe('course review schemas', () => {
  it('accepts ratings from one to five only', () => { expect(createCourseReviewSchema.safeParse({ rating: 5, comment: 'Très bien' }).success).toBe(true); expect(createCourseReviewSchema.safeParse({ rating: 6 }).success).toBe(false) })
  it('requires non-empty updates and boolean moderation', () => { expect(updateCourseReviewSchema.safeParse({}).success).toBe(false); expect(moderateCourseReviewSchema.safeParse({ is_approved: 'yes' }).success).toBe(false) })
})
