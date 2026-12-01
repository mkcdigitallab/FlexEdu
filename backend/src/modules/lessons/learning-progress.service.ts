import { ForbiddenError, NotFoundError } from '../../shared/errors.js'
import type { ICourseRepository } from '../courses/course.repository.js'
import type { IEnrollmentRepository } from '../enrollments/enrollment.repository.js'
import type { ILessonRepository } from './lesson.repository.js'
import type { ILessonProgressRepository } from './lesson-progress.repository.js'

export interface IQuizProgressReader { listResults(enrollmentId: string, courseId: string): Promise<Array<{ quiz_id: string; quiz_title: string; lesson_id: string | null; module_id: string | null; score: number | null; passed: boolean | null; submitted_at: Date | null }>> }

export class LearningProgressService {
  constructor(private readonly courses: ICourseRepository, private readonly enrollments: IEnrollmentRepository, private readonly lessons: ILessonRepository, private readonly progress: ILessonProgressRepository, private readonly quizResults?: IQuizProgressReader) {}

  private async getEnrollment(userId: string, courseId: string) {
    const course = await this.courses.findById(courseId)
    if (!course || course.status !== 'published') throw new NotFoundError('Cours introuvable.')
    const enrollment = await this.enrollments.findByUserAndCourse(userId, courseId)
    if (!enrollment || !['active', 'completed'].includes(enrollment.status)) throw new ForbiddenError('Une inscription active est nécessaire pour consulter votre progression.')
    return enrollment
  }

  async getCourseProgress(userId: string, courseId: string) {
    const enrollment = await this.getEnrollment(userId, courseId)
    const lessons = await this.lessons.listByCourse(courseId, true)
    const completedIds = new Set(await this.progress.listCompletedLessonIds(enrollment.id))
    const positions = await this.progress.getPositions?.(enrollment.id) ?? new Map<string, number>()
    const completedLessons = lessons.filter((lesson) => completedIds.has(lesson.id)).length
    const totalLessons = lessons.length
    const currentIndex = lessons.findIndex((lesson) => !completedIds.has(lesson.id))
    const currentLesson = currentIndex >= 0 ? lessons[currentIndex] : null
    const nextLesson = currentIndex >= 0 ? lessons[currentIndex + 1] ?? null : null
    const modules = new Map<string, { module_id: string; module_title: string; total_lessons: number; completed_lessons: number; duration_minutes: number }>()
    for (const lesson of lessons) {
      const module = modules.get(lesson.moduleId) ?? { module_id: lesson.moduleId, module_title: lesson.moduleTitle, total_lessons: 0, completed_lessons: 0, duration_minutes: 0 }
      module.total_lessons += 1
      module.duration_minutes += lesson.durationMinutes ?? 0
      if (completedIds.has(lesson.id)) module.completed_lessons += 1
      modules.set(lesson.moduleId, module)
    }
    return {
      course_id: courseId,
      enrollment_id: enrollment.id,
      status: enrollment.status,
      progress_percent: totalLessons ? Math.round((completedLessons / totalLessons) * 100) : 0,
      completed_lessons: completedLessons,
      total_lessons: totalLessons,
      current_lesson_id: currentLesson?.id ?? null,
      next_lesson_id: nextLesson?.id ?? null,
      estimated_remaining_minutes: lessons.filter((lesson) => !completedIds.has(lesson.id)).reduce((sum, lesson) => sum + (lesson.durationMinutes ?? 0), 0),
      modules: [...modules.values()].map((module) => ({ ...module, progress_percent: module.total_lessons ? Math.round((module.completed_lessons / module.total_lessons) * 100) : 0 })),
      lessons: lessons.map((lesson) => ({ lesson_id: lesson.id, module_id: lesson.moduleId, completed: completedIds.has(lesson.id), last_position_seconds: positions.get(lesson.id) ?? 0 })),
      quiz_results: await this.quizResults?.listResults(enrollment.id, courseId) ?? [],
    }
  }

  async savePosition(userId: string, courseId: string, lessonId: string, seconds: number) {
    const enrollment = await this.getEnrollment(userId, courseId)
    const lessons = await this.lessons.listByCourse(courseId, true)
    const lessonIndex = lessons.findIndex((lesson) => lesson.id === lessonId)
    if (lessonIndex < 0) throw new NotFoundError('Leçon introuvable.')
    const completedIds = new Set(await this.progress.listCompletedLessonIds(enrollment.id))
    const nextIndex = lessons.findIndex((lesson) => !completedIds.has(lesson.id))
    if (nextIndex >= 0 && lessonIndex > nextIndex) throw new ForbiddenError('Terminez les leçons précédentes pour enregistrer votre progression.')
    const lesson = lessons[lessonIndex]
    if (!lesson) throw new NotFoundError('Leçon introuvable.')
    if (lesson.durationMinutes && seconds > lesson.durationMinutes * 60 + 30) throw new ForbiddenError('La position dépasse la durée de cette leçon.')
    if (!this.progress.savePosition) throw new ForbiddenError('La sauvegarde de reprise n’est pas disponible.')
    await this.progress.savePosition(enrollment.id, lessonId, seconds)
    return { lesson_id: lessonId, last_position_seconds: seconds, saved: true }
  }
}
