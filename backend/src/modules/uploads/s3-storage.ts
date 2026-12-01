import { DeleteObjectCommand, HeadObjectCommand, PutObjectCommand, GetObjectCommand, S3Client } from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'
import { env } from '../../config/env.js'
import { ConflictError, NotFoundError } from '../../shared/errors.js'

export class S3Storage {
  private client: S3Client | null = null
  private configuration() {
    if (!env.UPLOAD_S3_BUCKET || !env.UPLOAD_S3_REGION || !env.UPLOAD_S3_ACCESS_KEY || !env.UPLOAD_S3_SECRET_KEY) throw new ConflictError('Le stockage des fichiers n’est pas configuré.')
    if (!this.client) this.client = new S3Client({ region: env.UPLOAD_S3_REGION, ...(env.UPLOAD_S3_ENDPOINT ? { endpoint: env.UPLOAD_S3_ENDPOINT, forcePathStyle: true } : {}), credentials: { accessKeyId: env.UPLOAD_S3_ACCESS_KEY, secretAccessKey: env.UPLOAD_S3_SECRET_KEY } })
    return { client: this.client, bucket: env.UPLOAD_S3_BUCKET }
  }
  async presignPut(key: string, mimeType: string, sizeBytes: number) {
    const { client, bucket } = this.configuration()
    const command = new PutObjectCommand({ Bucket: bucket, Key: key, ContentType: mimeType, ContentLength: sizeBytes })
    return getSignedUrl(client, command, { expiresIn: 300 })
  }
  async verifyObject(key: string, mimeType: string, sizeBytes: number) {
    const { client, bucket } = this.configuration()
    try {
      const result = await client.send(new HeadObjectCommand({ Bucket: bucket, Key: key }))
      if (result.ContentLength !== sizeBytes || result.ContentType?.split(';')[0] !== mimeType) throw new ConflictError('Le fichier envoyé ne correspond pas aux métadonnées déclarées.')
    } catch (error) {
      if (error instanceof ConflictError) throw error
      throw new NotFoundError('Fichier introuvable dans le stockage.')
    }
  }
  async verifyImageObject(key: string) {
    const { client, bucket } = this.configuration()
    try {
      const result = await client.send(new HeadObjectCommand({ Bucket: bucket, Key: key }))
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(result.ContentType?.split(';')[0] ?? '') || !result.ContentLength || result.ContentLength > 5 * 1024 * 1024) throw new ConflictError('L’avatar doit être une image JPEG, PNG ou WebP de 5 Mio maximum.')
    } catch (error) {
      if (error instanceof ConflictError) throw error
      throw new NotFoundError('Image introuvable dans le stockage.')
    }
  }
  async deleteObject(key: string) { const { client, bucket } = this.configuration(); await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key })) }
  async presignGet(key: string) {
    const { client, bucket } = this.configuration()
    return getSignedUrl(client, new GetObjectCommand({ Bucket: bucket, Key: key }), { expiresIn: 300 })
  }
}
