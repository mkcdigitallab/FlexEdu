import {
  CreationOptional,
  DataTypes,
  ForeignKey,
  InferAttributes,
  InferCreationAttributes,
  Model,
  Sequelize,
} from 'sequelize'
import { Course } from '../courses/course.model.js'
import { User } from '../users/user.model.js'
import { QuizAttempt } from '../quizzes/quiz-attempt.model.js'

export class Certificate extends Model<
  InferAttributes<Certificate>,
  InferCreationAttributes<Certificate>
> {
  declare id: CreationOptional<string>
  declare userId: ForeignKey<User['id']>
  declare courseId: ForeignKey<Course['id']>
  declare quizAttemptId: ForeignKey<QuizAttempt['id']>
  declare verificationCode: string
  declare issuedAt: CreationOptional<Date>
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>

  static initModel(sequelize: Sequelize): typeof Certificate {
    Certificate.init({
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, allowNull: false, primaryKey: true },
      userId: {
        type: DataTypes.UUID,
        allowNull: false,
        field: 'user_id',
        references: { model: 'users', key: 'id' },
        onDelete: 'CASCADE',
        onUpdate: 'RESTRICT',
      },
      courseId: {
        type: DataTypes.UUID,
        allowNull: false,
        field: 'course_id',
        references: { model: 'courses', key: 'id' },
        onDelete: 'CASCADE',
        onUpdate: 'RESTRICT',
      },
      quizAttemptId: {
        type: DataTypes.UUID,
        allowNull: false,
        unique: true,
        field: 'quiz_attempt_id',
        references: { model: 'quiz_attempts', key: 'id' },
        onDelete: 'RESTRICT',
        onUpdate: 'RESTRICT',
      },
      verificationCode: { type: DataTypes.STRING(36), allowNull: false, unique: true, field: 'verification_code' },
      issuedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW, field: 'issued_at' },
      createdAt: { type: DataTypes.DATE, allowNull: false, field: 'created_at' },
      updatedAt: { type: DataTypes.DATE, allowNull: false, field: 'updated_at' },
    }, {
      sequelize,
      tableName: 'certificates',
      modelName: 'Certificate',
      underscored: true,
      timestamps: true,
      indexes: [{ unique: true, fields: ['course_id', 'user_id'], name: 'certificates_course_user_unique' }],
    })
    return Certificate
  }
}
