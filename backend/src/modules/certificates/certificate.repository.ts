import { Course } from '../courses/course.model.js'
import { User } from '../users/user.model.js'
import { Certificate } from './certificate.model.js'

export interface CreateCertificateRecord {
  userId: string
  courseId: string
  quizAttemptId: string
  verificationCode: string
}

export interface ICertificateRepository {
  findByCourseAndUser(courseId: string, userId: string): Promise<Certificate | null>
  create(data: CreateCertificateRecord): Promise<Certificate>
  listByUser(userId: string): Promise<Certificate[]>
  findById(id: string): Promise<Certificate | null>
}

export class CertificateRepository implements ICertificateRepository {
  findByCourseAndUser(courseId: string, userId: string): Promise<Certificate | null> {
    return Certificate.findOne({ where: { courseId, userId } })
  }

  create(data: CreateCertificateRecord): Promise<Certificate> {
    return Certificate.create(data)
  }

  listByUser(userId: string): Promise<Certificate[]> {
    return Certificate.findAll({
      where: { userId },
      include: [{ model: Course, as: 'course', attributes: ['id', 'title'] }],
      order: [['issuedAt', 'DESC']],
    })
  }

  findById(id: string): Promise<Certificate | null> {
    return Certificate.findByPk(id, {
      include: [
        { model: Course, as: 'course', attributes: ['id', 'title'] },
        { model: User, as: 'user', attributes: ['id', 'name'] },
      ],
    })
  }
}
