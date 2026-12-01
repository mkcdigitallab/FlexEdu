import { QueryTypes, col, fn } from 'sequelize'
import { sequelize } from '../../database/sequelize.js'
import { User } from '../users/user.model.js'
import { Course } from '../courses/course.model.js'
import { Enrollment } from '../enrollments/enrollment.model.js'
import { CourseReview } from '../course-reviews/course-review.model.js'
import { LiveSession } from '../live-sessions/live-session.model.js'

type SqlRow = Record<string, unknown>

type DashboardQuery = (sql: string, replacements: Record<string, unknown>) => Promise<SqlRow[]>

export class DashboardService {
  constructor(
    private readonly runQuery: DashboardQuery = (sql, replacements) =>
      sequelize.query(sql, { replacements, type: QueryTypes.SELECT }) as Promise<SqlRow[]>,
  ) {}

  private selectRows<T extends SqlRow>(sql: string, replacements: Record<string, unknown> = {}): Promise<T[]> {
    return this.runQuery(sql, replacements) as Promise<T[]>
  }
  async teacher(userId: string) {
    const [
      totalCourses,
      publishedCourses,
      draftCourses,
      activeEnrollments,
      completedEnrollments,
      ratingRows,
      coursePerformance,
      abandonedLessons,
      revenueRows,
    ] = await Promise.all([
      Course.count({ where: { teacherId: userId } }),
      Course.count({ where: { teacherId: userId, status: 'published' } }),
      Course.count({ where: { teacherId: userId, status: 'draft' } }),
      Enrollment.count({ where: { status: 'active' }, include: [{ model: Course, as: 'course', where: { teacherId: userId }, attributes: [] }], distinct: true }),
      Enrollment.count({ where: { status: 'completed' }, include: [{ model: Course, as: 'course', where: { teacherId: userId }, attributes: [] }], distinct: true }),
      CourseReview.findAll({ attributes: ['rating'], where: { isApproved: true }, include: [{ model: Course, as: 'course', where: { teacherId: userId }, attributes: [] }] }),
      this.selectRows<SqlRow>(
        `SELECT c.id AS course_id, c.title,
          (SELECT COUNT(*) FROM enrollments e WHERE e.course_id = c.id AND e.status IN ('active', 'completed')) AS students,
          (SELECT COUNT(*) FROM enrollments e WHERE e.course_id = c.id AND e.status = 'completed') AS completed_enrollments,
          (SELECT ROUND(AVG(r.rating), 2) FROM course_reviews r WHERE r.course_id = c.id AND r.is_approved = 1) AS rating_average,
          (SELECT COUNT(*) FROM course_reviews r WHERE r.course_id = c.id AND r.is_approved = 1) AS rating_count,
          (SELECT ROUND(AVG(qa.score), 2) FROM quizzes q INNER JOIN quiz_attempts qa ON qa.quiz_id = q.id INNER JOIN enrollments qe ON qe.id = qa.enrollment_id AND qe.status IN ('active', 'completed') WHERE q.course_id = c.id AND qa.submitted_at IS NOT NULL) AS quiz_average
        FROM courses c WHERE c.teacher_id = :teacherId ORDER BY students DESC, c.created_at DESC`,
        { teacherId: userId },
      ),
      this.selectRows<SqlRow>(
        `SELECT l.id AS lesson_id, l.title, c.id AS course_id, c.title AS course_title,
          COUNT(lp.id) AS unfinished_progress_count
        FROM lesson_progress lp
        INNER JOIN enrollments e ON e.id = lp.enrollment_id AND e.status = 'active'
        INNER JOIN lessons l ON l.id = lp.lesson_id
        INNER JOIN courses c ON c.id = l.course_id
        WHERE c.teacher_id = :teacherId AND lp.completed = 0
        GROUP BY l.id, l.title, c.id, c.title
        ORDER BY unfinished_progress_count DESC
        LIMIT 5`,
        { teacherId: userId },
      ),
      this.selectRows<SqlRow>(
        `SELECT COALESCE(SUM(o.amount_cents), 0) AS total_amount_cents,
          COUNT(o.id) AS paid_orders
        FROM orders o INNER JOIN courses c ON c.id = o.course_id
        WHERE c.teacher_id = :teacherId AND o.status = 'paid'`,
        { teacherId: userId },
      ),
    ])

    const ratings = ratingRows.map((row) => Number(row.rating))
    const enrollmentTotal = activeEnrollments + completedEnrollments
    const revenue = revenueRows[0] ?? {}

    return {
      courses: { total: totalCourses, published: publishedCourses, drafts: draftCourses },
      enrollments: {
        active: activeEnrollments,
        completed: completedEnrollments,
        students: enrollmentTotal,
        completion_rate: enrollmentTotal ? Math.round((completedEnrollments / enrollmentTotal) * 10000) / 100 : 0,
      },
      reviews: {
        count: ratings.length,
        average: ratings.length ? Math.round((ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length) * 100) / 100 : 0,
      },
      course_performance: coursePerformance.map((row) => ({
        course_id: String(row.course_id),
        title: String(row.title),
        students: Number(row.students ?? 0),
        completed_enrollments: Number(row.completed_enrollments ?? 0),
        rating_average: Number(row.rating_average ?? 0),
        rating_count: Number(row.rating_count ?? 0),
        quiz_average: Number(row.quiz_average ?? 0),
      })),
      most_abandoned_lessons: abandonedLessons.map((row) => ({
        lesson_id: String(row.lesson_id),
        title: String(row.title),
        course_id: String(row.course_id),
        course_title: String(row.course_title),
        unfinished_progress_count: Number(row.unfinished_progress_count ?? 0),
      })),
      revenue: {
        total_amount_cents: Number(revenue.total_amount_cents ?? 0),
        paid_orders: Number(revenue.paid_orders ?? 0),
        currency: 'XOF',
      },
    }
  }

