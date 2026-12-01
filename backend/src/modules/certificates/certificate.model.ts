import { CreationOptional, DataTypes, ForeignKey, InferAttributes, InferCreationAttributes, Model, NonAttribute, Sequelize } from 'sequelize'
import { Enrollment } from '../enrollments/enrollment.model.js'
import { User } from '../users/user.model.js'
import { Course } from '../courses/course.model.js'

export interface SafeCertificateJSON {
  id: string
  code: string
  course_id: string
  course_title?: string
  issued_at: Date
}

export class Certificate extends Model<InferAttributes<Certificate>, InferCreationAttributes<Certificate>> {
  declare id: CreationOptional<string>
  declare enrollmentId: ForeignKey<Enrollment['id']>
  declare userId: ForeignKey<User['id']>
  declare courseId: ForeignKey<Course['id']>
  declare code: string
  declare issuedAt: CreationOptional<Date>
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>
  declare user?: NonAttribute<User>
  declare course?: NonAttribute<Course>
  toSafeJSON(): SafeCertificateJSON {
    return { id: this.id, code: this.code, course_id: this.courseId, ...(this.course ? { course_title: this.course.title } : {}), issued_at: this.issuedAt }
  }
  static initModel(sequelize: Sequelize): typeof Certificate {
    Certificate.init({
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, allowNull: false, primaryKey: true },
      enrollmentId: { type: DataTypes.UUID, allowNull: false, unique: true, field: 'enrollment_id', references: { model: 'enrollments', key: 'id' }, onDelete: 'RESTRICT' },
      userId: { type: DataTypes.UUID, allowNull: false, field: 'user_id', references: { model: 'users', key: 'id' }, onDelete: 'RESTRICT' },
      courseId: { type: DataTypes.UUID, allowNull: false, field: 'course_id', references: { model: 'courses', key: 'id' }, onDelete: 'RESTRICT' },
      code: { type: DataTypes.STRING(48), allowNull: false, unique: true },
      issuedAt: { type: DataTypes.DATE, allowNull: false, field: 'issued_at', defaultValue: DataTypes.NOW },
      createdAt: { type: DataTypes.DATE, allowNull: false, field: 'created_at' },
      updatedAt: { type: DataTypes.DATE, allowNull: false, field: 'updated_at' },
    }, { sequelize, tableName: 'certificates', modelName: 'Certificate', underscored: true, timestamps: true, indexes: [{ fields: ['user_id', 'issued_at'], name: 'certificates_user_issued_idx' }, { fields: ['course_id'], name: 'certificates_course_idx' }] })
    return Certificate
  }
}
