import { randomUUID } from 'node:crypto'
import { describe, expect, it, vi } from 'vitest'
import { initializeModels } from '../../database/models.js'
import { Course } from '../courses/course.model.js'
import type { ICourseRepository } from '../courses/course.repository.js'
import type { IEnrollmentRepository } from '../enrollments/enrollment.repository.js'
import type { ILessonRepository } from '../lessons/lesson.repository.js'
import { CourseModule } from './course-module.model.js'
import type { ICourseModuleRepository } from './course-module.repository.js'
import { CourseModuleService } from './course-module.service.js'

initializeModels()

describe('CourseModuleService', () => {
  it('returns a published curriculum with aggregated durations', async () => {
    const courseId = randomUUID()
    const moduleId = randomUUID()
    const course = Course.build({ id: courseId, teacherId: randomUUID(), title: 'Cours', description: null, level: 'beginner', category: 'Dev', status: 'published', publishedAt: new Date() })
    const module = CourseModule.build({ id: moduleId, courseId, title: 'Bases', description: null, position: 1, isPublished: true })
    const lesson = { id: randomUUID(), courseId, moduleId, title: 'Variables', description: null, content: 'Texte', videoUrl: null, durationMinutes: 12, moduleTitle: 'Bases', position: 1, isPublished: true, isPreview: true, createdAt: new Date(), updatedAt: new Date(), toSafeJSON: () => ({ id: randomUUID(), course_id: courseId, module_id: moduleId, title: 'Variables', description: null, content: 'Texte', video_url: null, duration_minutes: 12, module_title: 'Bases', position: 1, is_published: true, is_preview: true, created_at: new Date(), updated_at: new Date() }) }
    const modules: ICourseModuleRepository = { list: vi.fn(async () => [module]), find: vi.fn(), create: vi.fn(), update: vi.fn(), delete: vi.fn(), reorder: vi.fn() }
    const courses: ICourseRepository = { list: vi.fn(), listByTeacher: vi.fn(), create: vi.fn(), findById: vi.fn(async () => course), update: vi.fn() }
    const enrollments: IEnrollmentRepository = { findByUserAndCourse: vi.fn(), create: vi.fn(), createManyForCourse: vi.fn(), listByUser: vi.fn() }
    const lessons: ILessonRepository = { listByCourse: vi.fn(async () => [lesson as never]), findById: vi.fn(), create: vi.fn(), update: vi.fn(), delete: vi.fn() }
    const progress = { listCompletedLessonIds: vi.fn(async () => []), markCompleted: vi.fn(async () => undefined) }
    const service = new CourseModuleService(modules, courses, enrollments, lessons, progress)
    const result = await service.curriculum(courseId)
    expect(result).toMatchObject({ total_duration_minutes: 12, total_lessons: 1, modules: [{ title: 'Bases', duration_minutes: 12 }] })
  })

  it('denies module writes to a non-owner teacher', async () => {
    const course = Course.build({ id: randomUUID(), teacherId: randomUUID(), title: 'Cours', description: null, level: 'beginner', category: 'Dev', status: 'published', publishedAt: new Date() })
    const modules = { list: vi.fn(), find: vi.fn(), create: vi.fn(), update: vi.fn(), delete: vi.fn(), reorder: vi.fn() } as unknown as ICourseModuleRepository
    const courses = { findById: vi.fn(async () => course) } as unknown as ICourseRepository
    const enrollments = {} as IEnrollmentRepository
    const lessons = {} as ILessonRepository
    const service = new CourseModuleService(modules, courses, enrollments, lessons, {} as never)
    await expect(service.create(course.id, { title: 'Module', is_published: false }, { userId: randomUUID(), role: 'teacher' })).rejects.toMatchObject({ status: 403 })
  })
})
