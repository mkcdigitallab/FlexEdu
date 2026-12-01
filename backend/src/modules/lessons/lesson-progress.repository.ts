import { sequelize } from '../../database/sequelize.js'
import { Enrollment } from '../enrollments/enrollment.model.js'
import { Lesson } from './lesson.model.js'
import { LessonProgress } from './lesson-progress.model.js'

export interface ILessonProgressRepository {
  listCompletedLessonIds(enrollmentId: string): Promise<string[]>
  markCompleted(enrollmentId: string, lessonId: string): Promise<void>
  savePosition?(enrollmentId: string, lessonId: string, seconds: number): Promise<void>
  getPositions?(enrollmentId: string): Promise<Map<string, number>>
  completeLessonAndUpdateEnrollment?(enrollmentId: string, courseId: string, lessonId: string): Promise<boolean>
}

export class LessonProgressRepository implements ILessonProgressRepository {
  async listCompletedLessonIds(enrollmentId: string): Promise<string[]> {
    const rows = await LessonProgress.findAll({
      where: { enrollmentId, completed: true },
      attributes: ['lessonId'],
    })
    return rows.map(({ lessonId }) => lessonId)
  }

  async savePosition(enrollmentId: string, lessonId: string, seconds: number): Promise<void> {
    await sequelize.transaction(async (transaction) => {
      const [progress] = await LessonProgress.findOrCreate({ where: { enrollmentId, lessonId }, defaults: { enrollmentId, lessonId }, transaction })
      await progress.update({ lastPositionSeconds: seconds }, { transaction })
    })
  }

  async getPositions(enrollmentId: string): Promise<Map<string, number>> {
    const rows = await LessonProgress.findAll({ where: { enrollmentId }, attributes: ['lessonId', 'lastPositionSeconds'] })
    return new Map(rows.map((row) => [row.lessonId, row.lastPositionSeconds]))
  }

  async completeLessonAndUpdateEnrollment(
    enrollmentId: string,
    courseId: string,
    lessonId: string,
  ): Promise<boolean> {
    return sequelize.transaction(async (transaction) => {
      const enrollment = await Enrollment.findByPk(enrollmentId, {
        transaction,
        lock: transaction.LOCK.UPDATE,
      })
      if (!enrollment || enrollment.courseId !== courseId || enrollment.status !== 'active') {
        return false
      }

      const [progress] = await LessonProgress.findOrCreate({
        where: { enrollmentId, lessonId },
        defaults: { enrollmentId, lessonId },
        transaction,
      })
      if (!progress.completed) {
        await progress.update({ completed: true, completedAt: new Date() }, { transaction })
      }

      const totalLessons = await Lesson.count({
        where: { courseId, isPublished: true },
        transaction,
      })
      const completedLessons = await LessonProgress.count({
        where: { enrollmentId, completed: true },
        include: [{ model: Lesson, as: 'lesson', required: true, where: { courseId, isPublished: true } }],
        transaction,
      })

      if (totalLessons > 0 && completedLessons >= totalLessons) {
        await enrollment.update({ status: 'completed', completedAt: new Date() }, { transaction })
        return true
      }
      return false
    })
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
