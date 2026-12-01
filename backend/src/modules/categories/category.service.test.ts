import { randomUUID } from 'node:crypto'
import { describe, expect, it, vi } from 'vitest'
import { initializeModels } from '../../database/models.js'
import { Category } from './category.model.js'
import type { ICategoryRepository } from './category.repository.js'
import { CategoryService } from './category.service.js'
initializeModels()
describe('CategoryService', () => {
  it('returns active categories in safe JSON form', async () => {
    const category = Category.build({ id: randomUUID(), name: 'Développement', slug: 'dev', description: null, position: 1, isActive: true })
    const repository: ICategoryRepository = { list: vi.fn(async () => [category]), findById: vi.fn(), findBySlug: vi.fn(), create: vi.fn(), update: vi.fn(), delete: vi.fn() }
    const result = await new CategoryService(repository).list()
    expect(result).toMatchObject([{ name: 'Développement', slug: 'dev', is_active: true }])
  })
  it('rejects duplicate slugs before creating', async () => {
    const category = Category.build({ id: randomUUID(), name: 'Data', slug: 'data', description: null, position: 2, isActive: true })
    const repository: ICategoryRepository = { list: vi.fn(), findById: vi.fn(), findBySlug: vi.fn(async () => category), create: vi.fn(), update: vi.fn(), delete: vi.fn() }
    await expect(new CategoryService(repository).create({ name: 'Data', slug: 'data', is_active: true })).rejects.toMatchObject({ status: 409 })
    expect(repository.create).not.toHaveBeenCalled()
  })
})
