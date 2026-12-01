import { CreationOptional, DataTypes, InferAttributes, InferCreationAttributes, Model, Sequelize } from 'sequelize'

export interface SafeCategoryJSON { id: string; name: string; slug: string; description: string | null; position: number; is_active: boolean }
export class Category extends Model<InferAttributes<Category>, InferCreationAttributes<Category>> {
  declare id: CreationOptional<string>
  declare name: string
  declare slug: string
  declare description: CreationOptional<string | null>
  declare position: number
  declare isActive: CreationOptional<boolean>
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>
  toSafeJSON(): SafeCategoryJSON { return { id: this.id, name: this.name, slug: this.slug, description: this.description ?? null, position: this.position, is_active: this.isActive } }
  static initModel(sequelize: Sequelize): typeof Category {
    Category.init({
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, allowNull: false, primaryKey: true },
      name: { type: DataTypes.STRING(80), allowNull: false },
      slug: { type: DataTypes.STRING(80), allowNull: false, unique: true, validate: { is: /^[a-z0-9]+(?:-[a-z0-9]+)*$/ } },
      description: { type: DataTypes.STRING(500), allowNull: true, defaultValue: null },
      position: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 1 },
      isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true, field: 'is_active' },
      createdAt: { type: DataTypes.DATE, allowNull: false, field: 'created_at' },
      updatedAt: { type: DataTypes.DATE, allowNull: false, field: 'updated_at' },
    }, { sequelize, tableName: 'categories', modelName: 'Category', underscored: true, timestamps: true })
    return Category
  }
}
