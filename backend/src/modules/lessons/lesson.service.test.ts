import { randomUUID } from 'node:crypto'
import { describe, expect, it, vi } from 'vitest'
import { Course } from '../courses/course.model.js'
import { Enrollment } from '../enrollments/enrollment.model.js'
import { Lesson } from './lesson.model.js'
import type { ILessonProgressRepository } from './lesson-progress.repository.js'
import { initializeModels } from '../../database/models.js'
import type { ILessonRepository } from './lesson.repository.js'
import type { ICourseRepository } from '../courses/course.repository.js'
import type { IEnrollmentRepository } from '../enrollments/enrollment.repository.js'
import { LessonService } from './lesson.service.js'

initializeModels()

function fixtures(status: 'published' | 'draft' = 'published') {
  const teacherId = randomUUID()
  const course = Course.build({
    id: randomUUID(),
    teacherId,
    title: 'React pour débutants',
    description: null,
    level: 'beginner',
    category: 'Dev',
    status,
    publishedAt: status === 'published' ? new Date() : null,
  })
  const lesson = Lesson.build({
    id: randomUUID(),
    courseId: course.id,
    moduleId: randomUUID(),
    title: 'Introduction',
    description: null,
    content: 'Contenu',
    videoUrl: null,
    durationMinutes: 15,
    position: 1,
    isPublished: true,
    isPreview: true,
  })
  const courses: ICourseRepository = {
    list: vi.fn(), listByTeacher: vi.fn(), create: vi.fn(),
    findById: vi.fn(async () => course), update: vi.fn(),
  }
  const enrollments: IEnrollmentRepository = {
    findByUserAndCourse: vi.fn(async () => Enrollment.build({
      id: randomUUID(), userId: randomUUID(), courseId: course.id, status: 'active',
    })),
    create: vi.fn(), createManyForCourse: vi.fn(), listByUser: vi.fn(),
  }
  const secondLesson = Lesson.build({
    id: randomUUID(),
    courseId: course.id,
    title: 'Deuxième étape',
    description: null,
    content: 'Suite du cours',
    videoUrl: null,
    durationMinutes: 20,
    position: 2,
    isPublished: true,
    isPreview: false,
  })
  const lessonRows = [lesson, secondLesson]
  const lessons: ILessonRepository = {
    listByCourse: vi.fn(async () => lessonRows),
    findById: vi.fn(async (_courseId, lessonId) =>
      lessonRows.find(({ id }) => id === lessonId) ?? null,
    ),
    create: vi.fn(async () => lesson),
    update: vi.fn(async () => lesson),
    delete: vi.fn(async () => undefined),
  }
  const completedLessonIds: string[] = []
  const progress: ILessonProgressRepository = {
    listCompletedLessonIds: vi.fn(async () => completedLessonIds),
    markCompleted: vi.fn(async (_enrollmentId, lessonId) => {
      completedLessonIds.push(lessonId)
    }),
  }
  return {
    course,
    lesson,
    secondLesson,
    courses,
    enrollments,
    lessons,
    progress,
    completedLessonIds,
    service: new LessonService(lessons, courses, enrollments, progress),
  }
}

