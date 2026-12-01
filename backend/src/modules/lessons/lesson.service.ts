import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '../../shared/errors.js'
import type { RequesterContext } from '../courses/course.service.js'
import type { ICourseRepository } from '../courses/course.repository.js'
import type { IEnrollmentRepository } from '../enrollments/enrollment.repository.js'
import type { SafeLessonJSON } from './lesson.model.js'
import type { ILessonProgressRepository } from './lesson-progress.repository.js'
import type { ICertificateIssuer } from '../certificates/certificate.service.js'
import type { IQuizGate } from '../quizzes/quiz.repository.js'
import type {
  CreateLessonBody,
  UpdateLessonBody,
} from './lesson.schema.js'
import type {
  ILessonRepository,
  UpdateLessonRecord,
} from './lesson.repository.js'

function sanitizeLessonMarkdown(value: string): string {
  return value
    .replace(/<\s*(script|iframe|object|embed|style)\b[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, '')
    .replace(/\s+on[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/(href|src)\s*=\s*(["'])\s*javascript:[\s\S]*?\2/gi, '$1="#"')
    .replace(/javascript\s*:/gi, '')
}

export interface IQuizCompletionChecker { hasPassedRequiredQuiz(enrollmentId: string, courseId: string, lessonId: string, moduleId: string): Promise<boolean> }

export class LessonService {
  constructor(
    private readonly lessons: ILessonRepository,
    private readonly courses: ICourseRepository,
    private readonly enrollments: IEnrollmentRepository,
    private readonly progress: ILessonProgressRepository,
    private readonly certificates?: ICertificateIssuer,
    private readonly quizCompletion?: IQuizCompletionChecker,
  ) {}

  private async getCourseAccess(courseId: string, requester?: RequesterContext) {
    const course = await this.courses.findById(courseId)
    if (!course) throw new NotFoundError('Cours introuvable.')

    if (!requester) {
      if (course.status !== 'published') throw new NotFoundError('Cours introuvable.')
      return { course, canManage: false, enrollment: null }
    }

    const isAdmin = requester.role === 'admin'
    const isOwner = requester.role === 'teacher' && course.teacherId === requester.userId

    if (isAdmin || isOwner) return { course, canManage: true, enrollment: null }

    if (requester.role !== 'learner' || course.status !== 'published') {
      throw new NotFoundError('Cours introuvable.')
    }

    const enrollment = await this.enrollments.findByUserAndCourse(
      requester.userId,
      courseId,
    )
    if (!enrollment || !['active', 'completed'].includes(enrollment.status)) {
      return { course, canManage: false, enrollment: null }
    }

    return { course, canManage: false, enrollment }
  }

  async list(
    courseId: string,
    requester?: RequesterContext,
  ): Promise<Array<SafeLessonJSON & { is_completed: boolean; is_locked: boolean }>> {
    const { canManage, enrollment } = await this.getCourseAccess(courseId, requester)
    const lessons = await this.lessons.listByCourse(courseId, !canManage)
    if (canManage) {
      return lessons.map((lesson) => ({
        ...lesson.toSafeJSON(),
        is_completed: false,
        is_locked: false,
      }))
    }
    if (!enrollment) {
      return lessons.map((lesson) => ({
        ...lesson.toSafeJSON(),
        ...(!lesson.isPreview ? { content: '', video_url: null } : {}),
        is_completed: false,
        is_locked: !lesson.isPreview,
      }))
    }

    const completedIds = new Set(
      await this.progress.listCompletedLessonIds(enrollment.id),
    )
    const nextLessonIndex = lessons.findIndex((lesson) => !completedIds.has(lesson.id))

    return lessons.map((lesson, index) => {
      const isCompleted = completedIds.has(lesson.id)
      const isLocked = nextLessonIndex !== -1 && index > nextLessonIndex
      return {
        ...lesson.toSafeJSON(),
        ...(isLocked ? { content: '', video_url: null } : {}),
        is_completed: isCompleted,
        is_locked: isLocked,
      }
    })
  }

  async get(
    courseId: string,
    lessonId: string,
    requester?: RequesterContext,
  ): Promise<SafeLessonJSON> {
    const { canManage, enrollment } = await this.getCourseAccess(courseId, requester)
    const lesson = await this.lessons.findById(courseId, lessonId)

    if (!lesson || (!canManage && !lesson.isPublished)) {
      throw new NotFoundError('Leçon introuvable.')
    }
    if (!canManage && lesson.isPreview) return lesson.toSafeJSON()
    if (!canManage && !enrollment) {
      throw new ForbiddenError('Inscrivez-vous au cours pour consulter cette leçon.')
    }

    if (!canManage && enrollment) {
      const orderedLessons = await this.lessons.listByCourse(courseId, true)
      const lessonIndex = orderedLessons.findIndex(({ id }) => id === lessonId)
      const completedIds = new Set(
        await this.progress.listCompletedLessonIds(enrollment.id),
      )
      const nextLessonIndex = orderedLessons.findIndex(
        ({ id }) => !completedIds.has(id),
      )
      if (lessonIndex === -1 || (nextLessonIndex !== -1 && lessonIndex > nextLessonIndex)) {
        throw new ForbiddenError('Terminez les leçons précédentes pour continuer.')
      }
    }

    return lesson.toSafeJSON()
  }

  async complete(
    courseId: string,
    lessonId: string,
    requester: RequesterContext,
  ): Promise<{ lesson_id: string; completed: true }> {
    const { canManage, enrollment } = await this.getCourseAccess(courseId, requester)
    if (canManage || !enrollment) {
      throw new ForbiddenError('Seuls les apprenants inscrits peuvent valider une leçon.')
    }

    const orderedLessons = await this.lessons.listByCourse(courseId, true)
    const lessonIndex = orderedLessons.findIndex(({ id }) => id === lessonId)
    if (lessonIndex === -1) throw new NotFoundError('Leçon introuvable.')

    const completedIds = new Set(
      await this.progress.listCompletedLessonIds(enrollment.id),
    )
    if (completedIds.has(lessonId)) {
      if (enrollment.status === 'completed') await this.certificates?.ensureIssued(enrollment.id, requester.userId, courseId)
      return { lesson_id: lessonId, completed: true }
    }

    const lessonToComplete = orderedLessons[lessonIndex]
    if (!lessonToComplete) throw new NotFoundError('Leçon introuvable.')
    if (this.quizCompletion && !(await this.quizCompletion.hasPassedRequiredQuiz(enrollment.id, courseId, lessonId, lessonToComplete.moduleId))) {
      throw new ForbiddenError('Vous devez réussir les quiz associés à cette leçon ou à son module avant de la valider.')
    }

    const nextLesson = orderedLessons.find(({ id }) => !completedIds.has(id))
    if (!nextLesson || nextLesson.id !== lessonId) {
      throw new ForbiddenError('Terminez les leçons précédentes pour continuer.')
    }
    if (this.quizGate && !(await this.quizGate.hasPassedQuizForLesson(lessonId, enrollment.id))) {
      throw new ConflictError('Réussissez le quiz associé à cette leçon avant de la valider.')
    }

    let courseCompleted = false
    if (this.progress.completeLessonAndUpdateEnrollment) {
      courseCompleted = await this.progress.completeLessonAndUpdateEnrollment(enrollment.id, courseId, lessonId)
    } else {
      await this.progress.markCompleted(enrollment.id, lessonId)
    }
    if (courseCompleted) await this.certificates?.ensureIssued(enrollment.id, requester.userId, courseId)
    return { lesson_id: lessonId, completed: true }
  }

  async create(
    courseId: string,
    input: CreateLessonBody,
    requester: RequesterContext,
  ): Promise<SafeLessonJSON> {
    await this.assertCanManage(courseId, requester)
    const lesson = await this.lessons.create({
      courseId,
      title: input.title,
      slug: input.slug,
      lessonType: input.lesson_type,
      contentFormat: input.content_format,
      moduleTitle: input.module_title,
      moduleId: input.module_id,
      description: input.description ?? null,
      content: sanitizeLessonMarkdown(input.content),
      videoUrl: input.video_url ?? null,
      durationMinutes: input.duration_minutes ?? null,
      position: input.position,
      isPublished: input.is_published,
      isPreview: input.is_preview,
    })
    return lesson.toSafeJSON()
  }

  async update(
    courseId: string,
    lessonId: string,
    input: UpdateLessonBody,
    requester: RequesterContext,
  ): Promise<SafeLessonJSON> {
    await this.assertCanManage(courseId, requester)
    const lesson = await this.lessons.findById(courseId, lessonId)
    if (!lesson) throw new NotFoundError('Leçon introuvable.')

    const updates: UpdateLessonRecord = {}
    if (input.title !== undefined) updates.title = input.title
    if (input.slug !== undefined) updates.slug = input.slug
    if (input.lesson_type !== undefined) updates.lessonType = input.lesson_type
    if (input.content_format !== undefined) updates.contentFormat = input.content_format
    if (input.module_title !== undefined) updates.moduleTitle = input.module_title
    if (input.module_id !== undefined) updates.moduleId = input.module_id
    if (input.description !== undefined) updates.description = input.description
    if (input.content !== undefined) updates.content = sanitizeLessonMarkdown(input.content)
    if (input.video_url !== undefined) updates.videoUrl = input.video_url
    if (input.duration_minutes !== undefined) updates.durationMinutes = input.duration_minutes
    if (input.position !== undefined) updates.position = input.position
    if (input.is_published !== undefined) updates.isPublished = input.is_published
    if (input.is_preview !== undefined) updates.isPreview = input.is_preview

    const updated = await this.lessons.update(lesson, updates)
    return updated.toSafeJSON()
  }

  async delete(
    courseId: string,
    lessonId: string,
    requester: RequesterContext,
  ): Promise<void> {
    await this.assertCanManage(courseId, requester)
    const lesson = await this.lessons.findById(courseId, lessonId)
    if (!lesson) throw new NotFoundError('Leçon introuvable.')
    await this.lessons.delete(lesson)
  }

  async reorder(courseId: string, lessonIds: string[], requester: RequesterContext) {
    await this.assertCanManage(courseId, requester)
    const existing = await this.lessons.listByCourse(courseId, false)
    if (existing.length !== lessonIds.length || new Set(lessonIds).size !== lessonIds.length || lessonIds.some((id) => !existing.some((lesson) => lesson.id === id))) throw new ValidationError('La liste doit contenir exactement toutes les leçons du cours.')
    if (!this.lessons.reorder) throw new ConflictError('Le réordonnancement des leçons n’est pas disponible.')
    return (await this.lessons.reorder(courseId, lessonIds)).map((lesson) => lesson.toSafeJSON())
  }

  async duplicate(courseId: string, lessonId: string, requester: RequesterContext) {
    await this.assertCanManage(courseId, requester)
    const lesson = await this.lessons.findById(courseId, lessonId)
    if (!lesson) throw new NotFoundError('Leçon introuvable.')
    if (!this.lessons.duplicate) throw new ConflictError('La duplication des leçons n’est pas disponible.')
    return (await this.lessons.duplicate(lesson)).toSafeJSON()
  }

  private async assertCanManage(courseId: string, requester: RequesterContext) {
    const course = await this.courses.findById(courseId)
    if (!course) throw new NotFoundError('Cours introuvable.')

    const isAdmin = requester.role === 'admin'
    const isOwner = requester.role === 'teacher' && course.teacherId === requester.userId
    if (!isAdmin && !isOwner) {
      throw new ForbiddenError(
        'Seul le formateur propriétaire ou un administrateur peut gérer les leçons.',
      )
    }
  }
}
