import { LessonResource } from './lesson-resource.model.js'
import { Lesson } from '../lessons/lesson.model.js'
export interface ILessonResourceRepository { create(data: { lessonId: string; title: string; fileKey: string; mimeType: string; sizeBytes: number }): Promise<LessonResource>; list(lessonId: string): Promise<LessonResource[]>; findById(id: string): Promise<LessonResource | null>; findLessonByResourceId(id: string): Promise<Lesson | null>; delete(resource: LessonResource): Promise<void> }
export class LessonResourceRepository implements ILessonResourceRepository {
  create(data: { lessonId: string; title: string; fileKey: string; mimeType: string; sizeBytes: number }) { return LessonResource.create(data) }
  list(lessonId: string) { return LessonResource.findAll({ where: { lessonId }, order: [['createdAt', 'DESC']] }) }
  findById(id: string) { return LessonResource.findByPk(id) }
  async delete(resource: LessonResource) { await resource.destroy() }
  async findLessonByResourceId(id: string) { const resource = await LessonResource.findByPk(id, { include: [{ model: Lesson, as: 'lesson' }] }); return resource?.lesson ?? null }
}
