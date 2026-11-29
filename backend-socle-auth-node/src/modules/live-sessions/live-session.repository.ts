import { Op } from 'sequelize'
import { Course } from '../courses/course.model.js'
import { Enrollment } from '../enrollments/enrollment.model.js'
import { User } from '../users/user.model.js'
import { LiveSession } from './live-session.model.js'

export class LiveSessionRepository {
  findCourse(courseId: string): Promise<Course | null> {
    return Course.findByPk(courseId)
  }

  findById(id: string): Promise<LiveSession | null> {
    return LiveSession.findByPk(id, {
      include: [
        { model: Course, as: 'course', attributes: ['id', 'title'] },
        { model: User, as: 'teacher', attributes: ['id', 'name'] },
      ],
    })
  }

  create(data: {
    id: string
    courseId: string
    teacherId: string
    title: string
    startsAt: Date
    durationMinutes: number
    roomName: string
  }): Promise<LiveSession> {
    return LiveSession.create(data)
  }

  listForTeacher(teacherId: string): Promise<LiveSession[]> {
    return LiveSession.findAll({
      where: { teacherId },
      include: [{ model: Course, as: 'course', attributes: ['id', 'title'] }],
      order: [['startsAt', 'ASC']],
      limit: 100,
    })
  }

  async listForLearner(userId: string): Promise<LiveSession[]> {
    const enrollments = await Enrollment.findAll({
      where: { userId, status: 'active' },
      attributes: ['courseId'],
    })
    const courseIds = enrollments.map(({ courseId }) => courseId)
    if (courseIds.length === 0) return []

    return LiveSession.findAll({
      where: {
        courseId: { [Op.in]: courseIds },
        status: { [Op.not]: 'cancelled' },
      },
      include: [
        { model: Course, as: 'course', attributes: ['id', 'title'] },
        { model: User, as: 'teacher', attributes: ['id', 'name'] },
      ],
      order: [['startsAt', 'ASC']],
      limit: 100,
    })
  }

  hasActiveEnrollment(userId: string, courseId: string): Promise<Enrollment | null> {
    return Enrollment.findOne({
      where: { userId, courseId, status: 'active' },
      attributes: ['id'],
    })
  }
}
