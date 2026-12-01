import { randomBytes } from 'node:crypto'
import { sequelize } from '../../database/sequelize.js'
import { Course } from '../courses/course.model.js'
import { User } from '../users/user.model.js'
import { Certificate } from './certificate.model.js'

export interface ICertificateRepository {
  issue(enrollmentId: string, userId: string, courseId: string): Promise<Certificate>
  findById(id: string): Promise<Certificate | null>
  findByCode(code: string): Promise<Certificate | null>
  listByUser(userId: string): Promise<Certificate[]>
}

export class CertificateRepository implements ICertificateRepository {
  async issue(enrollmentId: string, userId: string, courseId: string): Promise<Certificate> {
    return sequelize.transaction(async (transaction) => {
      const [certificate] = await Certificate.findOrCreate({ where: { enrollmentId }, defaults: { enrollmentId, userId, courseId, code: randomBytes(18).toString('hex').toUpperCase(), issuedAt: new Date() }, transaction })
      return certificate
    })
  }
  findById(id: string) { return Certificate.findByPk(id, { include: [{ model: User, as: 'user', attributes: ['id', 'name'] }, { model: Course, as: 'course', attributes: ['id', 'title'] }] }) }
  findByCode(code: string) { return Certificate.findOne({ where: { code }, include: [{ model: User, as: 'user', attributes: ['id', 'name'] }, { model: Course, as: 'course', attributes: ['id', 'title'] }] }) }
  listByUser(userId: string) { return Certificate.findAll({ where: { userId }, include: [{ model: Course, as: 'course', attributes: ['id', 'title'] }], order: [['issuedAt', 'DESC']] }) }
}
