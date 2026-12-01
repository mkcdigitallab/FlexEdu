import { CreationOptional, DataTypes, ForeignKey, InferAttributes, InferCreationAttributes, Model, Sequelize } from 'sequelize'
import { Course } from '../courses/course.model.js'
import { User } from '../users/user.model.js'
export interface SafeCourseReviewJSON { id: string; course_id: string; user_id: string; rating: number; comment: string | null; is_approved?: boolean; created_at: Date; user?: { id: string; name: string }; course?: { id: string; title: string } }
export class CourseReview extends Model<InferAttributes<CourseReview>, InferCreationAttributes<CourseReview>> {
  declare id: CreationOptional<string>
  declare courseId: ForeignKey<Course['id']>
  declare userId: ForeignKey<User['id']>
  declare rating: number
  declare comment: CreationOptional<string | null>
  declare isApproved: CreationOptional<boolean>
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>
  declare user?: import('sequelize').NonAttribute<User>
  declare course?: import('sequelize').NonAttribute<Course>
  toSafeJSON(includeModeration = false): SafeCourseReviewJSON { return { id: this.id, course_id: this.courseId, user_id: this.userId, rating: this.rating, comment: this.comment ?? null, ...(includeModeration ? { is_approved: this.isApproved } : {}), created_at: this.createdAt, ...(this.user ? { user: { id: this.user.id, name: this.user.name } } : {}), ...(this.course ? { course: { id: this.course.id, title: this.course.title } } : {}) } }
  static initModel(sequelize: Sequelize): typeof CourseReview {
    CourseReview.init({
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, allowNull: false, primaryKey: true },
      courseId: { type: DataTypes.UUID, allowNull: false, field: 'course_id', references: { model: 'courses', key: 'id' }, onDelete: 'CASCADE' },
      userId: { type: DataTypes.UUID, allowNull: false, field: 'user_id', references: { model: 'users', key: 'id' }, onDelete: 'CASCADE' },
      rating: { type: DataTypes.INTEGER, allowNull: false, validate: { min: 1, max: 5 } },
      comment: { type: DataTypes.TEXT, allowNull: true, defaultValue: null },
      isApproved: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false, field: 'is_approved' },
      createdAt: { type: DataTypes.DATE, allowNull: false, field: 'created_at' },
      updatedAt: { type: DataTypes.DATE, allowNull: false, field: 'updated_at' },
    }, { sequelize, tableName: 'course_reviews', modelName: 'CourseReview', underscored: true, timestamps: true, indexes: [{ unique: true, fields: ['course_id', 'user_id'], name: 'course_reviews_course_user_uq' }] })
    return CourseReview
  }
}
