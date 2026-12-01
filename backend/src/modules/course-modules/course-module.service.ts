import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '../../shared/errors.js'
import type { RequesterContext } from '../courses/course.service.js'
import type { ICourseRepository } from '../courses/course.repository.js'
import type { IEnrollmentRepository } from '../enrollments/enrollment.repository.js'
import type { ILessonRepository } from '../lessons/lesson.repository.js'
import type { ILessonProgressRepository } from '../lessons/lesson-progress.repository.js'
import type { CreateCourseModuleBody, UpdateCourseModuleBody } from './course-module.schema.js'
import type { ICourseModuleRepository } from './course-module.repository.js'

export class CourseModuleService {
  constructor(private readonly modules: ICourseModuleRepository, private readonly courses: ICourseRepository, private readonly enrollments: IEnrollmentRepository, private readonly lessons: ILessonRepository, private readonly progress: ILessonProgressRepository) {}
  private async access(courseId: string, requester?: RequesterContext) {
    const course = await this.courses.findById(courseId)
    if (!course || (course.status !== 'published' && requester?.role !== 'admin' && requester?.userId !== course.teacherId)) throw new NotFoundError('Cours introuvable.')
    const canManage = requester?.role === 'admin' || (requester?.role === 'teacher' && requester.userId === course.teacherId)
    if (!canManage && course.status !== 'published') throw new NotFoundError('Cours introuvable.')
    let enrollment = null
    if (!canManage && requester?.role === 'learner') {
      const found = await this.enrollments.findByUserAndCourse(requester.userId, courseId)
      if (found && ['active', 'completed'].includes(found.status)) enrollment = found
    }
    return { canManage, enrollment }
  }
  async list(courseId: string, requester?: RequesterContext) { const { canManage } = await this.access(courseId, requester); return (await this.modules.list(courseId, !canManage)).map((item) => item.toSafeJSON()) }
  async create(courseId: string, input: CreateCourseModuleBody, requester: RequesterContext) {
    await this.assertManager(courseId, requester)
    const item = await this.modules.create({ courseId, title: input.title, description: input.description ?? null, position: input.position, isPublished: input.is_published })
    return item.toSafeJSON()
  }
  async update(courseId: string, moduleId: string, input: UpdateCourseModuleBody, requester: RequesterContext) {
    await this.assertManager(courseId, requester)
    const item = await this.modules.find(courseId, moduleId)
    if (!item) throw new NotFoundError('Module introuvable.')
    const updated = await this.modules.update(item, { ...(input.title !== undefined ? { title: input.title } : {}), ...(input.description !== undefined ? { description: input.description } : {}), ...(input.is_published !== undefined ? { isPublished: input.is_published } : {}) })
    if (input.position !== undefined && input.position !== item.position) {
      const ordered = await this.modules.list(courseId, false)
      const ids = ordered.filter((module) => module.id !== moduleId).map((module) => module.id)
      ids.splice(Math.max(0, Math.min(input.position - 1, ids.length)), 0, moduleId)
      await this.modules.reorder(courseId, ids)
    }
    return (await this.modules.find(courseId, moduleId) ?? updated).toSafeJSON()
  }
  async delete(courseId: string, moduleId: string, requester: RequesterContext) {
    await this.assertManager(courseId, requester)
    const item = await this.modules.find(courseId, moduleId)
    if (!item) throw new NotFoundError('Module introuvable.')
    const lessons = await this.lessons.listByCourse(courseId, false)
    if (lessons.some((lesson) => lesson.moduleId === moduleId)) throw new ConflictError('Ce module contient encore des leçons. Déplacez-les ou supprimez-les avant de supprimer le module.')
    try { await this.modules.delete(item) } catch (error) {
      if (error instanceof Error && error.message === 'MODULE_NOT_EMPTY') throw new ConflictError('Ce module contient encore des leçons. Déplacez-les ou supprimez-les avant de supprimer le module.')
      throw error
    }
  }
  async reorder(courseId: string, moduleIds: string[], requester: RequesterContext) {
    await this.assertManager(courseId, requester)
    const existing = await this.modules.list(courseId, false)
    if (existing.length !== moduleIds.length || new Set(moduleIds).size !== moduleIds.length || moduleIds.some((id) => !existing.some((item) => item.id === id))) throw new ValidationError('La liste doit contenir exactement tous les modules du cours.')
    return (await this.modules.reorder(courseId, moduleIds)).map((item) => item.toSafeJSON())
  }
  async curriculum(courseId: string, requester?: RequesterContext) {
    const { canManage, enrollment } = await this.access(courseId, requester)
    const modules = await this.modules.list(courseId, !canManage)
    const allLessons = await this.lessons.listByCourse(courseId, !canManage)
    const lessons = allLessons.filter((lesson) => canManage || lesson.isPublished)
    const completedIds = enrollment ? new Set(await this.progress.listCompletedLessonIds(enrollment.id)) : new Set<string>()
    const nextLessonIndex = enrollment ? lessons.findIndex((lesson) => !completedIds.has(lesson.id)) : -1
    const lessonIndexes = new Map(lessons.map((lesson, index) => [lesson.id, index]))
    const items = modules.map((module) => {
      const moduleLessons = lessons.filter((lesson) => lesson.moduleId === module.id)
      const duration = moduleLessons.reduce((sum, lesson) => sum + (lesson.durationMinutes ?? 0), 0)
      return { ...module.toSafeJSON(), duration_minutes: duration, lessons: moduleLessons.map((lesson) => {
        const isCompleted = completedIds.has(lesson.id)
        const index = lessonIndexes.get(lesson.id) ?? -1
        const isLocked = !canManage && (enrollment ? nextLessonIndex !== -1 && index > nextLessonIndex : !lesson.isPreview)
        return { ...lesson.toSafeJSON(), ...(!canManage && isLocked ? { content: '', video_url: null } : {}), is_completed: isCompleted, is_locked: isLocked }
      }) }
    })
    return { modules: items, total_duration_minutes: items.reduce((sum, item) => sum + item.duration_minutes, 0), total_lessons: items.reduce((sum, item) => sum + item.lessons.length, 0) }
  }
  private async assertManager(courseId: string, requester: RequesterContext) {
    const course = await this.courses.findById(courseId)
    if (!course) throw new NotFoundError('Cours introuvable.')
    if (requester.role !== 'admin' && !(requester.role === 'teacher' && requester.userId === course.teacherId)) throw new ForbiddenError('Seul le formateur propriétaire ou un administrateur peut gérer les modules.')
  }
}
