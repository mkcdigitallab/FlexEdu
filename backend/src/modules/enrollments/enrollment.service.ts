import { logger } from '../../config/logger.js'
import { UniqueConstraintError } from 'sequelize'
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '../../shared/errors.js'
import type { RequesterContext } from '../courses/course.service.js'
import { ICourseRepository } from '../courses/course.repository.js'
import { PaginationMeta } from '../courses/course.service.js'
import { SafeEnrollmentJSON } from './enrollment.model.js'
import { IEnrollmentRepository } from './enrollment.repository.js'
import { BulkEnrollStudentsInput, ListCourseStudentsQuery, ListMyEnrollmentsQuery } from './enrollment.schema.js'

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
    if (course.priceCents > 0) {
      throw new ConflictError('Ce cours est payant. L’inscription en ligne sera disponible après l’intégration d’un fournisseur de paiement réel.')
    }

    const existingEnrollment =
      await this.enrollmentRepository.findByUserAndCourse(userId, courseId)

    if (existingEnrollment) {
      if (existingEnrollment.status === 'cancelled') {
        const reactivated = await this.enrollmentRepository.reactivate?.(existingEnrollment)
        if (!reactivated) throw new ConflictError('La réactivation de cette inscription est indisponible.')
        return reactivated.toSafeJSON()
      }
      throw new ConflictError('Vous êtes déjà inscrit à ce cours.')
    }

    let enrollment: Awaited<ReturnType<IEnrollmentRepository['create']>>
    try {
      enrollment = await this.enrollmentRepository.create({
        userId,
        courseId,
        status: 'active',
      })
    } catch (error) {
      if (error instanceof UniqueConstraintError) {
        throw new ConflictError('Une inscription à ce cours existe déjà.')
      }
      throw error
    }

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
    if (!enrollment || enrollment.status === 'cancelled') {
      throw new NotFoundError('Inscription introuvable.')
    }
    if (enrollment.status === 'completed') {
      throw new ConflictError('Une formation terminée ne peut pas être annulée.')
    }
    const cancelled = await this.enrollmentRepository.cancel?.(enrollment)
    if (!cancelled) throw new ConflictError('L’annulation de cette inscription est indisponible.')
    logger.info({ enrollmentId: cancelled.id, userId, courseId }, 'Inscription annulée')
    return cancelled.toSafeJSON()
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
    if (course.priceCents > 0) throw new ConflictError('Les inscriptions groupées sont désactivées pour les cours payants tant qu’un fournisseur de paiement réel n’est pas connecté.')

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

  async listStudents(courseId: string, requester: RequesterContext, query: ListCourseStudentsQuery): Promise<ListEnrollmentsResponse> {
    const course = await this.courseRepository.findById(courseId)
    if (!course) throw new NotFoundError('Cours introuvable.')
    if (requester.role !== 'admin' && !(requester.role === 'teacher' && requester.userId === course.teacherId)) throw new ForbiddenError('Seul le formateur propriétaire ou un administrateur peut consulter les étudiants.')
    if (!this.enrollmentRepository.listStudents) throw new ConflictError('La liste des étudiants n’est pas disponible.')
    const { page, per_page: perPage, status, search } = query
    const { rows, count } = await this.enrollmentRepository.listStudents({ courseId, page, perPage, status, search })
    const progressByEnrollment = await this.enrollmentRepository.getProgressForEnrollments?.(rows)
    const items = rows.map((enrollment) => {
      const progress = progressByEnrollment?.get(enrollment.id)
      return { ...enrollment.toSafeJSON(), progress_percent: progress?.progressPercent ?? 0, completed_lessons: progress?.completedLessons ?? 0, total_lessons: progress?.totalLessons ?? 0, last_lesson_id: progress?.lastLessonId ?? null }
    })
    return { items, pagination: { page, per_page: perPage, total: count, total_pages: Math.ceil(count / perPage) } }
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
    const progressByEnrollment = await this.enrollmentRepository.getProgressForEnrollments?.(rows)
    const items = rows.map((enrollment) => {
      const progress = progressByEnrollment?.get(enrollment.id)
      return {
        ...enrollment.toSafeJSON(),
        progress_percent: progress?.progressPercent ?? 0,
        completed_lessons: progress?.completedLessons ?? 0,
        total_lessons: progress?.totalLessons ?? 0,
        last_lesson_id: progress?.lastLessonId ?? null,
      }
    })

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
