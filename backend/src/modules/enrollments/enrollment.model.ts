import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
  NonAttribute,
  Sequelize,
} from 'sequelize'
import { Course, SafeCourseJSON } from '../courses/course.model.js'
import { User } from '../users/user.model.js'

export type EnrollmentStatus = 'active' | 'completed' | 'cancelled'

export interface SafeEnrollmentJSON {
  id: string
  user_id: string
  course_id: string
  status: EnrollmentStatus
  completed_at: Date | null
  created_at: Date
  updated_at: Date
  progress_percent?: number
  completed_lessons?: number
  total_lessons?: number
  last_lesson_id?: string | null
  user?: {
    id: string
    name: string
  }
  course?: SafeCourseJSON
}

export class Enrollment extends Model<
  InferAttributes<Enrollment>,
  InferCreationAttributes<Enrollment>
> {
  declare id: CreationOptional<string>
  declare userId: string
  declare courseId: string
  declare status: CreationOptional<EnrollmentStatus>
  declare completedAt: CreationOptional<Date | null>
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>

  // Associations optionnelles chargées via include
  declare user?: NonAttribute<User>
  declare course?: NonAttribute<Course>

  toSafeJSON(): SafeEnrollmentJSON {
    return {
      id: this.id,
      user_id: this.userId,
      course_id: this.courseId,
      status: this.status,
      completed_at: this.completedAt ?? null,
      created_at: this.createdAt,
      updated_at: this.updatedAt,
      ...(this.user && {
        user: {
          id: this.user.id,
          name: this.user.name,
        },
      }),
      ...(this.course && {
        course: this.course.toSafeJSON(),
      }),
    }
  }

  static initModel(sequelize: Sequelize): typeof Enrollment {
    Enrollment.init(
      {
        id: {
          type: DataTypes.UUID,
          defaultValue: DataTypes.UUIDV4,
          allowNull: false,
          primaryKey: true,
        },
        userId: {
          type: DataTypes.UUID,
          allowNull: false,
        },
        courseId: {
          type: DataTypes.UUID,
          allowNull: false,
        },
        status: {
          type: DataTypes.ENUM('active', 'completed', 'cancelled'),
          allowNull: false,
          defaultValue: 'active',
        },
        completedAt: {
          type: DataTypes.DATE,
          allowNull: true,
        },
        createdAt: DataTypes.DATE,
        updatedAt: DataTypes.DATE,
      },
      {
        sequelize,
        tableName: 'enrollments',
        modelName: 'Enrollment',
        underscored: true,
        timestamps: true,
      }
    )

    return Enrollment
  }
}
