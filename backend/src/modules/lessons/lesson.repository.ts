import { sequelize } from '../../database/sequelize.js'
import { Course } from '../courses/course.model.js'
import { Lesson } from './lesson.model.js'

export interface CreateLessonRecord {
  courseId: string
  title: string
  moduleTitle?: string
  description?: string | null
  content: string
  videoUrl?: string | null
  durationMinutes?: number | null
  position?: number
  isPublished: boolean
  isPreview?: boolean
}

export interface UpdateLessonRecord {
  title?: string
  moduleTitle?: string
  description?: string | null
  content?: string
  videoUrl?: string | null
  durationMinutes?: number | null
  position?: number
  isPublished?: boolean
  isPreview?: boolean
}

export interface ILessonRepository {
  listByCourse(courseId: string, publishedOnly: boolean): Promise<Lesson[]>
  findById(courseId: string, lessonId: string): Promise<Lesson | null>
  create(data: CreateLessonRecord): Promise<Lesson>
  update(lesson: Lesson, data: UpdateLessonRecord): Promise<Lesson>
  delete(lesson: Lesson): Promise<void>
}

export class LessonRepository implements ILessonRepository {
  listByCourse(courseId: string, publishedOnly: boolean): Promise<Lesson[]> {
    return Lesson.findAll({
      where: {
        courseId,
        ...(publishedOnly ? { isPublished: true } : {}),
      },
      order: [['position', 'ASC'], ['createdAt', 'ASC']],
    })
  }

  findById(courseId: string, lessonId: string): Promise<Lesson | null> {
    return Lesson.findOne({ where: { id: lessonId, courseId } })
  }

  async create(data: CreateLessonRecord): Promise<Lesson> {
    return sequelize.transaction(async (transaction) => {
      const course = await Course.findByPk(data.courseId, {
        transaction,
        lock: transaction.LOCK.UPDATE,
      })
      if (!course) throw new Error('Le cours n’existe plus.')

      const maximum = await Lesson.max('position', {
        where: { courseId: data.courseId },
        transaction,
      }) as number | null
      const position = data.position ?? (maximum ?? 0) + 1

      return Lesson.create({ ...data, position }, { transaction })
    })
  }

  update(lesson: Lesson, data: UpdateLessonRecord): Promise<Lesson> {
    return lesson.update(data)
  }

  async delete(lesson: Lesson): Promise<void> {
    await lesson.destroy()
  }
}