describe('LessonService access and listing', () => {
  it('returns published lessons to an enrolled learner', async () => {
    const f = fixtures()
    const result = await f.service.list(f.course.id, { userId: randomUUID(), role: 'learner' })
    expect(result).toHaveLength(2)
    expect(result[0]).toMatchObject({ is_locked: false, is_completed: false })
    expect(result[1]).toMatchObject({
      is_locked: true,
      is_completed: false,
      content: '',
      video_url: null,
    })
    expect(f.lessons.listByCourse).toHaveBeenCalledWith(f.course.id, true)
  })

  it('requires passing published quizzes before completing a lesson', async () => {
    const f = fixtures()
    const quizCompletion = { hasPassedRequiredQuiz: vi.fn(async () => false) }
    const service = new LessonService(f.lessons, f.courses, f.enrollments, f.progress, undefined, quizCompletion)
    await expect(service.complete(f.course.id, f.lesson.id, { userId: randomUUID(), role: 'learner' })).rejects.toMatchObject({ status: 403 })
    expect(quizCompletion.hasPassedRequiredQuiz).toHaveBeenCalled()
    expect(f.progress.markCompleted).not.toHaveBeenCalled()
  })

  it('blocks direct access to a later lesson until earlier lessons are complete', async () => {
    const f = fixtures()
    await expect(f.service.get(
      f.course.id,
      f.secondLesson.id,
      { userId: randomUUID(), role: 'learner' },
    )).rejects.toMatchObject({ status: 403 })
  })

  it('unlocks lessons in order after the learner completes the current lesson', async () => {
    const f = fixtures()
    const requester = { userId: randomUUID(), role: 'learner' as const }

    await f.service.complete(f.course.id, f.lesson.id, requester)
    const result = await f.service.list(f.course.id, requester)

    expect(f.progress.markCompleted).toHaveBeenCalledWith(
      expect.any(String),
      f.lesson.id,
    )
    expect(result[0]).toMatchObject({ is_completed: true, is_locked: false })
    expect(result[1]).toMatchObject({ is_completed: false, is_locked: false })
  })

  it('issues a certificate when final completion is confirmed', async () => {
    const f = fixtures()
    const requester = { userId: randomUUID(), role: 'learner' as const }
    const enrollment = Enrollment.build({ id: randomUUID(), userId: requester.userId, courseId: f.course.id, status: 'active' })
    vi.mocked(f.enrollments.findByUserAndCourse).mockResolvedValue(enrollment)
    const complete = vi.fn(async () => true)
    const issuer = { ensureIssued: vi.fn(async () => undefined) }
    const progress = { ...f.progress, completeLessonAndUpdateEnrollment: complete }
    const service = new LessonService(f.lessons, f.courses, f.enrollments, progress, issuer)
    await service.complete(f.course.id, f.lesson.id, requester)
    expect(issuer.ensureIssued).toHaveBeenCalledWith(enrollment!.id, requester.userId, f.course.id)
  })

  it('requires a published lesson quiz to be passed before completion (403)', async () => {
    const f = fixtures()
    const quizCompletion = { hasPassedRequiredQuiz: vi.fn(async () => false) }
    const service = new LessonService(f.lessons, f.courses, f.enrollments, f.progress, undefined, quizCompletion)
    await expect(service.complete(f.course.id, f.lesson.id, { userId: randomUUID(), role: 'learner' })).rejects.toMatchObject({ status: 403 })
    expect(f.progress.markCompleted).not.toHaveBeenCalled()
  })

  it('rejects completing a lesson out of sequence', async () => {
    const f = fixtures()
    await expect(f.service.complete(
      f.course.id,
      f.secondLesson.id,
      { userId: randomUUID(), role: 'learner' },
    )).rejects.toMatchObject({ status: 403 })
    expect(f.progress.markCompleted).not.toHaveBeenCalled()
  })

  it('exposes only preview content to a learner who is not enrolled', async () => {
    const f = fixtures()
    vi.mocked(f.enrollments.findByUserAndCourse).mockResolvedValue(null)
    const result = await f.service.list(f.course.id, { userId: randomUUID(), role: 'learner' })
    expect(result[0]).toMatchObject({ is_locked: false, is_preview: true, content: 'Contenu' })
    expect(result[1]).toMatchObject({ is_locked: true, is_preview: false, content: '' })
  })

  it('allows anonymous access to a published preview lesson only', async () => {
    const f = fixtures()
    const preview = await f.service.get(f.course.id, f.lesson.id)
    expect(preview.content).toBe('Contenu')
    await expect(f.service.get(f.course.id, f.secondLesson.id)).rejects.toMatchObject({ status: 403 })
  })

  it('allows the owning teacher to see unpublished lessons', async () => {
    const f = fixtures('draft')
    const result = await f.service.list(f.course.id, { userId: f.course.teacherId, role: 'teacher' })
    expect(result).toHaveLength(2)
    expect(f.lessons.listByCourse).toHaveBeenCalledWith(f.course.id, false)
  })

  it('sanitizes dangerous HTML and javascript URLs before persistence', async () => {
    const f = fixtures()
    await f.service.create(f.course.id, {
      title: 'Leçon sûre',
      lesson_type: 'text',
      content_format: 'markdown',
      module_title: 'Module 1',
      content: '<script>alert(1)</script><img src="x" onerror="alert(1)"><a href="javascript:alert(1)">lien</a>',
      is_published: false,
      is_preview: false,
    }, { userId: f.course.teacherId, role: 'teacher' })
    const saved = vi.mocked(f.lessons.create).mock.calls[0]?.[0]
    expect(saved?.content).not.toContain('<script>')
    expect(saved?.content).not.toContain('onerror')
    expect(saved?.content).not.toContain('javascript:')
  })

  it('blocks another teacher from managing lessons', async () => {
    const f = fixtures()
    await expect(f.service.create(f.course.id, {
      title: 'Nouvelle leçon', lesson_type: 'text', content_format: 'markdown', module_title: 'Module 1', content: 'Contenu', is_published: false, is_preview: false,
    }, { userId: randomUUID(), role: 'teacher' })).rejects.toMatchObject({ status: 403 })
  })
})
