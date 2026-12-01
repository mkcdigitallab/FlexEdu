import { describe, expect, it } from 'vitest'
import { createCourseModuleSchema, reorderCourseModulesSchema, updateCourseModuleSchema } from './course-module.schema.js'

describe('course module schemas', () => {
  it('validates creation and defaults publication to false', () => {
    expect(createCourseModuleSchema.parse({ title: 'Bases' })).toMatchObject({ title: 'Bases', is_published: false })
  })
  it('rejects invalid titles and empty updates', () => {
    expect(createCourseModuleSchema.safeParse({ title: 'x' }).success).toBe(false)
    expect(updateCourseModuleSchema.safeParse({}).success).toBe(false)
  })
  it('requires a non-empty array of UUIDs for ordering', () => {
    expect(reorderCourseModulesSchema.safeParse({ module_ids: [] }).success).toBe(false)
    expect(reorderCourseModulesSchema.safeParse({ module_ids: ['not-a-uuid'] }).success).toBe(false)
  })
})
