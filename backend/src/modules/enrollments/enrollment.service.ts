import { logger } from '../../config/logger.js'
import { UniqueConstraintError } from 'sequelize'
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '../../shared/errors.js'
import type { RequesterContext } from '../courses/course.service.js'
import { ICourseRepository } from '../courses/course.repository.js'
import { PaginationMeta } from '../courses/course.service.js'
import { SafeEnrollmentJSON } from './enrollment.model.js'
import { IEnrollmentRepository } from './enrollment.repository.js'
import { BulkEnrollStudentsInput, ListMyEnrollmentsQuery } from './enrollment.schema.js'

export interface ListEnrollmentsResponse {
  items: SafeEnrollmentJSON[]
  pagination: PaginationMeta
}

export class EnrollmentService {
  constructor(
    private readonly enrollmentRepository: IEnrollmentRepository,
    private readonly courseRepository: ICourseRepository
  ) {}

  async enroll(userId: string, courseId: string): Promise<SafeEnrollmentJSON> {
    const course = await this.courseRepository.findById(courseId)

    if (!course || course.status !== 'published') {
      throw new NotFoundError('Cours introuvable.')
    }

    const existingEnrollment =
      await this.enrollmentRepository.findByUserAndCourse(userId, courseId)

    if (existingEnrollment && existingEnrollment.status !== 'cancelled') {
      throw new ConflictError('Vous êtes déjà inscrit à ce cours.')
    }

    let enrollment
    try {
      enrollment = existingEnrollment
        ? await this.enrollmentRepository.updateStatus(userId, courseId, 'active')
        : await this.enrollmentRepository.create({ userId, courseId, status: 'active' })
    } catch (error) {
      if (error instanceof UniqueConstraintError) {
        throw new ConflictError('Vous êtes déjà inscrit à ce cours.')
      }
      throw error
    }
    if (!enrollment) throw new NotFoundError('Inscription introuvable.')

    logger.info(
      {
        enrollmentId: enrollment.id,
        userId,
        courseId,
      },
      'Nouvelle inscription au cours'
    )

    return enrollment.toSafeJSON()
  }

  async cancel(userId: string, courseId: string): Promise<SafeEnrollmentJSON> {
    const enrollment = await this.enrollmentRepository.findByUserAndCourse(userId, courseId)
    if (!enrollment || enrollment.status !== 'active') {
      throw new NotFoundError('Aucune inscription active à annuler.')
    }
    const updated = await this.enrollmentRepository.updateStatus(userId, courseId, 'cancelled')
    if (!updated) throw new NotFoundError('Inscription introuvable.')
    return updated.toSafeJSON()
  }

  async enrollMany(
    courseId: string,
    studentIds: BulkEnrollStudentsInput['student_ids'],
    requester: RequesterContext,
  ): Promise<{ enrolledCount: number }> {
    const course = await this.courseRepository.findById(courseId)
    if (!course) {
      throw new NotFoundError('Cours introuvable.')
    }

    const isAdmin = requester.role === 'admin'
    const isCourseTeacher =
      requester.role === 'teacher' && course.teacherId === requester.userId
    if (!isAdmin && !isCourseTeacher) {
      throw new ForbiddenError(
        'Seul le professeur du cours ou un administrateur peut ajouter des étudiants.',
      )
    }

    try {
      const result = await this.enrollmentRepository.createManyForCourse(
        courseId,
        studentIds,
      )

      if (result.status === 'invalid_students') {
        throw new ValidationError({
          student_ids: result.studentIds,
          message: 'Chaque identifiant doit correspondre à un étudiant actif.',
        })
      }
      if (result.status === 'already_enrolled') {
        throw new ConflictError(
          'Certains étudiants sont déjà inscrits. Aucune inscription n’a été ajoutée.',
          { student_ids: result.studentIds },
        )
      }

      logger.info(
        {
          courseId,
          requesterId: requester.userId,
          enrolledCount: result.count,
        },
        'Étudiants ajoutés au cours',
      )

      return { enrolledCount: result.count }
    } catch (error) {
      if (error instanceof UniqueConstraintError) {
        throw new ConflictError(
          'Une inscription a été créée simultanément. Aucune inscription de cette demande n’a été conservée.',
        )
      }
      throw error
    }
  }

  async listMine(
    userId: string,
    query: ListMyEnrollmentsQuery
  ): Promise<ListEnrollmentsResponse> {
    const { page, per_page: perPage, status } = query

    const { rows, count } = await this.enrollmentRepository.listByUser({
      userId,
      page,
      perPage,
      status,
    })

    const totalPages = Math.ceil(count / perPage)
    const items = rows.map((enrollment) => enrollment.toSafeJSON())

    return {
      items,
      pagination: {
        page,
        per_page: perPage,
        total: count,
        total_pages: totalPages,
      },
    }
  }
}
