import { randomUUID } from 'node:crypto'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { initializeModels } from '../../database/models.js'
import { Course } from '../courses/course.model.js'
import type { ICourseRepository } from '../courses/course.repository.js'
import type { IEnrollmentRepository } from './enrollment.repository.js'
import { Enrollment } from './enrollment.model.js'
import { EnrollmentService } from './enrollment.service.js'

initializeModels()

describe('EnrollmentService.enrollMany', () => {
  const teacherId = randomUUID()
  const courseId = randomUUID()
  const studentIds = [randomUUID(), randomUUID()]
  const course = Course.build({
    id: courseId,
    teacherId,
    title: 'Cours de test',
    description: null,
    level: 'beginner',
    category: 'Dev',
    status: 'published',
  })

  let enrollmentRepository: IEnrollmentRepository
  let courseRepository: ICourseRepository
  let service: EnrollmentService

  beforeEach(() => {
    enrollmentRepository = {
      findByUserAndCourse: async () => null,
      create: async () => {
        throw new Error('create ne doit pas être appelé dans ces tests')
      },
      createManyForCourse: vi.fn(async () => ({
        status: 'created' as const,
        count: studentIds.length,
      })),
      listByUser: async () => ({ rows: [], count: 0 }),
      listStudents: vi.fn(async () => ({ rows: [], count: 0 })),
    }
    courseRepository = {
      list: async () => ({ rows: [], count: 0 }),
      listByTeacher: async () => ({ rows: [], count: 0 }),
      create: async () => course,
      findById: async () => course,
      update: async () => course,
    }
    service = new EnrollmentService(enrollmentRepository, courseRepository)
  })

  it('retourne la progression agrégée de chaque inscription sans requête par ligne', async () => {
    const userId = randomUUID()
    const enrollment = Enrollment.build({
      id: randomUUID(), userId, courseId, status: 'active', completedAt: null,
    })
    const lessonId = randomUUID()
    enrollmentRepository.listByUser = vi.fn(async () => ({ rows: [enrollment], count: 1 }))
    enrollmentRepository.getProgressForEnrollments = vi.fn(async () => new Map([[enrollment.id, {
      progressPercent: 40, completedLessons: 2, totalLessons: 5, lastLessonId: lessonId,
    }]]))

    const result = await service.listMine(userId, { page: 1, per_page: 20 })
    expect(result.items[0]).toMatchObject({
      progress_percent: 40,
      completed_lessons: 2,
      total_lessons: 5,
      last_lesson_id: lessonId,
    })
    expect(enrollmentRepository.getProgressForEnrollments).toHaveBeenCalledWith([enrollment])
  })

  it('liste les étudiants du cours avec progression et pagination', async () => {
    const enrollment = Enrollment.build({ id: randomUUID(), userId: studentIds[0]!, courseId, status: 'active', completedAt: null })
    enrollmentRepository.listStudents = vi.fn(async () => ({ rows: [enrollment], count: 1 }))
    enrollmentRepository.getProgressForEnrollments = vi.fn(async () => new Map([[enrollment.id, { progressPercent: 60, completedLessons: 3, totalLessons: 5, lastLessonId: randomUUID() }]]))
    const result = await service.listStudents(courseId, { userId: teacherId, role: 'teacher' }, { page: 1, per_page: 20 })
    expect(result.items[0]).toMatchObject({ progress_percent: 60, completed_lessons: 3, total_lessons: 5 })
    expect(enrollmentRepository.listStudents).toHaveBeenCalledWith({ courseId, page: 1, perPage: 20, status: undefined, search: undefined })
  })

  it('refuse à un formateur non propriétaire de consulter les étudiants', async () => {
    await expect(service.listStudents(courseId, { userId: randomUUID(), role: 'teacher' }, { page: 1, per_page: 20 })).rejects.toMatchObject({ status: 403 })
    expect(enrollmentRepository.listStudents).not.toHaveBeenCalled()
  })

  it('inscrit un apprenant à un cours publié', async () => {
    const userId = randomUUID()
    enrollmentRepository.findByUserAndCourse = vi.fn(async () => null)
    enrollmentRepository.create = vi.fn(async () =>
      Enrollment.build({
        id: randomUUID(),
        userId,
        courseId,
        status: 'active',
        completedAt: null,
      }),
    )

    await expect(service.enroll(userId, courseId)).resolves.toMatchObject({
      user_id: userId,
      course_id: courseId,
      status: 'active',
    })
    expect(enrollmentRepository.create).toHaveBeenCalledWith({
      userId,
      courseId,
      status: 'active',
    })
  })

  it('refuse une seconde inscription au même cours', async () => {
    const userId = randomUUID()
    enrollmentRepository.create = vi.fn(async () =>
      Enrollment.build({
        id: randomUUID(),
        userId,
        courseId,
        status: 'active',
        completedAt: null,
      }),
    )
    enrollmentRepository.findByUserAndCourse = vi.fn(async () =>
      Enrollment.build({
        id: randomUUID(),
        userId,
        courseId,
        status: 'active',
        completedAt: null,
      }),
    )

    await expect(service.enroll(userId, courseId)).rejects.toMatchObject({
      status: 409,
    })
    expect(enrollmentRepository.create).not.toHaveBeenCalled()
  })

  it('autorise le professeur propriétaire et ajoute la liste dans le dépôt', async () => {
    await expect(
      service.enrollMany(courseId, studentIds, { userId: teacherId, role: 'teacher' }),
    ).resolves.toEqual({ enrolledCount: 2 })
    expect(enrollmentRepository.createManyForCourse).toHaveBeenCalledWith(
      courseId,
      studentIds,
    )
  })

  it('autorise un administrateur pour le cours', async () => {
    await expect(
      service.enrollMany(courseId, studentIds, {
        userId: randomUUID(),
        role: 'admin',
      }),
    ).resolves.toEqual({ enrolledCount: 2 })
  })

  it('refuse un professeur qui ne possède pas le cours', async () => {
    await expect(
      service.enrollMany(courseId, studentIds, {
        userId: randomUUID(),
        role: 'teacher',
      }),
    ).rejects.toMatchObject({ status: 403 })
    expect(enrollmentRepository.createManyForCourse).not.toHaveBeenCalled()
  })
})
