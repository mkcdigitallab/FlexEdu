import { ForbiddenError, NotFoundError } from '../../shared/errors.js'
import type { ICertificateRepository } from './certificate.repository.js'
import type { Certificate } from './certificate.model.js'

export interface ICertificateIssuer {
  ensureIssued(enrollmentId: string, userId: string, courseId: string): Promise<unknown>
}

export class CertificateService implements ICertificateIssuer {
  constructor(private readonly repository: ICertificateRepository) {}
  async ensureIssued(enrollmentId: string, userId: string, courseId: string) { return this.repository.issue(enrollmentId, userId, courseId) }
  async listMine(userId: string) { return (await this.repository.listByUser(userId)).map((item) => item.toSafeJSON()) }
  async getDownload(id: string, userId: string, role: string): Promise<Certificate> {
    const certificate = await this.repository.findById(id)
    if (!certificate) throw new NotFoundError('Certificat introuvable.')
    if (role !== 'admin' && certificate.userId !== userId) throw new ForbiddenError('Vous ne pouvez télécharger que vos propres certificats.')
    return certificate
  }
  async verify(code: string) {
    const certificate = await this.repository.findByCode(code.toUpperCase())
    if (!certificate || !certificate.user || !certificate.course) throw new NotFoundError('Certificat introuvable ou code invalide.')
    return { learner_name: certificate.user.name, course_title: certificate.course.title, issued_at: certificate.issuedAt, valid: true }
  }
}
