import { afterEach, describe, expect, it, vi } from 'vitest'
import { initializeModels } from '../../database/models.js'
import { sequelize } from '../../database/sequelize.js'
import { Course } from '../courses/course.model.js'
import { Enrollment } from '../enrollments/enrollment.model.js'
import { CourseReview } from '../course-reviews/course-review.model.js'
import { User } from '../users/user.model.js'
import { LiveSession } from '../live-sessions/live-session.model.js'
import { DashboardService } from './dashboard.service.js'

initializeModels()
afterEach(() => vi.restoreAllMocks())

describe('DashboardService', () => {
  it('returns teacher course, enrollment, rating, quiz, abandonment and revenue metrics', async () => {
    vi.spyOn(Course, 'count').mockResolvedValueOnce(4).mockResolvedValueOnce(3).mockResolvedValueOnce(1)
    vi.spyOn(Enrollment, 'count').mockResolvedValueOnce(12).mockResolvedValueOnce(5)
    vi.spyOn(CourseReview, 'findAll').mockResolvedValue([{ rating: 4 }, { rating: 5 }] as never)
    vi.spyOn(sequelize, 'query')
      .mockResolvedValueOnce([{ course_id: 'course-1', title: 'JavaScript', students: 10, completed_enrollments: 4, rating_average: 4.5, rating_count: 2, quiz_average: 82 }] as never)
      .mockResolvedValueOnce([{ lesson_id: 'lesson-1', title: 'Boucles', course_id: 'course-1', course_title: 'JavaScript', unfinished_progress_count: 7 }] as never)
      .mockResolvedValueOnce([{ total_amount_cents: 12500, paid_orders: 2 }] as never)

    const result = await new DashboardService().teacher('teacher-id')
    expect(result).toEqual({
      courses: { total: 4, published: 3, drafts: 1 },
      enrollments: { active: 12, completed: 5, students: 17, completion_rate: 29.41 },
      reviews: { count: 2, average: 4.5 },
      course_performance: [{ course_id: 'course-1', title: 'JavaScript', students: 10, completed_enrollments: 4, rating_average: 4.5, rating_count: 2, quiz_average: 82 }],
      most_abandoned_lessons: [{ lesson_id: 'lesson-1', title: 'Boucles', course_id: 'course-1', course_title: 'JavaScript', unfinished_progress_count: 7 }],
      revenue: { total_amount_cents: 12500, paid_orders: 2, currency: 'XOF' },
    })
  })

  it('returns grouped platform totals and trends for administrators', async () => {
    vi.spyOn(User, 'findAll').mockResolvedValue([{ role: 'learner', count: '12' }] as never)
    vi.spyOn(Course, 'findAll').mockResolvedValue([{ status: 'published', count: '4' }] as never)
    vi.spyOn(Enrollment, 'findAll').mockResolvedValue([{ status: 'active', count: '8' }] as never)
    vi.spyOn(CourseReview, 'count').mockResolvedValue(3)
    vi.spyOn(LiveSession, 'count').mockResolvedValue(1)
    vi.spyOn(sequelize, 'query')
      .mockResolvedValueOnce([{ course_id: 'course-1', title: 'JavaScript', enrollment_count: 20 }] as never)
      .mockResolvedValueOnce([{ period: '2026-12', enrollment_count: 8 }] as never)

    const result = await new DashboardService().admin()
    expect(result).toEqual({
      users: { learner: 12 },
      courses: { published: 4 },
      enrollments: { active: 8 },
      pending_reviews: 3,
      live_sessions: 1,
      top_courses: [{ course_id: 'course-1', title: 'JavaScript', enrollment_count: 20 }],
      enrollments_by_month: [{ period: '2026-12', enrollment_count: 8 }],
    })
  })
})
