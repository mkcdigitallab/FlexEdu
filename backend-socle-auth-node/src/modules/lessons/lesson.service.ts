import { ForbiddenError, NotFoundError } from '../../shared/errors.js'
import type { RequesterContext } from '../courses/course.service.js'
import type { ICourseRepository } from '../courses/course.repository.js'
import type { IEnrollmentRepository } from '../enrollments/enrollment.repository.js'
import type { SafeLessonJSON } from './lesson.model.js'
import type {
  CreateLessonBody,
  UpdateLessonBody,
} from './lesson.schema.js'
import type {
  ILessonRepository,
  UpdateLessonRecord,
} from './lesson.repository.js'

export class LessonService {
  constructor(
    private readonly lessons: ILessonRepository,
    private readonly courses: ICourseRepository,
    private readonly enrollments: IEnrollmentRepository,
  ) {}

  private async getCourseAccess(courseId: string, requester: RequesterContext) {
    const course = await this.courses.findById(courseId)
    if (!course) throw new NotFoundError('Cours introuvable.')

    const isAdmin = requester.role === 'admin'
    const isOwner = requester.role === 'teacher' && course.teacherId === requester.userId

    if (isAdmin || isOwner) return { course, canManage: true }

    if (requester.role !== 'learner' || course.status !== 'published') {
      throw new NotFoundError('Cours introuvable.')
    }

    const enrollment = await this.enrollments.findByUserAndCourse(
      requester.userId,
      courseId,
    )
    if (!enrollment || enrollment.status !== 'active') {
      throw new ForbiddenError('Vous devez être inscrit à ce cours pour consulter ses leçons.')
    }

    return { course, canManage: false }
  }

  async list(courseId: string, requester: RequesterContext): Promise<SafeLessonJSON[]> {
    const { canManage } = await this.getCourseAccess(courseId, requester)
    const lessons = await this.lessons.listByCourse(courseId, !canManage)
    return lessons.map((lesson) => lesson.toSafeJSON())
  }

  async get(
    courseId: string,
    lessonId: string,
    requester: RequesterContext,
  ): Promise<SafeLessonJSON> {
    const { canManage } = await this.getCourseAccess(courseId, requester)
    const lesson = await this.lessons.findById(courseId, lessonId)

    if (!lesson || (!canManage && !lesson.isPublished)) {
      throw new NotFoundError('Leçon introuvable.')
    }

    return lesson.toSafeJSON()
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
      description: input.description ?? null,
      content: input.content,
      videoUrl: input.video_url ?? null,
      durationMinutes: input.duration_minutes ?? null,
      position: input.position,
      isPublished: input.is_published,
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
    if (input.description !== undefined) updates.description = input.description
    if (input.content !== undefined) updates.content = input.content
    if (input.video_url !== undefined) updates.videoUrl = input.video_url
    if (input.duration_minutes !== undefined) updates.durationMinutes = input.duration_minutes
    if (input.position !== undefined) updates.position = input.position
    if (input.is_published !== undefined) updates.isPublished = input.is_published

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
