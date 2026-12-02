import { Op } from 'sequelize'
import { sequelize } from '../../database/sequelize.js'
import { Course } from '../courses/course.model.js'
import { User } from '../users/user.model.js'
import { Enrollment, EnrollmentStatus } from './enrollment.model.js'

export interface CreateEnrollmentRecord {
  userId: string
  courseId: string
  status?: EnrollmentStatus
}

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

export interface IEnrollmentRepository {
  findByUserAndCourse(userId: string, courseId: string): Promise<Enrollment | null>
  create(data: CreateEnrollmentRecord): Promise<Enrollment>
  updateStatus(userId: string, courseId: string, status: EnrollmentStatus): Promise<Enrollment | null>
  createManyForCourse(courseId: string, studentIds: string[]): Promise<BulkEnrollmentResult>
  listByUser(params: ListUserEnrollmentsParams): Promise<ListEnrollmentsResult>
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

  async create(data: CreateEnrollmentRecord): Promise<Enrollment> {
    return Enrollment.create({
      userId: data.userId,
      courseId: data.courseId,
      status: data.status ?? 'active',
    })
  }

  async updateStatus(userId: string, courseId: string, status: EnrollmentStatus): Promise<Enrollment | null> {
    const enrollment = await this.findByUserAndCourse(userId, courseId)
    if (!enrollment) return null
    await enrollment.update({ status, completedAt: status === 'completed' ? new Date() : null })
    return enrollment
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
