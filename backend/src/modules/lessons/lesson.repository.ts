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
    const position = data.position ?? (
(await Lesson.max('position', {
  where: { courseId: data.courseId },
}) as number | null) ?? 0    ) + 1

    return Lesson.create({ ...data, position })
  }

  update(lesson: Lesson, data: UpdateLessonRecord): Promise<Lesson> {
    return lesson.update(data)
  }

  async delete(lesson: Lesson): Promise<void> {
    await lesson.destroy()
  }
}
