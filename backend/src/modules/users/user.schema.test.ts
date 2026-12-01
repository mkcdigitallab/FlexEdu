import { describe, expect, it } from 'vitest'
import { updateTeacherProfileSchema } from './user.schema.js'

describe('teacher profile schema', () => {
  it('accepts a profile bio and a scoped image key', () => {
    expect(updateTeacherProfileSchema.safeParse({ bio: 'Formateur web', avatar_key: 'uploads/123e4567-e89b-12d3-a456-426614174000/123e4567-e89b-12d3-a456-426614174001.webp' }).success).toBe(true)
  })
  it('rejects arbitrary object keys', () => {
    expect(updateTeacherProfileSchema.safeParse({ avatar_key: 'uploads/other/file.webp' }).success).toBe(false)
  })
})
