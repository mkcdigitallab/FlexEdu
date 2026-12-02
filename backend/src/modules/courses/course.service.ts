import { logger } from '../../config/logger.js'
import { AppError } from '../../shared/errors.js'
import { Lesson } from '../lessons/lesson.model.js'
import { Enrollment } from '../enrollments/enrollment.model.js'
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
    teacherId: string,
    query: ListTeacherCoursesQuery,
  ): Promise<ListCoursesResponse> {
    const { page, per_page: perPage, status } = query
    const { rows, count } = await this.courseRepository.listByTeacher({
      teacherId,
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

  const updates: UpdateCourseRecord = {}
  if (input.title !== undefined) updates.title = input.title
  if (input.description !== undefined) updates.description = input.description
  if (input.level !== undefined) updates.level = input.level
  if (input.category !== undefined) updates.category = input.category
  if (input.status !== undefined) {
    if (input.status === 'published') {
      const publishedLessonCount = await Lesson.count({
        where: { courseId: id, isPublished: true },
      })
      if (publishedLessonCount === 0) {
        throw new AppError(
          422,
          'COURSE_HAS_NO_PUBLISHED_LESSON',
          'Publiez au moins une leçon avant de publier le cours.',
        )
      }
    }
    if (input.status === 'archived') {
      const activeEnrollmentCount = await Enrollment.count({
        where: { courseId: id, status: 'active' },
      })
      if (activeEnrollmentCount > 0 && !isAdmin) {
        throw new AppError(
          409,
          'COURSE_HAS_ACTIVE_ENROLLMENTS',
          'Un cours avec des inscriptions actives ne peut pas être archivé.',
        )
      }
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
