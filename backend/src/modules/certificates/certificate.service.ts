import { randomUUID } from 'node:crypto'
import { NotFoundError } from '../../shared/errors.js'
import type { Course } from '../courses/course.model.js'
import type { User } from '../users/user.model.js'
import type { ICertificateRepository } from './certificate.repository.js'

export class CertificateService {
  constructor(private readonly repository: ICertificateRepository) {}

  async issueIfAbsent(userId: string, courseId: string, quizAttemptId: string) {
    const existing = await this.repository.findByCourseAndUser(courseId, userId)
    if (existing) return existing
    return this.repository.create({
      userId,
      courseId,
      quizAttemptId,
      verificationCode: randomUUID(),
    })
  }

  async listMine(userId: string) {
    const certificates = await this.repository.listByUser(userId)
    return certificates.map((certificate) => {
      const related = certificate as typeof certificate & { course?: Course }
      return {
        id: certificate.id,
        course_title: related.course?.title ?? 'Formation FlexEdu',
        issued_at: certificate.issuedAt,
        verification_code: certificate.verificationCode,
        download_url: null,
      }
    })
  }

  async verify(certificateId: string) {
    const certificate = await this.repository.findById(certificateId)
    if (!certificate) throw new NotFoundError('Certificat introuvable.')
    const related = certificate as typeof certificate & { course?: Course; user?: User }
    return {
      valid: true,
      certificate_id: certificate.id,
      learner_name: related.user?.name ?? 'Apprenant FlexEdu',
      course_title: related.course?.title ?? 'Formation FlexEdu',
      issued_at: certificate.issuedAt,
    }
  }
}
