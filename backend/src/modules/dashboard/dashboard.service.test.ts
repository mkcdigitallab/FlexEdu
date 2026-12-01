import { afterEach, describe, expect, it, vi } from 'vitest'
import { initializeModels } from '../../database/models.js'
import { Course } from '../courses/course.model.js'
import { Enrollment } from '../enrollments/enrollment.model.js'
import { CourseReview } from '../course-reviews/course-review.model.js'
import { User } from '../users/user.model.js'
import { LiveSession } from '../live-sessions/live-session.model.js'
import { DashboardService } from './dashboard.service.js'
initializeModels()
afterEach(() => vi.restoreAllMocks())
describe('DashboardService', () => {
  it('returns teacher course, enrollment and rating aggregates', async () => {
    vi.spyOn(Course, 'count').mockResolvedValueOnce(4).mockResolvedValueOnce(3).mockResolvedValueOnce(1)
    vi.spyOn(Enrollment, 'count').mockResolvedValueOnce(12).mockResolvedValueOnce(5)
    vi.spyOn(CourseReview, 'findAll').mockResolvedValue([{ rating: 4 }, { rating: 5 }] as never)
    const result = await new DashboardService().teacher('teacher-id')
    expect(result).toEqual({ courses: { total: 4, published: 3, drafts: 1 }, enrollments: { active: 12, completed: 5 }, reviews: { count: 2, average: 4.5 } })
  })
  it('returns grouped platform totals for administrators', async () => {
    vi.spyOn(User, 'findAll').mockResolvedValue([{ role: 'learner', count: '12' }] as never)
    vi.spyOn(Course, 'findAll').mockResolvedValue([{ status: 'published', count: '4' }] as never)
    vi.spyOn(Enrollment, 'findAll').mockResolvedValue([{ status: 'active', count: '8' }] as never)
    vi.spyOn(CourseReview, 'count').mockResolvedValue(3)
    vi.spyOn(LiveSession, 'count').mockResolvedValue(1)
    const result = await new DashboardService().admin()
    expect(result).toEqual({ users: { learner: 12 }, courses: { published: 4 }, enrollments: { active: 8 }, pending_reviews: 3, live_sessions: 1 })
  })
})
