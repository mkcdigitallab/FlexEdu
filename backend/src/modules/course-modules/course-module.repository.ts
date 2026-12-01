import { sequelize } from '../../database/sequelize.js'
import { CourseModule } from './course-module.model.js'
import { Lesson } from '../lessons/lesson.model.js'

export interface CreateCourseModuleRecord { courseId: string; title: string; description?: string | null; position?: number; isPublished: boolean }
export interface UpdateCourseModuleRecord { title?: string; description?: string | null; position?: number; isPublished?: boolean }
export interface ICourseModuleRepository {
  list(courseId: string, publishedOnly: boolean): Promise<CourseModule[]>
  find(courseId: string, moduleId: string): Promise<CourseModule | null>
  create(data: CreateCourseModuleRecord): Promise<CourseModule>
  update(module: CourseModule, data: UpdateCourseModuleRecord): Promise<CourseModule>
  delete(module: CourseModule): Promise<void>
  reorder(courseId: string, moduleIds: string[]): Promise<CourseModule[]>
}
export class CourseModuleRepository implements ICourseModuleRepository {
  list(courseId: string, publishedOnly: boolean): Promise<CourseModule[]> { return CourseModule.findAll({ where: { courseId, ...(publishedOnly ? { isPublished: true } : {}) }, order: [['position', 'ASC'], ['createdAt', 'ASC']] }) }
  find(courseId: string, moduleId: string): Promise<CourseModule | null> { return CourseModule.findOne({ where: { id: moduleId, courseId } }) }
  async create(data: CreateCourseModuleRecord): Promise<CourseModule> {
    return sequelize.transaction(async (transaction) => {
      await CourseModule.findOne({ where: { courseId: data.courseId }, transaction, lock: transaction.LOCK.UPDATE })
      const maximum = await CourseModule.max('position', { where: { courseId: data.courseId }, transaction }) as number | null
      const requestedPosition = data.position
      const created = await CourseModule.create({ ...data, position: (maximum ?? 0) + 1 }, { transaction })
      if (requestedPosition !== undefined && requestedPosition <= (maximum ?? 0) + 1) {
        const modules = await CourseModule.findAll({ where: { courseId: data.courseId }, order: [['position', 'ASC']], transaction, lock: transaction.LOCK.UPDATE })
        const ids = modules.filter((item) => item.id !== created.id).map((item) => item.id)
        ids.splice(Math.max(0, Math.min(requestedPosition - 1, ids.length)), 0, created.id)
        for (let index = 0; index < ids.length; index++) await CourseModule.update({ position: ids.length + index + 1000 }, { where: { id: ids[index], courseId: data.courseId }, transaction })
        for (let index = 0; index < ids.length; index++) await CourseModule.update({ position: index + 1 }, { where: { id: ids[index], courseId: data.courseId }, transaction })
      }
      return CourseModule.findByPk(created.id, { transaction }) as Promise<CourseModule>
    })
  }

  update(module: CourseModule, data: UpdateCourseModuleRecord): Promise<CourseModule> { return module.update(data) }
  async delete(module: CourseModule): Promise<void> {
    const count = await Lesson.count({ where: { moduleId: module.id } })
    if (count > 0) throw new Error('MODULE_NOT_EMPTY')
    await module.destroy()
  }
  async reorder(courseId: string, moduleIds: string[]): Promise<CourseModule[]> {
    return sequelize.transaction(async (transaction) => {
      const modules = await CourseModule.findAll({ where: { courseId }, order: [['position', 'ASC']], transaction, lock: transaction.LOCK.UPDATE })
      if (modules.length !== moduleIds.length || new Set(moduleIds).size !== moduleIds.length || moduleIds.some((id) => !modules.some((module) => module.id === id))) throw new Error('La liste doit contenir exactement tous les modules du cours.')
      // Move to temporary positions first to avoid collisions with the unique course/position index.
      for (let index = 0; index < moduleIds.length; index++) await CourseModule.update({ position: modules.length + index + 1000 }, { where: { id: moduleIds[index], courseId }, transaction })
      for (let index = 0; index < moduleIds.length; index++) await CourseModule.update({ position: index + 1 }, { where: { id: moduleIds[index], courseId }, transaction })
      return CourseModule.findAll({ where: { courseId }, order: [['position', 'ASC']], transaction })
    })
  }
}
