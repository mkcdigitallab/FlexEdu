import { randomUUID } from 'node:crypto'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Certificate } from './certificate.model.js'
import type { ICertificateRepository } from './certificate.repository.js'
import { CertificateService } from './certificate.service.js'

describe('CertificateService', () => {
  const certificateId = randomUUID()
  const userId = randomUUID()
  const courseId = randomUUID()
  const attemptId = randomUUID()
  const certificate = {
    id: certificateId,
    userId,
    courseId,
    quizAttemptId: attemptId,
    verificationCode: randomUUID(),
    issuedAt: new Date('2026-12-02T08:00:00.000Z'),
    course: { title: 'Développement web' },
    user: { name: 'Awa Diop' },
  } as unknown as Certificate & { course: { title: string }; user: { name: string } }

  let repository: ICertificateRepository
  let service: CertificateService

  beforeEach(() => {
    repository = {
      findByCourseAndUser: vi.fn(async () => null),
      create: vi.fn(async () => certificate),
      listByUser: vi.fn(async () => [certificate]),
      findById: vi.fn(async () => certificate),
    }
    service = new CertificateService(repository)
  })

  it('délivre un seul certificat par formation et apprenant', async () => {
    await expect(service.issueIfAbsent(userId, courseId, attemptId)).resolves.toBe(certificate)
    expect(repository.create).toHaveBeenCalledWith(expect.objectContaining({
      userId,
      courseId,
      quizAttemptId: attemptId,
    }))
  })

  it('retourne les certificats du compte avec le titre de formation', async () => {
    await expect(service.listMine(userId)).resolves.toMatchObject([
      { id: certificateId, course_title: 'Développement web', download_url: null },
    ])
  })

  it('permet de vérifier publiquement un certificat authentique', async () => {
    await expect(service.verify(certificateId)).resolves.toMatchObject({
      valid: true,
      certificate_id: certificateId,
      learner_name: 'Awa Diop',
      course_title: 'Développement web',
    })
  })
})
