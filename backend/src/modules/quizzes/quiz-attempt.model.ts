import {
  CreationOptional,
  DataTypes,
  ForeignKey,
  InferAttributes,
  InferCreationAttributes,
  Model,
  Sequelize,
} from 'sequelize'
import { Quiz } from './quiz.model.js'
import { User } from '../users/user.model.js'

export class QuizAttempt extends Model<
  InferAttributes<QuizAttempt>,
  InferCreationAttributes<QuizAttempt>
> {
  declare id: CreationOptional<string>
  declare quizId: ForeignKey<Quiz['id']>
  declare userId: ForeignKey<User['id']>
  declare answers: Record<string, string[]>
  declare score: number
  declare passed: boolean
  declare correctAnswers: number
  declare totalQuestions: number
  declare submittedAt: CreationOptional<Date>
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>

  static initModel(sequelize: Sequelize): typeof QuizAttempt {
    QuizAttempt.init({
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, allowNull: false, primaryKey: true },
      quizId: {
        type: DataTypes.UUID,
        allowNull: false,
        field: 'quiz_id',
        references: { model: 'quizzes', key: 'id' },
        onDelete: 'CASCADE',
        onUpdate: 'RESTRICT',
      },
      userId: {
        type: DataTypes.UUID,
        allowNull: false,
        field: 'user_id',
        references: { model: 'users', key: 'id' },
        onDelete: 'CASCADE',
        onUpdate: 'RESTRICT',
      },
      answers: { type: DataTypes.JSON, allowNull: false },
      score: { type: DataTypes.SMALLINT.UNSIGNED, allowNull: false },
      passed: { type: DataTypes.BOOLEAN, allowNull: false },
      correctAnswers: { type: DataTypes.SMALLINT.UNSIGNED, allowNull: false, field: 'correct_answers' },
      totalQuestions: { type: DataTypes.SMALLINT.UNSIGNED, allowNull: false, field: 'total_questions' },
      submittedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW, field: 'submitted_at' },
      createdAt: { type: DataTypes.DATE, allowNull: false, field: 'created_at' },
      updatedAt: { type: DataTypes.DATE, allowNull: false, field: 'updated_at' },
    }, {
      sequelize,
      tableName: 'quiz_attempts',
      modelName: 'QuizAttempt',
      underscored: true,
      timestamps: true,
      indexes: [
        { fields: ['quiz_id', 'user_id', 'submitted_at'], name: 'quiz_attempts_user_history_idx' },
      ],
    })
    return QuizAttempt
  }
}
