import { col, fn } from 'sequelize'
import { User } from '../users/user.model.js'
import { Course } from '../courses/course.model.js'
import { Enrollment } from '../enrollments/enrollment.model.js'
import { CourseReview } from '../course-reviews/course-review.model.js'
import { LiveSession } from '../live-sessions/live-session.model.js'
export class DashboardService {
  async teacher(userId: string) {
    const [totalCourses, publishedCourses, draftCourses, activeEnrollments, completedEnrollments, ratingRows] = await Promise.all([
      Course.count({ where: { teacherId: userId } }),
      Course.count({ where: { teacherId: userId, status: 'published' } }),
      Course.count({ where: { teacherId: userId, status: 'draft' } }),
      Enrollment.count({ where: { status: 'active' }, include: [{ model: Course, as: 'course', where: { teacherId: userId }, attributes: [] }], distinct: true }),
      Enrollment.count({ where: { status: 'completed' }, include: [{ model: Course, as: 'course', where: { teacherId: userId }, attributes: [] }], distinct: true }),
      CourseReview.findAll({ attributes: ['rating'], where: { isApproved: true }, include: [{ model: Course, as: 'course', where: { teacherId: userId }, attributes: [] }] }),
    ])
    const ratings = ratingRows.map((row) => row.rating)
    return { courses: { total: totalCourses, published: publishedCourses, drafts: draftCourses }, enrollments: { active: activeEnrollments, completed: completedEnrollments }, reviews: { count: ratings.length, average: ratings.length ? Math.round((ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length) * 100) / 100 : 0 } }
  }
  async admin() {
    const [users, courses, enrollments, pendingReviews, liveSessions] = await Promise.all([
      User.findAll({ attributes: ['role', [fn('COUNT', col('id')), 'count']], group: ['role'], raw: true }) as unknown as Promise<Array<{ role: string; count: number | string }>>,
      Course.findAll({ attributes: ['status', [fn('COUNT', col('id')), 'count']], group: ['status'], raw: true }) as unknown as Promise<Array<{ status: string; count: number | string }>>,
      Enrollment.findAll({ attributes: ['status', [fn('COUNT', col('id')), 'count']], group: ['status'], raw: true }) as unknown as Promise<Array<{ status: string; count: number | string }>>,
      CourseReview.count({ where: { isApproved: false } }),
      LiveSession.count({ where: { status: 'live' } }),
    ])
    const counts = (rows: Array<{ [key: string]: string | number }>, key: string) => Object.fromEntries(rows.map((row) => [row[key], Number(row.count)]))
    return { users: counts(users, 'role'), courses: counts(courses, 'status'), enrollments: counts(enrollments, 'status'), pending_reviews: pendingReviews, live_sessions: liveSessions }
  }
}
