import { CreationOptional, DataTypes, ForeignKey, InferAttributes, InferCreationAttributes, Model, Sequelize } from 'sequelize'
import { Lesson } from '../lessons/lesson.model.js'
import { NonAttribute } from 'sequelize'
export interface SafeLessonResourceJSON { id: string; lesson_id: string; title: string; mime_type: string; size_bytes: number; created_at: Date }
export class LessonResource extends Model<InferAttributes<LessonResource>, InferCreationAttributes<LessonResource>> {
  declare id: CreationOptional<string>
  declare lessonId: ForeignKey<Lesson['id']>
  declare title: string
  declare fileKey: string
  declare mimeType: string
  declare sizeBytes: number
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>
  declare lesson?: NonAttribute<Lesson>
  toSafeJSON(): SafeLessonResourceJSON { return { id: this.id, lesson_id: this.lessonId, title: this.title, mime_type: this.mimeType, size_bytes: this.sizeBytes, created_at: this.createdAt } }
  static initModel(sequelize: Sequelize): typeof LessonResource {
    LessonResource.init({
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, allowNull: false, primaryKey: true },
      lessonId: { type: DataTypes.UUID, allowNull: false, field: 'lesson_id', references: { model: 'lessons', key: 'id' }, onDelete: 'CASCADE' },
      title: { type: DataTypes.STRING(160), allowNull: false },
      fileKey: { type: DataTypes.STRING(512), allowNull: false, unique: true, field: 'file_key' },
      mimeType: { type: DataTypes.STRING(120), allowNull: false, field: 'mime_type' },
      sizeBytes: { type: DataTypes.INTEGER, allowNull: false, field: 'size_bytes' },
      createdAt: { type: DataTypes.DATE, allowNull: false, field: 'created_at' },
      updatedAt: { type: DataTypes.DATE, allowNull: false, field: 'updated_at' },
    }, { sequelize, tableName: 'lesson_resources', modelName: 'LessonResource', underscored: true, timestamps: true, indexes: [{ fields: ['lesson_id'], name: 'lesson_resources_lesson_idx' }] })
    return LessonResource
  }
}
