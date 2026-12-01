import { sequelize } from '../../database/sequelize.js'
import { Course } from '../courses/course.model.js'
import { CourseModule } from '../course-modules/course-module.model.js'
import { Lesson } from './lesson.model.js'

export interface CreateLessonRecord {
  courseId: string
  moduleId?: string
  title: string
  slug?: string
  lessonType?: 'video' | 'text' | 'document' | 'quiz' | 'external_link'
  contentFormat?: 'markdown'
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
  moduleId?: string
  title?: string
  slug?: string
  lessonType?: 'video' | 'text' | 'document' | 'quiz' | 'external_link'
  contentFormat?: 'markdown'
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
  reorder?(courseId: string, lessonIds: string[]): Promise<Lesson[]>
  duplicate?(lesson: Lesson): Promise<Lesson>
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

      let moduleId = data.moduleId
      if (!moduleId) {
        let module = await CourseModule.findOne({ where: { courseId: data.courseId, title: data.moduleTitle ?? 'Module 1' }, transaction, lock: transaction.LOCK.UPDATE })
        if (!module) {
          const moduleMaximum = await CourseModule.max('position', { where: { courseId: data.courseId }, transaction }) as number | null
          module = await CourseModule.create({ courseId: data.courseId, title: data.moduleTitle ?? 'Module 1', position: (moduleMaximum ?? 0) + 1, isPublished: data.isPublished }, { transaction })
        }
        moduleId = module.id
      }
      const baseSlug = (data.slug ?? data.title.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 150)) || 'lecon'
      let slug = baseSlug
      let suffix = 2
      while (await Lesson.findOne({ where: { courseId: data.courseId, slug }, transaction })) { slug = baseSlug + '-' + suffix++; }
      const maximum = await Lesson.max('position', {
        where: { courseId: data.courseId },
        transaction,
      }) as number | null
      const position = data.position ?? (maximum ?? 0) + 1

      return Lesson.create({ ...data, moduleId, slug, position }, { transaction })
    })
  }

  async update(lesson: Lesson, data: UpdateLessonRecord): Promise<Lesson> {
    return sequelize.transaction(async (transaction) => {
      const updates = { ...data }
      if (data.moduleId) {
        const module = await CourseModule.findOne({ where: { id: data.moduleId, courseId: lesson.courseId }, transaction })
        if (!module) throw new Error('MODULE_NOT_IN_COURSE')
      } else if (data.moduleTitle) {
        let module = await CourseModule.findOne({ where: { courseId: lesson.courseId, title: data.moduleTitle }, transaction })
        if (!module) {
          const maximum = await CourseModule.max('position', { where: { courseId: lesson.courseId }, transaction }) as number | null
          module = await CourseModule.create({ courseId: lesson.courseId, title: data.moduleTitle, position: (maximum ?? 0) + 1, isPublished: data.isPublished ?? lesson.isPublished }, { transaction })
        }
        updates.moduleId = module.id
      }
      return lesson.update(updates, { transaction })
    })
  }

  async reorder(courseId: string, lessonIds: string[]): Promise<Lesson[]> {
    return sequelize.transaction(async (transaction) => {
      await Course.findByPk(courseId, { transaction, lock: transaction.LOCK.UPDATE })
      const lessons = await Lesson.findAll({ where: { courseId }, order: [['position', 'ASC']], transaction, lock: transaction.LOCK.UPDATE })
      if (lessons.length !== lessonIds.length || new Set(lessonIds).size !== lessonIds.length || lessonIds.some((id) => !lessons.some((lesson) => lesson.id === id))) throw new Error('INVALID_LESSON_ORDER')
      for (let index = 0; index < lessonIds.length; index++) await Lesson.update({ position: lessonIds.length + index + 1000 }, { where: { id: lessonIds[index], courseId }, transaction })
      for (let index = 0; index < lessonIds.length; index++) await Lesson.update({ position: index + 1 }, { where: { id: lessonIds[index], courseId }, transaction })
      return Lesson.findAll({ where: { courseId }, order: [['position', 'ASC']], transaction })
    })
  }

  async duplicate(lesson: Lesson): Promise<Lesson> {
    return sequelize.transaction(async (transaction) => {
      await Course.findByPk(lesson.courseId, { transaction, lock: transaction.LOCK.UPDATE })
      const maximum = await Lesson.max('position', { where: { courseId: lesson.courseId }, transaction }) as number | null
      const baseSlug = lesson.slug + '-copie'
      let slug = baseSlug
      let suffix = 2
      while (await Lesson.findOne({ where: { courseId: lesson.courseId, slug }, transaction })) slug = baseSlug + '-' + suffix++
      return Lesson.create({
        courseId: lesson.courseId, moduleId: lesson.moduleId, title: lesson.title + ' (copie)', slug,
        lessonType: lesson.lessonType, contentFormat: lesson.contentFormat, moduleTitle: lesson.moduleTitle,
        description: lesson.description, content: lesson.content, videoUrl: lesson.videoUrl,
        durationMinutes: lesson.durationMinutes, position: (maximum ?? 0) + 1,
        isPublished: false, isPreview: false,
      }, { transaction })
    })
  }

  async delete(lesson: Lesson): Promise<void> {
    await lesson.destroy()
  }
}
