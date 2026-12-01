import { CourseReview } from './course-review.model.js'
import { User } from '../users/user.model.js'
export interface ICourseReviewRepository {
  list(courseId: string, page: number, perPage: number): Promise<{ rows: CourseReview[]; count: number }>
  findById(id: string): Promise<CourseReview | null>
  findByUserAndCourse(userId: string, courseId: string): Promise<CourseReview | null>
  create(data: { courseId: string; userId: string; rating: number; comment?: string | null }): Promise<CourseReview>
  update(review: CourseReview, data: { rating?: number; comment?: string | null; isApproved?: boolean }): Promise<CourseReview>
  delete(review: CourseReview): Promise<void>
}
export class CourseReviewRepository implements ICourseReviewRepository {
  list(courseId: string, page: number, perPage: number) { return CourseReview.findAndCountAll({ where: { courseId, isApproved: true }, include: [{ model: User, as: 'user', attributes: ['id', 'name'] }], order: [['createdAt', 'DESC']], limit: perPage, offset: (page - 1) * perPage, distinct: true }) }
  findById(id: string) { return CourseReview.findByPk(id) }
  findByUserAndCourse(userId: string, courseId: string) { return CourseReview.findOne({ where: { userId, courseId } }) }
  create(data: { courseId: string; userId: string; rating: number; comment?: string | null }) { return CourseReview.create(data) }
  update(review: CourseReview, data: { rating?: number; comment?: string | null; isApproved?: boolean }) { return review.update(data) }
  async delete(review: CourseReview) { await review.destroy() }
}
