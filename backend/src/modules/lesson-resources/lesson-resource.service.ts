import { randomUUID } from 'node:crypto'
import { env } from '../../config/env.js'
import { ForbiddenError, NotFoundError, ValidationError } from '../../shared/errors.js'
import type { RequesterContext } from '../courses/course.service.js'
import type { ICourseRepository } from '../courses/course.repository.js'
import type { IEnrollmentRepository } from '../enrollments/enrollment.repository.js'
import type { ILessonRepository } from '../lessons/lesson.repository.js'
import type { ILessonResourceRepository } from './lesson-resource.repository.js'
import type { CreateLessonResourceBody, PresignUploadBody } from './lesson-resource.schema.js'
import type { S3Storage } from '../uploads/s3-storage.js'

const allowedTypes = new Map([['application/pdf', 'pdf'], ['image/jpeg', 'jpg'], ['image/png', 'png'], ['image/webp', 'webp'], ['text/plain', 'txt'], ['application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'docx'], ['application/vnd.openxmlformats-officedocument.presentationml.presentation', 'pptx'], ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'xlsx']])
export class LessonResourceService {
  constructor(private readonly resources: ILessonResourceRepository, private readonly courses: ICourseRepository, private readonly lessons: ILessonRepository, private readonly enrollments: IEnrollmentRepository, private readonly storage: S3Storage) {}
  async presign(input: PresignUploadBody, requester: RequesterContext) {
    const extension = allowedTypes.get(input.mime_type)
    if (!extension) throw new ValidationError('Ce type de fichier n’est pas autorisé.')
    if (input.size_bytes > env.UPLOAD_MAX_BYTES) throw new ValidationError(`La taille maximale autorisée est de ${env.UPLOAD_MAX_BYTES} octets.`)
    const key = `uploads/${requester.userId}/${randomUUID()}.${extension}`
    const uploadUrl = await this.storage.presignPut(key, input.mime_type, input.size_bytes)
    return { upload_url: uploadUrl, file_key: key, mime_type: input.mime_type, size_bytes: input.size_bytes, expires_in: 300, required_headers: { 'Content-Type': input.mime_type, 'Content-Length': String(input.size_bytes) } }
  }
  private async access(courseId: string, lessonId: string, requester: RequesterContext) {
    const course = await this.courses.findById(courseId)
    if (!course) throw new NotFoundError('Cours introuvable.')
    const owner = requester.role === 'teacher' && course.teacherId === requester.userId
    const admin = requester.role === 'admin'
    if (!owner && !admin) {
      const enrollment = requester.role === 'learner' ? await this.enrollments.findByUserAndCourse(requester.userId, courseId) : null
      if (!enrollment || !['active', 'completed'].includes(enrollment.status)) throw new ForbiddenError('Une inscription active est nécessaire pour accéder aux ressources.')
    }
    const lesson = await this.lessons.findById(courseId, lessonId)
    if (!lesson || (!owner && !admin && !lesson.isPublished)) throw new NotFoundError('Leçon introuvable.')
    return { lesson, canManage: owner || admin }
  }
  async create(courseId: string, lessonId: string, input: CreateLessonResourceBody, requester: RequesterContext) {
    const { lesson, canManage } = await this.access(courseId, lessonId, requester)
    if (!canManage) throw new ForbiddenError('Seul le formateur propriétaire ou un administrateur peut ajouter une ressource.')
    const extension = allowedTypes.get(input.mime_type)
    if (!extension || input.file_key.split('/').length !== 3 || (!input.file_key.startsWith(`uploads/${requester.userId}/`) && requester.role !== 'admin') || input.size_bytes > env.UPLOAD_MAX_BYTES) throw new ValidationError('Métadonnées de fichier non autorisées.')
    await this.storage.verifyObject(input.file_key, input.mime_type, input.size_bytes)
    const resource = await this.resources.create({ lessonId: lesson.id, title: input.title, fileKey: input.file_key, mimeType: input.mime_type, sizeBytes: input.size_bytes })
    return resource.toSafeJSON()
  }
  async list(courseId: string, lessonId: string, requester: RequesterContext) {
    const { lesson } = await this.access(courseId, lessonId, requester)
    return (await this.resources.list(lesson.id)).map((item) => item.toSafeJSON())
  }
  async delete(resourceId: string, requester: RequesterContext) {
    const resource = await this.resources.findById(resourceId)
    if (!resource) throw new NotFoundError('Ressource introuvable.')
    const lesson = await this.resources.findLessonByResourceId(resourceId)
    if (!lesson) throw new NotFoundError('Ressource introuvable.')
    const course = await this.courses.findById(lesson.courseId)
    if (!course) throw new NotFoundError('Cours introuvable.')
    const owner = requester.role === 'teacher' && course.teacherId === requester.userId
    if (!owner && requester.role !== 'admin') throw new ForbiddenError('Seul le formateur propriétaire ou un administrateur peut supprimer cette ressource.')
    await this.storage.deleteObject(resource.fileKey)
    await this.resources.delete(resource)
  }

  async download(resourceId: string, requester: RequesterContext) {
    const resource = await this.resources.findById(resourceId)
    if (!resource) throw new NotFoundError('Ressource introuvable.')
    const lesson = await this.resources.findLessonByResourceId(resourceId)
    if (!lesson) throw new NotFoundError('Ressource introuvable.')
    const course = await this.courses.findById(lesson.courseId)
    if (!course) throw new NotFoundError('Cours introuvable.')
    const owner = requester.role === 'teacher' && course.teacherId === requester.userId
    const admin = requester.role === 'admin'
    if (!owner && !admin) {
      const enrollment = requester.role === 'learner' ? await this.enrollments.findByUserAndCourse(requester.userId, course.id) : null
      if (!enrollment || !['active', 'completed'].includes(enrollment.status) || !lesson.isPublished) throw new ForbiddenError('Inscription active nécessaire pour télécharger cette ressource.')
    }
    return { download_url: await this.storage.presignGet(resource.fileKey), expires_in: 300 }
  }
}
