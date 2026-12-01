import { describe, expect, it, vi } from 'vitest'
import { TeacherProfileService } from './teacher-profile.service.js'
import { NotFoundError } from '../../shared/errors.js'
import type { IUserRepository } from './user.repository.js'
import type { ICourseRepository } from '../courses/course.repository.js'
import type { S3Storage } from '../uploads/s3-storage.js'

describe('TeacherProfileService', () => {
  const course = { toSafeJSON: () => ({ id: 'course-1', title: 'JavaScript' }) }
  function setup(role = 'teacher') {
    const user = { id: 'teacher-1', name: 'Awa Diop', role, isActive: true, bio: 'Développeuse web', avatarKey: null }
    const users = { findById: vi.fn(async () => user), updateProfile: vi.fn(async (_id: string, data: Record<string, unknown>) => Object.assign(user, data)) } as unknown as IUserRepository
    const courses = { listByTeacher: vi.fn(async () => ({ rows: [course], count: 1 })) } as unknown as ICourseRepository
    const storage = { presignGet: vi.fn(async () => 'https://storage.example/avatar'), verifyImageObject: vi.fn(async () => undefined) } as unknown as S3Storage
    return { users, courses, storage, service: new TeacherProfileService(users, courses, storage) }
  }
  it('returns only published teacher courses and public profile fields', async () => {
    const f = setup()
    const result = await f.service.get('teacher-1')
    expect(result).toMatchObject({ id: 'teacher-1', name: 'Awa Diop', bio: 'Développeuse web', avatar_url: null, course_count: 1, courses: [{ id: 'course-1' }] })
    expect(f.courses.listByTeacher).toHaveBeenCalledWith({ teacherId: 'teacher-1', page: 1, perPage: 50, status: 'published' })
  })
  it('does not expose profiles of non-teacher accounts', async () => {
    const f = setup('learner')
    await expect(f.service.get('teacher-1')).rejects.toBeInstanceOf(NotFoundError)
  })
  it('signs an avatar URL when a teacher has an uploaded image', async () => {
    const f = setup()
    vi.mocked(f.users.findById).mockResolvedValue({ id: 'teacher-1', name: 'Awa', role: 'teacher', isActive: true, bio: null, avatarKey: 'uploads/teacher-1/avatar.png' } as never)
    expect((await f.service.get('teacher-1')).avatar_url).toBe('https://storage.example/avatar')
  })
  it('allows a teacher to update bio and a verified avatar from their own prefix', async () => {
    const f = setup()
    const key = 'uploads/teacher-1/avatar.webp'
    const result = await f.service.update('teacher-1', { bio: 'Nouvelle bio', avatar_key: key })
    expect(f.storage.verifyImageObject).toHaveBeenCalledWith(key)
    expect(result).toMatchObject({ id: 'teacher-1', bio: 'Nouvelle bio', avatar_url: 'https://storage.example/avatar' })
  })

})
