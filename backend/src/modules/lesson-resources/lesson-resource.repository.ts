import { LessonResource } from './lesson-resource.model.js'
export interface ILessonResourceRepository { create(data: { lessonId: string; title: string; fileKey: string; mimeType: string; sizeBytes: number }): Promise<LessonResource>; list(lessonId: string): Promise<LessonResource[]>; findById(id: string): Promise<LessonResource | null> }
export class LessonResourceRepository implements ILessonResourceRepository {
  create(data: { lessonId: string; title: string; fileKey: string; mimeType: string; sizeBytes: number }) { return LessonResource.create(data) }
  list(lessonId: string) { return LessonResource.findAll({ where: { lessonId }, order: [['createdAt', 'DESC']] }) }
  findById(id: string) { return LessonResource.findByPk(id) }
}
