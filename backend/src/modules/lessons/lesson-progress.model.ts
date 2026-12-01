import {
  CreationOptional,
  DataTypes,
  ForeignKey,
  InferAttributes,
  InferCreationAttributes,
  Model,
  NonAttribute,
  Sequelize,
} from 'sequelize'
import { Enrollment } from '../enrollments/enrollment.model.js'
import { Lesson } from './lesson.model.js'

export class LessonProgress extends Model<
  InferAttributes<LessonProgress>,
  InferCreationAttributes<LessonProgress>
> {
  declare id: CreationOptional<string>
  declare enrollmentId: ForeignKey<Enrollment['id']>
  declare lessonId: ForeignKey<Lesson['id']>
  declare completed: CreationOptional<boolean>
  declare lastPositionSeconds: CreationOptional<number>
  declare completedAt: CreationOptional<Date | null>
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>
  declare lesson?: NonAttribute<Lesson>

  static initModel(sequelize: Sequelize): typeof LessonProgress {
    LessonProgress.init(
      {
        id: {
          type: DataTypes.UUID,
          defaultValue: DataTypes.UUIDV4,
          allowNull: false,
          primaryKey: true,
        },
        enrollmentId: {
          type: DataTypes.UUID,
          allowNull: false,
          field: 'enrollment_id',
        },
        lessonId: {
          type: DataTypes.UUID,
          allowNull: false,
          field: 'lesson_id',
        },
        completed: {
          type: DataTypes.BOOLEAN,
          allowNull: false,
          defaultValue: false,
        },
        lastPositionSeconds: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0, field: 'last_position_seconds' },
        completedAt: {
          type: DataTypes.DATE,
          allowNull: true,
          field: 'completed_at',
        },
        createdAt: { type: DataTypes.DATE, field: 'created_at' },
        updatedAt: { type: DataTypes.DATE, field: 'updated_at' },
      },
      {
        sequelize,
        tableName: 'lesson_progress',
        modelName: 'LessonProgress',
        underscored: true,
        timestamps: true,
        indexes: [
          {
            unique: true,
            fields: ['enrollment_id', 'lesson_id'],
            name: 'lesson_progress_enrollment_lesson_uq',
          },
        ],
      },
    )

    return LessonProgress
  }
}
