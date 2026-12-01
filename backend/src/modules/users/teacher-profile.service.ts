import { NotFoundError } from '../../shared/errors.js'
import type { IUserRepository } from './user.repository.js'
import type { ICourseRepository } from '../courses/course.repository.js'
import type { S3Storage } from '../uploads/s3-storage.js'

export class TeacherProfileService {
  constructor(private readonly users: IUserRepository, private readonly courses: ICourseRepository, private readonly storage: S3Storage) {}
  async update(id: string, input: { name?: string; bio?: string | null; avatar_key?: string | null }) {
    const user = await this.users.findById(id)
    if (!user || !user.isActive || user.role !== 'teacher') throw new NotFoundError('Formateur introuvable.')
    if (input.avatar_key) {
      if (!input.avatar_key.startsWith(`uploads/${id}/`)) throw new NotFoundError('Image de profil introuvable.')
      await this.storage.verifyImageObject(input.avatar_key)
    }
    if (!this.users.updateProfile) throw new NotFoundError('La modification du profil n’est pas disponible.')
    const updated = await this.users.updateProfile(id, { ...(input.name !== undefined ? { name: input.name } : {}), ...(input.bio !== undefined ? { bio: input.bio } : {}), ...(input.avatar_key !== undefined ? { avatarKey: input.avatar_key } : {}) })
    if (!updated) throw new NotFoundError('Formateur introuvable.')
    let avatarUrl: string | null = null
    if (updated.avatarKey) { try { avatarUrl = await this.storage.presignGet(updated.avatarKey) } catch { avatarUrl = null } }
    return { id: updated.id, name: updated.name, bio: updated.bio ?? null, avatar_url: avatarUrl }
  }

  async get(id: string) {
    const user = await this.users.findById(id)
    if (!user || !user.isActive || user.role !== 'teacher') throw new NotFoundError('Formateur introuvable.')
    const result = await this.courses.listByTeacher({ teacherId: id, page: 1, perPage: 50, status: 'published' })
    let avatarUrl: string | null = null
    if (user.avatarKey) {
      try { avatarUrl = await this.storage.presignGet(user.avatarKey) } catch { avatarUrl = null }
    }
    return {
      id: user.id,
      name: user.name,
      bio: user.bio ?? null,
      avatar_url: avatarUrl,
      courses: result.rows.map((course) => course.toSafeJSON()),
      course_count: result.count,
    }
  }
}
