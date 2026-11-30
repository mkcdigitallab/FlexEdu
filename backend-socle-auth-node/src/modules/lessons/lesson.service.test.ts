import { randomUUID } from 'node:crypto'
import { describe, expect, it, vi } from 'vitest'
import { Course } from '../courses/course.model.js'
import { Enrollment } from '../enrollments/enrollment.model.js'
import { Lesson } from './lesson.model.js'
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
    title: 'Introduction',
    description: null,
    content: 'Contenu',
    videoUrl: null,
    durationMinutes: 15,
    position: 1,
    isPublished: true,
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
  const lessons: ILessonRepository = {
    listByCourse: vi.fn(async () => [lesson]),
    findById: vi.fn(async () => lesson),
    create: vi.fn(async () => lesson),
    update: vi.fn(async () => lesson),
    delete: vi.fn(async () => undefined),
  }
  return { course, lesson, courses, enrollments, lessons, service: new LessonService(lessons, courses, enrollments) }
}

describe('LessonService access and listing', () => {
  it('returns published lessons to an enrolled learner', async () => {
    const f = fixtures()
    const result = await f.service.list(f.course.id, { userId: randomUUID(), role: 'learner' })
    expect(result).toHaveLength(1)
    expect(f.lessons.listByCourse).toHaveBeenCalledWith(f.course.id, true)
  })

  it('does not expose lessons to a learner who is not enrolled', async () => {
    const f = fixtures()
    vi.mocked(f.enrollments.findByUserAndCourse).mockResolvedValue(null)
    await expect(f.service.list(f.course.id, { userId: randomUUID(), role: 'learner' }))
      .rejects.toMatchObject({ status: 403 })
  })

  it('allows the owning teacher to see unpublished lessons', async () => {
    const f = fixtures('draft')
    const result = await f.service.list(f.course.id, { userId: f.course.teacherId, role: 'teacher' })
    expect(result).toHaveLength(1)
    expect(f.lessons.listByCourse).toHaveBeenCalledWith(f.course.id, false)
  })

  it('blocks another teacher from managing lessons', async () => {
    const f = fixtures()
    await expect(f.service.create(f.course.id, {
      title: 'Nouvelle leçon', content: 'Contenu', is_published: false,
    }, { userId: randomUUID(), role: 'teacher' })).rejects.toMatchObject({ status: 403 })
  })
})
