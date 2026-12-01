import type { Request, Response } from 'express'
import { sendSuccess } from '../../shared/api-response.js'
import { renderCertificatePdf } from './certificate.pdf.js'
import type { CertificateService } from './certificate.service.js'

export class CertificateController {
  constructor(private readonly service: CertificateService) {}
  mine = async (request: Request, response: Response) => sendSuccess(response, await this.service.listMine(request.auth!.userId))
  verify = async (request: Request, response: Response) => sendSuccess(response, await this.service.verify(String(request.params.code ?? '')))
  download = async (request: Request, response: Response) => {
    const certificate = await this.service.getDownload(String(request.params.id ?? ''), request.auth!.userId, request.auth!.role)
    const pdf = renderCertificatePdf(certificate)
    response.setHeader('Content-Type', 'application/pdf')
    response.setHeader('Content-Disposition', 'attachment; filename="flexedu-certificate-' + certificate.code + '.pdf"')
    response.setHeader('Content-Length', String(pdf.length))
    response.send(pdf)
  }
}
