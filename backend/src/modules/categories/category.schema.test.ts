import { describe, expect, it } from 'vitest'
import { createCategorySchema, updateCategorySchema } from './category.schema.js'
describe('category schemas', () => {
  it('normalizes slugs and defaults active state', () => { expect(createCategorySchema.parse({ name: 'Développement', slug: 'dev' })).toMatchObject({ slug: 'dev', is_active: true }) })
  it('rejects invalid slugs and empty updates', () => { expect(createCategorySchema.safeParse({ name: 'Test', slug: 'No spaces' }).success).toBe(false); expect(updateCategorySchema.safeParse({}).success).toBe(false) })
})
