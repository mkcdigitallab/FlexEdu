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
import { Course } from '../courses/course.model.js'
import { User } from '../users/user.model.js'

export type LiveSessionStatus = 'scheduled' | 'live' | 'ended' | 'cancelled'
export type RecordingStatus = 'idle' | 'recording' | 'processing' | 'ready'
export type LiveAccessMode = 'course' | 'public' | 'public_waiting'

export class LiveSession extends Model<
  InferAttributes<LiveSession>,
  InferCreationAttributes<LiveSession>
> {
  declare id: CreationOptional<string>
  declare courseId: ForeignKey<Course['id']>
  declare teacherId: ForeignKey<User['id']>
  declare title: string
  declare startsAt: Date
  declare durationMinutes: number
  declare status: CreationOptional<LiveSessionStatus>
  declare accessMode: CreationOptional<LiveAccessMode>
  declare publicTokenHash: CreationOptional<string | null>
  declare roomName: string
  declare egressId: CreationOptional<string | null>
  declare recordingKey: CreationOptional<string | null>
  declare recordingStatus: CreationOptional<RecordingStatus>
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>
  declare course?: NonAttribute<Course>
  declare teacher?: NonAttribute<User>

  toSafeJSON() {
    return {
      id: this.id,
      course_id: this.courseId,
      teacher_id: this.teacherId,
      title: this.title,
      starts_at: this.startsAt,
      duration_minutes: this.durationMinutes,
      status: this.status,
      access_mode: this.accessMode,
      recording_status: this.recordingStatus,
      ...(this.course && {
        course: { id: this.course.id, title: this.course.title },
      }),
      ...(this.teacher && {
        teacher: { id: this.teacher.id, name: this.teacher.name },
      }),
      created_at: this.createdAt,
      updated_at: this.updatedAt,
    }
  }

  static initModel(sequelize: Sequelize): typeof LiveSession {
    LiveSession.init(
      {
        id: {
          type: DataTypes.UUID,
          defaultValue: DataTypes.UUIDV4,
          allowNull: false,
          primaryKey: true,
        },
        courseId: {
          type: DataTypes.UUID,
          allowNull: false,
          field: 'course_id',
          references: { model: 'courses', key: 'id' },
          onDelete: 'CASCADE',
          onUpdate: 'RESTRICT',
        },
        teacherId: {
          type: DataTypes.UUID,
          allowNull: false,
          field: 'teacher_id',
          references: { model: 'users', key: 'id' },
          onDelete: 'RESTRICT',
          onUpdate: 'RESTRICT',
        },
        title: { type: DataTypes.STRING(120), allowNull: false },
        startsAt: {
          type: DataTypes.DATE,
          allowNull: false,
          field: 'starts_at',
        },
        durationMinutes: {
          type: DataTypes.SMALLINT.UNSIGNED,
          allowNull: false,
          field: 'duration_minutes',
        },
        status: {
          type: DataTypes.ENUM('scheduled', 'live', 'ended', 'cancelled'),
          allowNull: false,
          defaultValue: 'scheduled',
        },
        accessMode: {
          type: DataTypes.ENUM('course', 'public', 'public_waiting'),
          allowNull: false,
          defaultValue: 'course',
          field: 'access_mode',
        },
        publicTokenHash: {
          type: DataTypes.STRING(64),
          allowNull: true,
          field: 'public_token_hash',
        },
        roomName: {
          type: DataTypes.STRING(80),
          allowNull: false,
          unique: true,
          field: 'room_name',
        },
        egressId: {
          type: DataTypes.STRING(128),
          allowNull: true,
          field: 'egress_id',
        },
        recordingKey: {
          type: DataTypes.STRING(512),
          allowNull: true,
          field: 'recording_key',
        },
        recordingStatus: {
          type: DataTypes.ENUM('idle', 'recording', 'processing', 'ready'),
          allowNull: false,
          defaultValue: 'idle',
          field: 'recording_status',
        },
        createdAt: { type: DataTypes.DATE, allowNull: false, field: 'created_at' },
        updatedAt: { type: DataTypes.DATE, allowNull: false, field: 'updated_at' },
      },
      {
        sequelize,
        tableName: 'live_sessions',
        modelName: 'LiveSession',
        underscored: true,
        timestamps: true,
      },
    )

    return LiveSession
  }
}
