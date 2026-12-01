import { ConflictError, NotFoundError } from '../../shared/errors.js'
import type { CreateCategoryBody, UpdateCategoryBody } from './category.schema.js'
import type { ICategoryRepository } from './category.repository.js'
export class CategoryService {
  constructor(private readonly repository: ICategoryRepository) {}
  async list() { return (await this.repository.list(true)).map((item) => item.toSafeJSON()) }
  async listAdmin() { return (await this.repository.list(false)).map((item) => item.toSafeJSON()) }
  async create(input: CreateCategoryBody) { if (await this.repository.findBySlug(input.slug)) throw new ConflictError('Ce slug de catégorie existe déjà.'); return (await this.repository.create({ name: input.name, slug: input.slug, description: input.description ?? null, position: input.position ?? 1, isActive: input.is_active })).toSafeJSON() }
  async update(id: string, input: UpdateCategoryBody) { const item = await this.repository.findById(id); if (!item) throw new NotFoundError('Catégorie introuvable.'); if (input.slug && input.slug !== item.slug && await this.repository.findBySlug(input.slug)) throw new ConflictError('Ce slug de catégorie existe déjà.'); return (await this.repository.update(item, { ...(input.name !== undefined ? { name: input.name } : {}), ...(input.slug !== undefined ? { slug: input.slug } : {}), ...(input.description !== undefined ? { description: input.description } : {}), ...(input.position !== undefined ? { position: input.position } : {}), ...(input.is_active !== undefined ? { isActive: input.is_active } : {}) })).toSafeJSON() }
  async delete(id: string) { const item = await this.repository.findById(id); if (!item) throw new NotFoundError('Catégorie introuvable.'); try { await this.repository.delete(item) } catch { throw new ConflictError('Cette catégorie est utilisée par des cours et ne peut pas être supprimée.') } }
}
