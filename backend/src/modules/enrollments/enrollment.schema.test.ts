import { describe, expect, it } from 'vitest'
import { bulkEnrollStudentsSchema } from './enrollment.schema.js'

const studentIds = [
  '00000000-0000-4000-8000-000000000101',
  '00000000-0000-4000-8000-000000000102',
]

describe('validation des inscriptions groupées', () => {
  it('accepte une liste d’identifiants étudiants UUID', () => {
    expect(bulkEnrollStudentsSchema.parse({ student_ids: studentIds })).toEqual({
      student_ids: studentIds,
    })
  })

  it('refuse une liste vide, des doublons, des identifiants invalides ou plus de 100 étudiants', () => {
    expect(bulkEnrollStudentsSchema.safeParse({ student_ids: [] }).success).toBe(false)
    expect(
      bulkEnrollStudentsSchema.safeParse({
        student_ids: [studentIds[0], studentIds[0]],
      }).success,
    ).toBe(false)
    expect(
      bulkEnrollStudentsSchema.safeParse({ student_ids: ['not-a-uuid'] }).success,
    ).toBe(false)
    expect(
      bulkEnrollStudentsSchema.safeParse({
        student_ids: Array.from({ length: 101 }, (_, index) =>
          `00000000-0000-4000-8000-${index.toString().padStart(12, '0')}`,
        ),
      }).success,
    ).toBe(false)
  })
})
