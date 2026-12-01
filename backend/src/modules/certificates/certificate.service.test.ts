import { describe, expect, it, vi } from 'vitest'
import { CertificateService } from './certificate.service.js'
import type { ICertificateRepository } from './certificate.repository.js'
import { ForbiddenError, NotFoundError } from '../../shared/errors.js'
import { renderCertificatePdf } from './certificate.pdf.js'

function setup() {
  const certificate = { id: 'cert-1', enrollmentId: 'enroll-1', userId: 'user-1', courseId: 'course-1', code: 'AABBCC', issuedAt: new Date('2026-01-01T00:00:00Z'), user: { name: 'Awa Diop' }, course: { title: 'JavaScript' }, toSafeJSON: () => ({ id: 'cert-1', code: 'AABBCC' }) } as never
  const repository: ICertificateRepository = { issue: vi.fn(async () => certificate), findById: vi.fn(async () => certificate), findByCode: vi.fn(async () => certificate), listByUser: vi.fn(async () => [certificate]) }
  return { repository, service: new CertificateService(repository) }
}
describe('CertificateService', () => {
  it('issues through an idempotent enrollment repository operation', async () => {
    const f = setup()
    await f.service.ensureIssued('enroll-1', 'user-1', 'course-1')
    expect(f.repository.issue).toHaveBeenCalledWith('enroll-1', 'user-1', 'course-1')
  })
  it('returns only public verification fields', async () => {
    const f = setup()
    expect(await f.service.verify('aabbcc')).toEqual({ learner_name: 'Awa Diop', course_title: 'JavaScript', issued_at: new Date('2026-01-01T00:00:00Z'), valid: true })
  })
  it('prevents downloading another learner certificate', async () => {
    const f = setup()
    await expect(f.service.getDownload('cert-1', 'other-user', 'learner')).rejects.toBeInstanceOf(ForbiddenError)
  })
  it('renders a valid PDF document for download', () => {
    const f = setup()
    const pdf = renderCertificatePdf({ id: 'cert-1', code: 'AABBCC', issuedAt: new Date(), user: { name: 'Awa Diop' }, course: { title: 'JavaScript' } } as never)
    expect(pdf.subarray(0, 8).toString()).toBe('%PDF-1.4')
    expect(pdf.toString('ascii')).toContain('%%EOF')
  })
  it('rejects unknown verification codes', async () => {
    const f = setup()
    vi.mocked(f.repository.findByCode).mockResolvedValue(null)
    await expect(f.service.verify('missing')).rejects.toBeInstanceOf(NotFoundError)
  })
})
