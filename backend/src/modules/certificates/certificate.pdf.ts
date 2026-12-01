import type { Certificate } from './certificate.model.js'

function escapePdfText(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\x20-\x7E]/g, '?').replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)')
}

export function renderCertificatePdf(certificate: Certificate): Buffer {
  const name = escapePdfText(certificate.user?.name ?? 'Apprenant FlexEdu')
  const course = escapePdfText(certificate.course?.title ?? 'Formation FlexEdu')
  const code = escapePdfText(certificate.code)
  const date = escapePdfText(new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long', timeZone: 'UTC' }).format(certificate.issuedAt))
  const lines = [
    'BT /F1 28 Tf 110 710 Td (FLEXEDU) Tj ET',
    'BT /F1 18 Tf 120 640 Td (CERTIFICAT DE REUSSITE) Tj ET',
    'BT /F1 12 Tf 150 575 Td (Ce certificat est delivre a) Tj ET',
    'BT /F1 25 Tf 100 525 Td (' + name + ') Tj ET',
    'BT /F1 12 Tf 150 475 Td (pour avoir termine avec succes la formation) Tj ET',
    'BT /F1 18 Tf 90 430 Td (' + course + ') Tj ET',
    'BT /F1 11 Tf 150 350 Td (Delivre le ' + date + ') Tj ET',
    'BT /F1 9 Tf 100 285 Td (Code de verification : ' + code + ') Tj ET',
    'BT /F1 9 Tf 100 265 Td (Verification publique : /api/certificates/verify/' + code + ') Tj ET',
  ]
  const stream = lines.join('\n')
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 842 595] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    '<< /Length ' + Buffer.byteLength(stream, 'ascii') + ' >>\nstream\n' + stream + '\nendstream',
  ]
  let output = '%PDF-1.4\n'
  const offsets: number[] = [0]
  for (let index = 0; index < objects.length; index++) {
    offsets.push(Buffer.byteLength(output, 'ascii'))
    output += (index + 1) + ' 0 obj\n' + objects[index] + '\nendobj\n'
  }
  const xrefOffset = Buffer.byteLength(output, 'ascii')
  output += 'xref\n0 ' + (objects.length + 1) + '\n0000000000 65535 f \n'
  for (const offset of offsets.slice(1)) output += String(offset).padStart(10, '0') + ' 00000 n \n'
  output += 'trailer\n<< /Size ' + (objects.length + 1) + ' /Root 1 0 R >>\nstartxref\n' + xrefOffset + '\n%%EOF\n'
  return Buffer.from(output, 'ascii')
}
