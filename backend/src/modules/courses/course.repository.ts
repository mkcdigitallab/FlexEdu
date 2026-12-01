import { randomUUID } from 'node:crypto'
import { literal, Op, UniqueConstraintError, WhereOptions } from 'sequelize'
import { ConflictError } from '../../shared/errors.js'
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
  language?: string
  price?: 'free' | 'paid'
  ratingMin?: number
  durationMax?: number
  teacherId?: string
  sort?: 'popular' | 'newest' | 'rating' | 'title'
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
  slug: string
  language: string
  coverImageKey?: string | null
  estimatedDurationMinutes?: number | null
  learningObjectives: string[]
  prerequisites?: string | null
  priceCents: number
  currency: string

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
  slug?: string
  language?: string
  coverImageKey?: string | null
  estimatedDurationMinutes?: number | null
  learningObjectives?: string[]
  prerequisites?: string | null
  priceCents?: number
  currency?: string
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
    if (data.slug !== undefined && data.slug !== course.slug) {
      const existingSlug = await Course.findOne({ where: { slug: data.slug, id: { [Op.ne]: course.id } } })
      if (existingSlug) throw new ConflictError('Ce slug de formation est déjà utilisé.')
    }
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
      ...(params.language ? { language: params.language } : {}),
      ...(params.price === 'free' ? { priceCents: 0 } : params.price === 'paid' ? { priceCents: { [Op.gt]: 0 } } : {}),
      ...(params.durationMax ? { estimatedDurationMinutes: { [Op.lte]: params.durationMax } } : {}),
      ...(params.teacherId ? { teacherId: params.teacherId } : {}),
      ...(searchPattern
        ? {
            [Op.or]: [
              { title: { [Op.like]: searchPattern } },
              { description: { [Op.like]: searchPattern } },
            ],
          }
        : {}),
    }

    const ratingFilter = params.ratingMin === undefined ? undefined : literal('(SELECT COALESCE(AVG(rating), 0) FROM course_reviews WHERE course_reviews.course_id = Course.id AND course_reviews.is_approved = 1) >= ' + Number(params.ratingMin))
    if (ratingFilter) Object.assign(where, { [Op.and]: [ratingFilter] })
    const order = params.sort === 'popular'
      ? [[literal('(SELECT COUNT(*) FROM enrollments WHERE enrollments.course_id = Course.id)'), 'DESC'], ['publishedAt', 'DESC']]
      : params.sort === 'rating'
        ? [[literal('(SELECT COALESCE(AVG(rating), 0) FROM course_reviews WHERE course_reviews.course_id = Course.id AND course_reviews.is_approved = 1)'), 'DESC'], ['publishedAt', 'DESC']]
        : params.sort === 'title' ? [['title', 'ASC']] : [['publishedAt', 'DESC'], ['createdAt', 'DESC'], ['id', 'DESC']]

    const { rows, count } = await Course.findAndCountAll({
      attributes: { include: [
        [literal('(SELECT COALESCE(AVG(rating), 0) FROM course_reviews WHERE course_reviews.course_id = Course.id AND course_reviews.is_approved = 1)'), 'ratingAverage'],
        [literal('(SELECT COUNT(*) FROM course_reviews WHERE course_reviews.course_id = Course.id AND course_reviews.is_approved = 1)'), 'ratingCount'],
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
      order: order as never,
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
        [literal('(SELECT COALESCE(AVG(rating), 0) FROM course_reviews WHERE course_reviews.course_id = Course.id AND course_reviews.is_approved = 1)'), 'ratingAverage'],
        [literal('(SELECT COUNT(*) FROM course_reviews WHERE course_reviews.course_id = Course.id AND course_reviews.is_approved = 1)'), 'ratingCount'],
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
    const baseSlug = data.slug || 'formation'
    let uniqueSlug = baseSlug
    let suffix = 2
    while (await Course.findOne({ where: { slug: uniqueSlug } })) uniqueSlug = baseSlug.slice(0, 165) + '-' + suffix++
    const record = {
      categoryId: category.id,
      teacherId: data.teacherId,
      title: data.title,
      description: data.description ?? null,
      level: data.level,
      category: slug === 'dev' ? 'Dev' : slug === 'data' ? 'Data' : 'other',
      status: data.status,
      slug: uniqueSlug,
      language: data.language,
      coverImageKey: data.coverImageKey ?? null,
      estimatedDurationMinutes: data.estimatedDurationMinutes ?? null,
      learningObjectives: data.learningObjectives,
      prerequisites: data.prerequisites ?? null,
      priceCents: data.priceCents,
      currency: data.currency,
    }
    let course: Course
    try {
      course = await Course.create(record)
    } catch (error) {
      if (!(error instanceof UniqueConstraintError)) throw error
      course = await Course.create({ ...record, slug: baseSlug.slice(0, 160) + '-' + randomUUID().slice(0, 8) })
    }
    course.categoryRef = category
    return course
  }

  async findById(id: string): Promise<Course | null> {
  return Course.findByPk(id, {
    attributes: { include: [
        [literal('(SELECT COALESCE(AVG(rating), 0) FROM course_reviews WHERE course_reviews.course_id = Course.id AND course_reviews.is_approved = 1)'), 'ratingAverage'],
        [literal('(SELECT COUNT(*) FROM course_reviews WHERE course_reviews.course_id = Course.id AND course_reviews.is_approved = 1)'), 'ratingCount'],
      ] },
    include: [
      { model: User, as: 'teacher', attributes: ['id', 'name'] },
      { model: Category, as: 'categoryRef', attributes: ['id', 'name', 'slug'] },
    ],
  })
}

}
