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

export type QuizQuestionType = 'single_choice' | 'multiple_choice' | 'true_false'
export interface QuizOptionRecord {
  id: string
  label: string
  is_correct: boolean
}
export interface QuizQuestionRecord {
  id: string
  prompt: string
  type: QuizQuestionType
  options: QuizOptionRecord[]
  explanation?: string | null
}

export class Quiz extends Model<InferAttributes<Quiz>, InferCreationAttributes<Quiz>> {
  declare id: CreationOptional<string>
  declare courseId: ForeignKey<Course['id']>
  declare title: string
  declare description: CreationOptional<string | null>
  declare questions: QuizQuestionRecord[]
  declare passingScore: CreationOptional<number>
  declare isPublished: CreationOptional<boolean>
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>

  static initModel(sequelize: Sequelize): typeof Quiz {
    Quiz.init({
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, allowNull: false, primaryKey: true },
      courseId: {
        type: DataTypes.UUID,
        allowNull: false,
        field: 'course_id',
        references: { model: 'courses', key: 'id' },
        onDelete: 'CASCADE',
        onUpdate: 'RESTRICT',
      },
      title: { type: DataTypes.STRING(160), allowNull: false },
      description: { type: DataTypes.STRING(500), allowNull: true, defaultValue: null },
      questions: { type: DataTypes.JSON, allowNull: false },
      passingScore: { type: DataTypes.SMALLINT.UNSIGNED, allowNull: false, defaultValue: 70, field: 'passing_score' },
      isPublished: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false, field: 'is_published' },
      createdAt: { type: DataTypes.DATE, allowNull: false, field: 'created_at' },
      updatedAt: { type: DataTypes.DATE, allowNull: false, field: 'updated_at' },
    }, {
      sequelize,
      tableName: 'quizzes',
      modelName: 'Quiz',
      underscored: true,
      timestamps: true,
      indexes: [{ fields: ['course_id', 'is_published'], name: 'quizzes_course_published_idx' }],
    })
    return Quiz
  }
}
