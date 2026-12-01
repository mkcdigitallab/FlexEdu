import { describe, expect, it } from 'vitest'
import { createLessonResourceSchema, presignUploadSchema } from './lesson-resource.schema.js'
describe('lesson resource schemas', () => {
  it('accepts supported upload metadata shape', () => {
    expect(presignUploadSchema.safeParse({ file_name: 'support.pdf', mime_type: 'application/pdf', size_bytes: 1200 }).success).toBe(true)
  })
  it('rejects unsafe object keys and oversized files', () => {
    expect(createLessonResourceSchema.safeParse({ title: 'Support', file_key: '../secret.pdf', mime_type: 'application/pdf', size_bytes: 1200 }).success).toBe(false)
    expect(presignUploadSchema.safeParse({ file_name: 'support.pdf', mime_type: 'application/pdf', size_bytes: 104857601 }).success).toBe(false)
  })
})
