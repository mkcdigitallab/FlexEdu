import { randomUUID } from 'node:crypto'
import { describe, expect, it, vi } from 'vitest'
import type { ICourseRepository } from '../courses/course.repository.js'
import type { IEnrollmentRepository } from '../enrollments/enrollment.repository.js'
import type { ILessonRepository } from '../lessons/lesson.repository.js'
import type { S3Storage } from '../uploads/s3-storage.js'
import type { ILessonResourceRepository } from './lesson-resource.repository.js'
import { LessonResourceService } from './lesson-resource.service.js'

describe('LessonResourceService', () => {
  it('creates short-lived upload URLs only for allowed MIME types', async () => {
    const storage = { presignPut: vi.fn(async () => 'https://storage.test/put') } as unknown as S3Storage
    const service = new LessonResourceService({} as ILessonResourceRepository, {} as ICourseRepository, {} as ILessonRepository, {} as IEnrollmentRepository, storage)
    const result = await service.presign({ file_name: 'cours.pdf', mime_type: 'application/pdf', size_bytes: 2048 }, { userId: randomUUID(), role: 'teacher' })
    expect(result).toMatchObject({ upload_url: 'https://storage.test/put', mime_type: 'application/pdf', size_bytes: 2048, expires_in: 300 })
    expect(result.file_key.startsWith('uploads/')).toBe(true)
    expect(result.file_key.split('/')).toHaveLength(3)
    expect(result.file_key.endsWith('.pdf')).toBe(true)
    await expect(service.presign({ file_name: 'script.exe', mime_type: 'application/x-msdownload', size_bytes: 20 }, { userId: randomUUID(), role: 'teacher' })).rejects.toMatchObject({ status: 400 })
  })

  it('verifies the uploaded object before attaching it to the lesson', async () => {
    const courseId = randomUUID(), lessonId = randomUUID(), teacherId = randomUUID()
    const course = { id: courseId, teacherId, status: 'published' }
    const lesson = { id: lessonId, courseId, isPublished: true }
    const resource = { id: randomUUID(), toSafeJSON: () => ({ id: randomUUID(), lesson_id: lessonId }) }
    const resources: ILessonResourceRepository = { create: vi.fn(async () => resource as never), list: vi.fn(), findById: vi.fn(), findLessonByResourceId: vi.fn(), delete: vi.fn() }
    const courses = { findById: vi.fn(async () => course) } as unknown as ICourseRepository
    const lessons = { findById: vi.fn(async () => lesson) } as unknown as ILessonRepository
    const enrollments = {} as IEnrollmentRepository
    const storage = { verifyObject: vi.fn(async () => undefined) } as unknown as S3Storage
    const service = new LessonResourceService(resources, courses, lessons, enrollments, storage)
    const fileKey = 'uploads/' + teacherId + '/' + randomUUID() + '.pdf'
    await service.create(courseId, lessonId, { title: 'Support PDF', file_key: fileKey, mime_type: 'application/pdf', size_bytes: 2048 }, { userId: teacherId, role: 'teacher' })
    expect(storage.verifyObject).toHaveBeenCalledWith(fileKey, 'application/pdf', 2048)
    expect(resources.create).toHaveBeenCalledWith({ lessonId, title: 'Support PDF', fileKey, mimeType: 'application/pdf', sizeBytes: 2048 })
  })
})
