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
      create: vi.fn(async () => {
        throw new Error('create ne doit pas être appelé dans ces tests')
      }),
      updateStatus: async () => null,
      createManyForCourse: vi.fn(async () => ({
        status: 'created' as const,
        count: studentIds.length,
      })),
      listByUser: async () => ({ rows: [], count: 0 }),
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

  it('annule une inscription active sans supprimer son historique', async () => {
    const userId = randomUUID()
    const active = Enrollment.build({ id: randomUUID(), userId, courseId, status: 'active', completedAt: null })
    enrollmentRepository.findByUserAndCourse = vi.fn(async () => active)
    enrollmentRepository.updateStatus = vi.fn(async () => {
      active.status = 'cancelled'
      return active
    })

    await expect(service.cancel(userId, courseId)).resolves.toMatchObject({
      user_id: userId,
      course_id: courseId,
      status: 'cancelled',
    })
    expect(enrollmentRepository.updateStatus).toHaveBeenCalledWith(userId, courseId, 'cancelled')
  })

  it('réactive une inscription précédemment annulée', async () => {
    const userId = randomUUID()
    const cancelled = Enrollment.build({ id: randomUUID(), userId, courseId, status: 'cancelled', completedAt: null })
    enrollmentRepository.findByUserAndCourse = vi.fn(async () => cancelled)
    enrollmentRepository.updateStatus = vi.fn(async () => {
      cancelled.status = 'active'
      return cancelled
    })

    await expect(service.enroll(userId, courseId)).resolves.toMatchObject({ status: 'active' })
    expect(enrollmentRepository.updateStatus).toHaveBeenCalledWith(userId, courseId, 'active')
    expect(enrollmentRepository.create).not.toHaveBeenCalled()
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
