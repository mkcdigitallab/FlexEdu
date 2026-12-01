import { Category } from './category.model.js'
export interface ICategoryRepository { list(activeOnly: boolean): Promise<Category[]>; findById(id: string): Promise<Category | null>; findBySlug(slug: string): Promise<Category | null>; create(data: Record<string, unknown>): Promise<Category>; update(category: Category, data: Record<string, unknown>): Promise<Category>; delete(category: Category): Promise<void> }
export class CategoryRepository implements ICategoryRepository {
  list(activeOnly: boolean) { return Category.findAll({ where: activeOnly ? { isActive: true } : {}, order: [['position', 'ASC'], ['name', 'ASC']] }) }
  findById(id: string) { return Category.findByPk(id) }
  findBySlug(slug: string) { return Category.findOne({ where: { slug } }) }
  create(data: Record<string, unknown>) { return Category.create(data as never) }
  update(category: Category, data: Record<string, unknown>) { return category.update(data as never) }
  async delete(category: Category) { await category.destroy() }
}
