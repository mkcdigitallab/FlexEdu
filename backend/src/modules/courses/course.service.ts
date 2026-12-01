import { logger } from '../../config/logger.js'
import { AppError, ConflictError, ForbiddenError, ValidationError } from '../../shared/errors.js'
import { SafeCourseJSON } from './course.model.js'
import { ICourseRepository,UpdateCourseRecord } from './course.repository.js'
import {
  CreateCourseBody,
  ListCoursesQuery,
  ListTeacherCoursesQuery,
  UpdateCourseBody,
} from './course.schema.js'

export interface PaginationMeta {
  page: number
  per_page: number
  total: number
  total_pages: number
}

export interface ListCoursesResponse {
  items: SafeCourseJSON[]
  pagination: PaginationMeta
}

export interface RequesterContext {
  userId: string
  role: string
  name?: string
}

export class CourseService {
  constructor(private readonly courseRepository: ICourseRepository) {}

  async list(query: ListCoursesQuery): Promise<ListCoursesResponse> {
    const { page, per_page: perPage, search, level, category } = query

    const { rows, count } = await this.courseRepository.list({
      page,
      perPage,
      search,
      level,
      category,
    })

    const totalPages = Math.ceil(count / perPage)

    const items = rows.map((course) => course.toSafeJSON())

    return {
      items,
      pagination: {
        page,
        per_page: perPage,
        total: count,
        total_pages: totalPages,
      },
    }
  }

  async listByTeacher(
    teacherId: string | undefined,
    query: ListTeacherCoursesQuery,
  ): Promise<ListCoursesResponse> {
    const { page, per_page: perPage, status } = query
    const effectiveTeacherId = teacherId ?? query.teacher_id
    const { rows, count } = await this.courseRepository.listByTeacher({
      teacherId: effectiveTeacherId,
      page,
      perPage,
      status,
    })
    const items = rows.map((course) => course.toSafeJSON())

    return {
      items,
      pagination: {
        page,
        per_page: perPage,
        total: count,
        total_pages: Math.ceil(count / perPage),
      },
    }
  }

  async create(
    input: CreateCourseBody,
    teacherId: string
  ): Promise<SafeCourseJSON> {
    const course = await this.courseRepository.create({
      teacherId,
      title: input.title,
      description: input.description ?? null,
      level: input.level,
      category: input.category,
      status: 'draft',
    })

    logger.info(
      {
        courseId: course.id,
        teacherId: course.teacherId,
      },
      'Nouveau cours créé en brouillon'
    )

    return course.toSafeJSON()
}

async getById(
  id: string,
  requester?: RequesterContext,
): Promise<SafeCourseJSON> {
  const course = await this.courseRepository.findById(id)

  if (!course) {
    throw new AppError(404, 'COURSE_NOT_FOUND', 'Cours introuvable.')
  }

  const isPublished = course.status === 'published'
  const isOwner = course.teacherId === requester?.userId
  const isAdmin = requester?.role === 'admin'

  if (!isPublished && !isOwner && !isAdmin) {
    throw new AppError(404, 'COURSE_NOT_FOUND', 'Cours introuvable.')
  }

  return course.toSafeJSON()
}

async archive(id: string, requester: RequesterContext): Promise<SafeCourseJSON> {
  const course = await this.courseRepository.findById(id)
  if (!course) throw new AppError(404, 'COURSE_NOT_FOUND', 'Cours introuvable.')
  const isAdmin = requester.role === 'admin'
  if (!isAdmin && (requester.role !== 'teacher' || course.teacherId !== requester.userId)) {
    throw new ForbiddenError('Vous ne pouvez archiver que vos propres cours.')
  }
  const activeEnrollments = await this.courseRepository.countActiveEnrollments?.(id) ?? 0
  if (activeEnrollments > 0 && !isAdmin) {
    throw new ConflictError('Ce cours possède des inscriptions actives et ne peut pas être archivé.')
  }
  return (await this.courseRepository.update(course, { status: 'archived' })).toSafeJSON()
}

async update(
  id: string,
  input: UpdateCourseBody,
  requester: RequesterContext
): Promise<SafeCourseJSON> {
  const course = await this.courseRepository.findById(id)

  if (!course) {
    throw new AppError(404, 'COURSE_NOT_FOUND', 'Cours introuvable.')
  }

  const isOwner = course.teacherId === requester.userId
  const isAdmin = requester.role === 'admin'

  if (!isOwner && !isAdmin) {
    throw new AppError(
      403,
      'FORBIDDEN',
      'Vous ne pouvez modifier que vos propres cours.'
    )
  }

  if (input.status === 'archived') return this.archive(id, requester)

  const updates: UpdateCourseRecord = {}
  if (input.title !== undefined) updates.title = input.title
  if (input.description !== undefined) updates.description = input.description
  if (input.level !== undefined) updates.level = input.level
  if (input.category !== undefined) updates.category = input.category
  if (input.status !== undefined) {
    if (input.status === 'published' && this.courseRepository.hasPublishedLessons && !(await this.courseRepository.hasPublishedLessons(id))) {
      throw new ConflictError('Publiez au moins une leçon avant de publier ce cours.')
    }
    updates.status = input.status

    if (input.status === 'published' && !course.publishedAt) {
      updates.publishedAt = new Date()
    }
  }

  const updatedCourse = await this.courseRepository.update(course, updates)

  return updatedCourse.toSafeJSON()
}

}
