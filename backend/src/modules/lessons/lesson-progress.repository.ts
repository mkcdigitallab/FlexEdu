import { LessonProgress } from './lesson-progress.model.js'

export interface ILessonProgressRepository {
  listCompletedLessonIds(enrollmentId: string): Promise<string[]>
  markCompleted(enrollmentId: string, lessonId: string): Promise<void>
}

export class LessonProgressRepository implements ILessonProgressRepository {
  async listCompletedLessonIds(enrollmentId: string): Promise<string[]> {
    const rows = await LessonProgress.findAll({
      where: { enrollmentId, completed: true },
      attributes: ['lessonId'],
    })
    return rows.map(({ lessonId }) => lessonId)
  }

  async markCompleted(enrollmentId: string, lessonId: string): Promise<void> {
    const [progress] = await LessonProgress.findOrCreate({
      where: { enrollmentId, lessonId },
      defaults: { enrollmentId, lessonId },
    })
    if (!progress.completed) {
      await progress.update({ completed: true, completedAt: new Date() })
    }
  }
}
