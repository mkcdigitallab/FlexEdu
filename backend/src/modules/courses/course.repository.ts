import { literal, Op, WhereOptions } from 'sequelize'
import { User } from '../users/user.model.js'
import { Enrollment } from '../enrollments/enrollment.model.js'
import { Lesson } from '../lessons/lesson.model.js'
import { Course, CourseCategory, CourseLevel, CourseStatus } from './course.model.js'
import { Category } from '../categories/category.model.js'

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
    const updates: UpdateCourseRecord & { categoryId?: string } = { ...data }
    if (data.category !== undefined) {
      const slug = data.category === 'Dev' ? 'dev' : data.category === 'Data' ? 'data' : data.category.toLowerCase()
      const category = await Category.findOne({ where: { slug, isActive: true } })
      if (!category) throw new Error('La catégorie demandée est introuvable ou inactive.')
      updates.categoryId = category.id
      updates.category = slug === 'dev' ? 'Dev' : slug === 'data' ? 'Data' : 'other'
    }
    return course.update(updates)
  }

  async list(params: ListCoursesParams): Promise<ListCoursesResult> {
    const { page, perPage, search, level, category } = params

    const limit = perPage
    const offset = (page - 1) * perPage
    const searchPattern = search?.trim() ? `%${search.trim()}%` : undefined
    const categorySlug = category ? (category === 'Dev' ? 'dev' : category === 'Data' ? 'data' : category) : undefined
    const categoryRecord = categorySlug ? await Category.findOne({ where: { slug: categorySlug, isActive: true } }) : null
    if (categorySlug && !categoryRecord) return { rows: [], count: 0 }
    const where: WhereOptions<Course> = {
      status: 'published',
      ...(level ? { level } : {}),
      ...(categoryRecord ? { categoryId: categoryRecord.id } : {}),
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
      attributes: { include: [
        [literal('(SELECT COALESCE(AVG(rating), 0) FROM course_reviews WHERE course_reviews.course_id = courses.id AND course_reviews.is_approved = 1)'), 'ratingAverage'],
        [literal('(SELECT COUNT(*) FROM course_reviews WHERE course_reviews.course_id = courses.id AND course_reviews.is_approved = 1)'), 'ratingCount'],
      ] },
      where,
      limit,
      offset,
      include: [
        {
          model: User,
          as: 'teacher',
          attributes: ['id', 'name'],
        },
        { model: Category, as: 'categoryRef', attributes: ['id', 'name', 'slug'] },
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
      attributes: { include: [
        [literal('(SELECT COALESCE(AVG(rating), 0) FROM course_reviews WHERE course_reviews.course_id = courses.id AND course_reviews.is_approved = 1)'), 'ratingAverage'],
        [literal('(SELECT COUNT(*) FROM course_reviews WHERE course_reviews.course_id = courses.id AND course_reviews.is_approved = 1)'), 'ratingCount'],
      ] },
      where,
      limit,
      offset,
      include: [
        { model: User, as: 'teacher', attributes: ['id', 'name'] },
        { model: Category, as: 'categoryRef', attributes: ['id', 'name', 'slug'] },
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
    const slug = data.category === 'Dev' ? 'dev' : data.category === 'Data' ? 'data' : data.category.toLowerCase()
    const category = await Category.findOne({ where: { slug, isActive: true } })
    if (!category) throw new Error('La catégorie demandée est introuvable ou inactive.')
    const course = await Course.create({
      categoryId: category.id,
      teacherId: data.teacherId,
      title: data.title,
      description: data.description ?? null,
      level: data.level,
      category: slug === 'dev' ? 'Dev' : slug === 'data' ? 'Data' : 'other',
      status: data.status,
    })
    course.categoryRef = category
    return course
  }

  async findById(id: string): Promise<Course | null> {
  return Course.findByPk(id, {
    attributes: { include: [
        [literal('(SELECT COALESCE(AVG(rating), 0) FROM course_reviews WHERE course_reviews.course_id = courses.id AND course_reviews.is_approved = 1)'), 'ratingAverage'],
        [literal('(SELECT COUNT(*) FROM course_reviews WHERE course_reviews.course_id = courses.id AND course_reviews.is_approved = 1)'), 'ratingCount'],
      ] },
    include: [
      { model: User, as: 'teacher', attributes: ['id', 'name'] },
      { model: Category, as: 'categoryRef', attributes: ['id', 'name', 'slug'] },
    ],
  })
}

}
