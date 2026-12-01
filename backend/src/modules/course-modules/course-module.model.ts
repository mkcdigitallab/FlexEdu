import { CreationOptional, DataTypes, ForeignKey, InferAttributes, InferCreationAttributes, Model, Sequelize } from 'sequelize'
import { Course } from '../courses/course.model.js'

export interface SafeCourseModuleJSON {
  id: string
  course_id: string
  title: string
  description: string | null
  position: number
  is_published: boolean
  created_at: Date
  updated_at: Date
}

export class CourseModule extends Model<InferAttributes<CourseModule>, InferCreationAttributes<CourseModule>> {
  declare id: CreationOptional<string>
  declare courseId: ForeignKey<Course['id']>
  declare title: string
  declare description: CreationOptional<string | null>
  declare position: number
  declare isPublished: CreationOptional<boolean>
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>

  toSafeJSON(): SafeCourseModuleJSON {
    return { id: this.id, course_id: this.courseId, title: this.title, description: this.description ?? null, position: this.position, is_published: this.isPublished, created_at: this.createdAt, updated_at: this.updatedAt }
  }

  static initModel(sequelize: Sequelize): typeof CourseModule {
    CourseModule.init({
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, allowNull: false, primaryKey: true },
      courseId: { type: DataTypes.UUID, allowNull: false, field: 'course_id', references: { model: 'courses', key: 'id' }, onDelete: 'CASCADE' },
      title: { type: DataTypes.STRING(120), allowNull: false },
      description: { type: DataTypes.TEXT, allowNull: true, defaultValue: null },
      position: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 1 },
      isPublished: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false, field: 'is_published' },
      createdAt: { type: DataTypes.DATE, allowNull: false, field: 'created_at' },
      updatedAt: { type: DataTypes.DATE, allowNull: false, field: 'updated_at' },
    }, { sequelize, tableName: 'course_modules', modelName: 'CourseModule', underscored: true, timestamps: true, indexes: [{ unique: true, fields: ['course_id', 'position'], name: 'course_modules_course_position_uq' }] })
    return CourseModule
  }
}