  async admin() {
    const [users, courses, enrollments, pendingReviews, liveSessions, topCourses, enrollmentsByMonth] = await Promise.all([
      User.findAll({ attributes: ['role', [fn('COUNT', col('id')), 'count']], group: ['role'], raw: true }) as unknown as Promise<Array<{ role: string; count: number | string }>>,
      Course.findAll({ attributes: ['status', [fn('COUNT', col('id')), 'count']], group: ['status'], raw: true }) as unknown as Promise<Array<{ status: string; count: number | string }>>,
      Enrollment.findAll({ attributes: ['status', [fn('COUNT', col('id')), 'count']], group: ['status'], raw: true }) as unknown as Promise<Array<{ status: string; count: number | string }>>,
      CourseReview.count({ where: { isApproved: false } }),
      LiveSession.count({ where: { status: 'live' } }),
      this.selectRows<SqlRow>(
        `SELECT c.id AS course_id, c.title, COUNT(e.id) AS enrollment_count
        FROM courses c LEFT JOIN enrollments e ON e.course_id = c.id AND e.status IN ('active', 'completed')
        WHERE c.status <> 'archived'
        GROUP BY c.id, c.title
        ORDER BY enrollment_count DESC, c.created_at DESC
        LIMIT 5`,
      ),
      this.selectRows<SqlRow>(
        `SELECT DATE_FORMAT(created_at, '%Y-%m') AS period, COUNT(*) AS enrollment_count
        FROM enrollments
        GROUP BY DATE_FORMAT(created_at, '%Y-%m')
        ORDER BY period DESC
        LIMIT 6`,
      ),
    ])
    const counts = (rows: Array<{ [key: string]: string | number }>, key: string) => Object.fromEntries(rows.map((row) => [row[key], Number(row.count)]))
    return {
      users: counts(users, 'role'),
      courses: counts(courses, 'status'),
      enrollments: counts(enrollments, 'status'),
      pending_reviews: pendingReviews,
      live_sessions: liveSessions,
      top_courses: topCourses.map((row) => ({ course_id: String(row.course_id), title: String(row.title), enrollment_count: Number(row.enrollment_count ?? 0) })),
      enrollments_by_month: enrollmentsByMonth.map((row) => ({ period: String(row.period), enrollment_count: Number(row.enrollment_count ?? 0) })),
    }
  }
}
