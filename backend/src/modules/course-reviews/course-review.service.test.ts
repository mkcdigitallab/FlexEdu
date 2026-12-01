import { randomUUID } from 'node:crypto'
import { describe, expect, it, vi } from 'vitest'
import { initializeModels } from '../../database/models.js'
import { Course } from '../courses/course.model.js'
import type { ICourseRepository } from '../courses/course.repository.js'
import { Enrollment } from '../enrollments/enrollment.model.js'
import type { IEnrollmentRepository } from '../enrollments/enrollment.repository.js'
import { CourseReview } from './course-review.model.js'
import type { ICourseReviewRepository } from './course-review.repository.js'
import { CourseReviewService } from './course-review.service.js'
initializeModels()
function setup() {
  const userId = randomUUID(), courseId = randomUUID()
  const course = Course.build({ id: courseId, teacherId: randomUUID(), title: 'Cours', description: null, level: 'beginner', category: 'dev', status: 'published' })
  const enrollment = Enrollment.build({ id: randomUUID(), userId, courseId, status: 'active', completedAt: null })
  const review = CourseReview.build({ id: randomUUID(), courseId, userId, rating: 5, comment: 'Très bien', isApproved: false })
  const reviews: ICourseReviewRepository = { list: vi.fn(async () => ({ rows: [review], count: 1 })), listForModeration: vi.fn(async () => ({ rows: [review], count: 1 })), findById: vi.fn(async () => review), findByUserAndCourse: vi.fn(async () => null), create: vi.fn(async () => review), update: vi.fn(async (_item, data) => { Object.assign(review, data); return review }), delete: vi.fn(async () => undefined) }
  const courses: ICourseRepository = { list: vi.fn(), listByTeacher: vi.fn(), create: vi.fn(), findById: vi.fn(async () => course), update: vi.fn() }
  const enrollments: IEnrollmentRepository = { findByUserAndCourse: vi.fn(async () => enrollment), create: vi.fn(), createManyForCourse: vi.fn(), listByUser: vi.fn() }
  return { userId, courseId, review, reviews, service: new CourseReviewService(reviews, courses, enrollments) }
}
describe('CourseReviewService', () => {
  it('allows enrolled learners to submit an unapproved review', async () => {
    const f = setup()
    const result = await f.service.create(f.courseId, { rating: 5, comment: 'Excellent' }, { userId: f.userId, role: 'learner' })
    expect(result).toMatchObject({ rating: 5, is_approved: false })
  })
  it('prevents duplicate reviews', async () => {
    const f = setup()
    f.reviews.findByUserAndCourse = vi.fn(async () => f.review)
    await expect(f.service.create(f.courseId, { rating: 4 }, { userId: f.userId, role: 'learner' })).rejects.toMatchObject({ status: 409 })
    expect(f.reviews.create).not.toHaveBeenCalled()
  })
  it('resets moderation when the author edits a published review', async () => {
    const f = setup()
    f.review.isApproved = true
    await f.service.update(f.review.id, { comment: 'Correction' }, { userId: f.userId, role: 'learner' })
    expect(f.reviews.update).toHaveBeenCalledWith(f.review, { comment: 'Correction', isApproved: false })
  })
})
