import { randomUUID } from 'node:crypto'
import { describe, expect, it, vi } from 'vitest'
import { initializeModels } from '../../database/models.js'
import { Course } from '../courses/course.model.js'
import type { ICourseRepository } from '../courses/course.repository.js'
import { Enrollment } from '../enrollments/enrollment.model.js'
import type { IEnrollmentRepository } from '../enrollments/enrollment.repository.js'
import { Lesson } from './lesson.model.js'
import type { ILessonRepository } from './lesson.repository.js'
import type { ILessonProgressRepository } from './lesson-progress.repository.js'
import { LearningProgressService } from './learning-progress.service.js'
initializeModels()
function setup() {
  const userId = randomUUID(), courseId = randomUUID(), enrollmentId = randomUUID(), moduleId = randomUUID()
  const course = Course.build({ id: courseId, teacherId: randomUUID(), title: 'Cours', description: null, level: 'beginner', category: 'Dev', status: 'published', publishedAt: new Date() })
  const enrollment = Enrollment.build({ id: enrollmentId, userId, courseId, status: 'active', completedAt: null })
  const lessons = [1, 2].map((position) => Lesson.build({ id: randomUUID(), courseId, moduleId, title: 'Leçon ' + position, slug: 'lesson-' + position, description: null, content: 'Contenu', videoUrl: null, durationMinutes: 10, moduleTitle: 'Module 1', position, isPublished: true, isPreview: position === 1 }))
  const firstLesson = lessons[0]!
  const secondLesson = lessons[1]!
  const courses: ICourseRepository = { list: vi.fn(), listByTeacher: vi.fn(), create: vi.fn(), findById: vi.fn(async () => course), update: vi.fn() }
  const enrollments: IEnrollmentRepository = { findByUserAndCourse: vi.fn(async () => enrollment), create: vi.fn(), createManyForCourse: vi.fn(), listByUser: vi.fn() }
  const lessonRepository: ILessonRepository = { listByCourse: vi.fn(async () => lessons), findById: vi.fn(), create: vi.fn(), update: vi.fn(), delete: vi.fn() }
  const progress: ILessonProgressRepository = { listCompletedLessonIds: vi.fn(async () => []), markCompleted: vi.fn(), getPositions: vi.fn(async () => new Map([[firstLesson.id, 45]])), savePosition: vi.fn(async () => undefined) }
  return { userId, courseId, lessons, firstLesson, secondLesson, courses, enrollments, lessonRepository, progress, service: new LearningProgressService(courses, enrollments, lessonRepository, progress) }
}
describe('LearningProgressService', () => {
  it('returns course, module and resume progress summaries', async () => {
    const f = setup()
    const result = await f.service.getCourseProgress(f.userId, f.courseId)
    expect(result).toMatchObject({ progress_percent: 0, completed_lessons: 0, total_lessons: 2, current_lesson_id: f.firstLesson.id, next_lesson_id: f.secondLesson.id, estimated_remaining_minutes: 20 })
    expect(result.lessons[0]?.last_position_seconds).toBe(45)
    expect(result.modules[0]?.module_title).toBe('Module 1')
  })
  it('includes quiz results in the learner progress summary', async () => {
    const f = setup()
    const quizResults = { listResults: vi.fn(async () => [{ quiz_id: randomUUID(), quiz_title: 'Quiz 1', lesson_id: f.firstLesson.id, module_id: f.firstLesson.moduleId, score: 80, passed: true, submitted_at: new Date() }]) }
    const service = new LearningProgressService(f.courses, f.enrollments, f.lessonRepository, f.progress, quizResults)
    const result = await service.getCourseProgress(f.userId, f.courseId)
    expect(result.quiz_results).toHaveLength(1)
    expect(result.quiz_results[0]).toMatchObject({ score: 80, passed: true })
  })

  it('saves playback position for the next unlocked lesson', async () => {
    const f = setup()
    const result = await f.service.savePosition(f.userId, f.courseId, f.firstLesson.id, 75)
    expect(result).toMatchObject({ lesson_id: f.firstLesson.id, last_position_seconds: 75, saved: true })
    expect(f.progress.savePosition).toHaveBeenCalledWith(expect.any(String), f.firstLesson.id, 75)
  })
  it('rejects playback updates beyond the sequentially unlocked lesson', async () => {
    const f = setup()
    await expect(f.service.savePosition(f.userId, f.courseId, f.secondLesson.id, 20)).rejects.toMatchObject({ status: 403 })
  })
})
