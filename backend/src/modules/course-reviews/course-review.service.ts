import { UniqueConstraintError } from 'sequelize'
import { ConflictError, ForbiddenError, NotFoundError } from '../../shared/errors.js'
import type { RequesterContext } from '../courses/course.service.js'
import type { ICourseRepository } from '../courses/course.repository.js'
import type { IEnrollmentRepository } from '../enrollments/enrollment.repository.js'
import type { CreateCourseReviewBody, UpdateCourseReviewBody } from './course-review.schema.js'
import type { ICourseReviewRepository } from './course-review.repository.js'
export class CourseReviewService {
  constructor(private readonly reviews: ICourseReviewRepository, private readonly courses: ICourseRepository, private readonly enrollments: IEnrollmentRepository) {}
  async list(courseId: string, page: number, perPage: number) {
    const course = await this.courses.findById(courseId)
    if (!course || course.status !== 'published') throw new NotFoundError('Cours introuvable.')
    const { rows, count } = await this.reviews.list(courseId, page, perPage)
    return { items: rows.map((item) => item.toSafeJSON()), pagination: { page, per_page: perPage, total: count, total_pages: Math.ceil(count / perPage) } }
  }
  async listForModeration(page: number, perPage: number, status: 'pending' | 'approved' | 'all') {
    const { rows, count } = await this.reviews.listForModeration(page, perPage, status)
    return { items: rows.map((item) => item.toSafeJSON(true)), pagination: { page, per_page: perPage, total: count, total_pages: Math.ceil(count / perPage) } }
  }
  async create(courseId: string, input: CreateCourseReviewBody, requester: RequesterContext) {
    const course = await this.courses.findById(courseId)
    if (!course || course.status !== 'published') throw new NotFoundError('Cours introuvable.')
    if (requester.role !== 'learner') throw new ForbiddenError('Seuls les apprenants peuvent publier un avis.')
    const enrollment = await this.enrollments.findByUserAndCourse(requester.userId, courseId)
    if (!enrollment || !['active', 'completed'].includes(enrollment.status)) throw new ForbiddenError('Une inscription active est nécessaire pour donner un avis.')
    if (await this.reviews.findByUserAndCourse(requester.userId, courseId)) throw new ConflictError('Vous avez déjà donné un avis pour ce cours.')
    try {
      const review = await this.reviews.create({ courseId, userId: requester.userId, rating: input.rating, comment: input.comment ?? null })
      return review.toSafeJSON(true)
    } catch (error) {
      if (error instanceof UniqueConstraintError) throw new ConflictError('Vous avez déjà donné un avis pour ce cours.')
      throw error
    }
  }
  async update(reviewId: string, input: UpdateCourseReviewBody, requester: RequesterContext) {
    const review = await this.reviews.findById(reviewId)
    if (!review) throw new NotFoundError('Avis introuvable.')
    if (requester.role !== 'admin' && !(requester.role === 'learner' && requester.userId === review.userId)) throw new ForbiddenError('Vous ne pouvez pas modifier cet avis.')
    return (await this.reviews.update(review, { ...(input.rating !== undefined ? { rating: input.rating } : {}), ...(input.comment !== undefined ? { comment: input.comment } : {}), ...(requester.role === 'admin' ? {} : { isApproved: false }) })).toSafeJSON(true)
  }
  async moderate(reviewId: string, isApproved: boolean) {
    const review = await this.reviews.findById(reviewId)
    if (!review) throw new NotFoundError('Avis introuvable.')
    return (await this.reviews.update(review, { isApproved })).toSafeJSON(true)
  }
  async delete(reviewId: string, requester: RequesterContext) {
    const review = await this.reviews.findById(reviewId)
    if (!review) throw new NotFoundError('Avis introuvable.')
    if (requester.role !== 'admin' && !(requester.role === 'learner' && requester.userId === review.userId)) throw new ForbiddenError('Vous ne pouvez pas supprimer cet avis.')
    await this.reviews.delete(review)
  }
}
