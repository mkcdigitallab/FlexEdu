import { col, fn, Op, WhereOptions } from 'sequelize'
import { sequelize } from '../../database/sequelize.js'
import { Course } from '../courses/course.model.js'
import { User } from '../users/user.model.js'
import { Enrollment, EnrollmentStatus } from './enrollment.model.js'
import { Lesson } from '../lessons/lesson.model.js'
import { LessonProgress } from '../lessons/lesson-progress.model.js'

export interface CreateEnrollmentRecord {
  userId: string
  courseId: string
  status?: EnrollmentStatus
}

export interface ListCourseStudentsParams { courseId: string; page: number; perPage: number; search?: string; status?: EnrollmentStatus }

export interface ListUserEnrollmentsParams {
  userId: string
  page: number
  perPage: number
  status?: EnrollmentStatus
}

export interface ListEnrollmentsResult {
  rows: Enrollment[]
  count: number
}

export type BulkEnrollmentResult =
  | { status: 'invalid_students'; studentIds: string[] }
  | { status: 'already_enrolled'; studentIds: string[] }
  | { status: 'created'; count: number }

export interface EnrollmentProgressSummary {
  progressPercent: number
  completedLessons: number
  totalLessons: number
  lastLessonId: string | null
}

export interface IEnrollmentRepository {
  findByUserAndCourse(userId: string, courseId: string): Promise<Enrollment | null>
  create(data: CreateEnrollmentRecord): Promise<Enrollment>
  reactivate?(enrollment: Enrollment): Promise<Enrollment>
  cancel?(enrollment: Enrollment): Promise<Enrollment>
  createManyForCourse(courseId: string, studentIds: string[]): Promise<BulkEnrollmentResult>
  listByUser(params: ListUserEnrollmentsParams): Promise<ListEnrollmentsResult>
  listStudents?(params: ListCourseStudentsParams): Promise<ListEnrollmentsResult>
  getProgressForEnrollments?(enrollments: Enrollment[]): Promise<Map<string, EnrollmentProgressSummary>>
}

export class EnrollmentRepository implements IEnrollmentRepository {
  async findByUserAndCourse(
    userId: string,
    courseId: string
  ): Promise<Enrollment | null> {
    return Enrollment.findOne({
      where: { userId, courseId },
    })
  }

  async cancel(enrollment: Enrollment): Promise<Enrollment> {
    return enrollment.update({ status: 'cancelled' })
  }

  async reactivate(enrollment: Enrollment): Promise<Enrollment> {
    return enrollment.update({ status: 'active', completedAt: null })
  }

  async create(data: CreateEnrollmentRecord): Promise<Enrollment> {
    return Enrollment.create({
      userId: data.userId,
      courseId: data.courseId,
      status: data.status ?? 'active',
    })
  }

  createManyForCourse(
    courseId: string,
    studentIds: string[],
  ): Promise<BulkEnrollmentResult> {
    return sequelize.transaction(async (transaction) => {
      const students = await User.findAll({
        where: {
          id: { [Op.in]: studentIds },
          role: 'learner',
          isActive: true,
        },
        attributes: ['id'],
        transaction,
        lock: transaction.LOCK.UPDATE,
      })
      const foundStudentIds = new Set(students.map((student) => student.id))
      const invalidStudentIds = studentIds.filter((id) => !foundStudentIds.has(id))

      if (invalidStudentIds.length > 0) {
        return { status: 'invalid_students', studentIds: invalidStudentIds }
      }

      const existingEnrollments = await Enrollment.findAll({
        where: {
          courseId,
          userId: { [Op.in]: studentIds },
        },
        attributes: ['userId'],
        transaction,
        lock: transaction.LOCK.UPDATE,
      })
      const alreadyEnrolledIds = existingEnrollments.map(
        (enrollment) => enrollment.userId,
      )

      if (alreadyEnrolledIds.length > 0) {
        return { status: 'already_enrolled', studentIds: alreadyEnrolledIds }
      }

      await Enrollment.bulkCreate(
        studentIds.map((userId) => ({
          userId,
          courseId,
          status: 'active' as const,
        })),
        { transaction },
      )

      return { status: 'created', count: studentIds.length }
    })
  }

  async listStudents(params: ListCourseStudentsParams): Promise<ListEnrollmentsResult> {
    const { courseId, page, perPage, search, status } = params
    const where: WhereOptions<Enrollment> = { courseId, ...(status ? { status } : {}) }
    const userWhere = search ? { name: { [Op.like]: `%${search.trim()}%` }, role: 'learner' } : { role: 'learner' }
    return Enrollment.findAndCountAll({ where, include: [{ model: User, as: 'user', attributes: ['id', 'name'], where: userWhere, required: true }], order: [['createdAt', 'DESC']], limit: perPage, offset: (page - 1) * perPage, distinct: true })
  }

  async getProgressForEnrollments(enrollments: Enrollment[]): Promise<Map<string, EnrollmentProgressSummary>> {
    const result = new Map<string, EnrollmentProgressSummary>()
    if (enrollments.length === 0) return result

    const enrollmentIds = enrollments.map(({ id }) => id)
    const courseIds = [...new Set(enrollments.map(({ courseId }) => courseId))]
    const [totals, completedRows] = await Promise.all([
      Lesson.findAll({
        attributes: ['courseId', [fn('COUNT', col('id')), 'total']],
        where: { courseId: { [Op.in]: courseIds }, isPublished: true },
        group: ['courseId'],
        raw: true,
      }) as unknown as Promise<Array<{ courseId: string; total: number | string }>>,
      LessonProgress.findAll({
        where: { enrollmentId: { [Op.in]: enrollmentIds }, completed: true },
        attributes: ['enrollmentId', 'lessonId', 'updatedAt'],
        include: [{ model: Lesson, as: 'lesson', required: true, attributes: [], where: { isPublished: true } }],
        order: [['updatedAt', 'DESC']],
      }),
    ])

    const totalByCourse = new Map(totals.map((row) => [row.courseId, Number(row.total)]))
    const completedByEnrollment = new Map<string, { count: number; lastLessonId: string | null }>()
    for (const row of completedRows) {
      const current = completedByEnrollment.get(row.enrollmentId) ?? { count: 0, lastLessonId: null }
      current.count += 1
      if (!current.lastLessonId) current.lastLessonId = row.lessonId
      completedByEnrollment.set(row.enrollmentId, current)
    }

    for (const enrollment of enrollments) {
      const totalLessons = totalByCourse.get(enrollment.courseId) ?? 0
      const completed = completedByEnrollment.get(enrollment.id) ?? { count: 0, lastLessonId: null }
      result.set(enrollment.id, {
        progressPercent: totalLessons > 0 ? Math.round((completed.count / totalLessons) * 100) : 0,
        completedLessons: completed.count,
        totalLessons,
        lastLessonId: completed.lastLessonId,
      })
    }
    return result
  }

  async listByUser(
    params: ListUserEnrollmentsParams
  ): Promise<ListEnrollmentsResult> {
    const { userId, page, perPage, status } = params
    const offset = (page - 1) * perPage

    return Enrollment.findAndCountAll({
      where: {
        userId,
        ...(status && { status }),
      },
      include: [
        {
          model: Course,
          as: 'course',
          include: [
            {
              model: User,
              as: 'teacher',
              attributes: ['id', 'name'],
            },
          ],
        },
      ],
      order: [['createdAt', 'DESC']],
      limit: perPage,
      offset,
      distinct: true,
    })
  }
}
