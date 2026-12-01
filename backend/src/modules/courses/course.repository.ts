import { Op, WhereOptions } from 'sequelize'
import { User } from '../users/user.model.js'
import { Enrollment } from '../enrollments/enrollment.model.js'
import { Lesson } from '../lessons/lesson.model.js'
import { Course, CourseCategory, CourseLevel, CourseStatus } from './course.model.js'

export interface ListCoursesParams {
  page: number
  perPage: number
  search?: string
  level?: CourseLevel
  category?: CourseCategory
}
export interface ListTeacherCoursesParams {
  teacherId?: string
  page: number
  perPage: number
  status?: CourseStatus
}

export interface CreateCourseRecord{
  teacherId: string
  title: string
  description?: string | null
  level: CourseLevel
  category: CourseCategory
  status: CourseStatus

}

export interface ListCoursesResult {
  rows: Course[]
  count: number
}

export interface ICourseRepository {
  list(params: ListCoursesParams): Promise<ListCoursesResult>
  listByTeacher(params: ListTeacherCoursesParams): Promise<ListCoursesResult>
  create(data: CreateCourseRecord): Promise<Course>
  findById(id: string): Promise<Course | null>
  update(course: Course, data: UpdateCourseRecord): Promise<Course>
  hasPublishedLessons?(courseId: string): Promise<boolean>
  countActiveEnrollments?(courseId: string): Promise<number>
}

export interface UpdateCourseRecord {
  title?: string
  description?: string | null
  level?: CourseLevel
  category?: CourseCategory
  status?: CourseStatus
  publishedAt?: Date | null
}

export class CourseRepository implements ICourseRepository {

  async hasPublishedLessons(courseId: string): Promise<boolean> {
    return (await Lesson.count({ where: { courseId, isPublished: true } })) > 0
  }

  async countActiveEnrollments(courseId: string): Promise<number> {
    return Enrollment.count({ where: { courseId, status: 'active' } })
  }

  async update(course: Course, data: UpdateCourseRecord): Promise<Course> {
  return course.update(data)
}

  async list(params: ListCoursesParams): Promise<ListCoursesResult> {
    const { page, perPage, search, level, category } = params

    const limit = perPage
    const offset = (page - 1) * perPage
    const searchPattern = search?.trim() ? `%${search.trim()}%` : undefined
    const where: WhereOptions<Course> = {
      status: 'published',
      ...(level ? { level } : {}),
      ...(category ? { category } : {}),
      ...(searchPattern
        ? {
            [Op.or]: [
              { title: { [Op.like]: searchPattern } },
              { description: { [Op.like]: searchPattern } },
            ],
          }
        : {}),
    }

    const { rows, count } = await Course.findAndCountAll({
      where,
      limit,
      offset,
      include: [
        {
          model: User,
          as: 'teacher',
          attributes: ['id', 'name'],
        },
      ],
      order: [
        ['publishedAt', 'DESC'],
        ['createdAt', 'DESC'],
        ['id', 'DESC'],
      ],
    })

    return { rows, count }
  }

  async listByTeacher(params: ListTeacherCoursesParams): Promise<ListCoursesResult> {
  const { teacherId, page, perPage, status } = params
    const limit = perPage
    const offset = (page - 1) * perPage
    const where: WhereOptions<Course> = teacherId ? { teacherId } : {}


if (status) {
  where.status = status
}

    const { rows, count } = await Course.findAndCountAll({
      where,
      limit,
      offset,
      include: [
        {
          model: User,
          as: 'teacher',
          attributes: ['id', 'name'],
        },
      ],
      order: [
        ['publishedAt', 'DESC'],
        ['createdAt', 'DESC'],
        ['id', 'DESC'],
      ],
    })

    return { rows, count }
  }
    async create(data: CreateCourseRecord): Promise<Course> {
    return Course.create({
      teacherId: data.teacherId,
      title: data.title,
      description: data.description ?? null,
      level: data.level,
      category: data.category,
      status: data.status,
    })
  }

  async findById(id: string): Promise<Course | null> {
  return Course.findByPk(id, {
    include: [
      {
        model: User,
        as: 'teacher',
        attributes: ['id', 'name'],
      },
    ],
  })
}

}
