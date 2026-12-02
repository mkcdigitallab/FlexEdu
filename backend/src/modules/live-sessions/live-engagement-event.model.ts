import {
  CreationOptional,
  DataTypes,
  ForeignKey,
  InferAttributes,
  InferCreationAttributes,
  Model,
  Sequelize,
} from 'sequelize'
import { LiveSession } from './live-session.model.js'

export class LiveEngagementEvent extends Model<
  InferAttributes<LiveEngagementEvent>,
  InferCreationAttributes<LiveEngagementEvent>
> {
  declare id: CreationOptional<string>
  declare liveSessionId: ForeignKey<LiveSession['id']>
  declare eventId: string
  declare eventType: string
  declare payload: Record<string, unknown>
  declare occurredAt: Date
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>

  static initModel(sequelize: Sequelize): typeof LiveEngagementEvent {
    LiveEngagementEvent.init(
      {
        id: {
          type: DataTypes.UUID,
          defaultValue: DataTypes.UUIDV4,
          allowNull: false,
          primaryKey: true,
        },
        liveSessionId: {
          type: DataTypes.UUID,
          allowNull: false,
          field: 'live_session_id',
          references: { model: 'live_sessions', key: 'id' },
          onDelete: 'CASCADE',
          onUpdate: 'RESTRICT',
        },
        eventId: {
          type: DataTypes.STRING(36),
          allowNull: false,
          field: 'event_id',
        },
        eventType: {
          type: DataTypes.STRING(80),
          allowNull: false,
          field: 'event_type',
        },
        payload: {
          type: DataTypes.JSON,
          allowNull: false,
        },
        occurredAt: {
          type: DataTypes.DATE,
          allowNull: false,
          field: 'occurred_at',
        },
        createdAt: { type: DataTypes.DATE, allowNull: false, field: 'created_at' },
        updatedAt: { type: DataTypes.DATE, allowNull: false, field: 'updated_at' },
      },
      {
        sequelize,
        tableName: 'live_engagement_events',
        modelName: 'LiveEngagementEvent',
        underscored: true,
        timestamps: true,
        indexes: [
          {
            unique: true,
            fields: ['live_session_id', 'event_id'],
            name: 'live_engagement_session_event_unique',
          },
          {
            fields: ['live_session_id', 'event_type', 'occurred_at'],
            name: 'live_engagement_session_type_time_idx',
          },
        ],
      },
    )

    return LiveEngagementEvent
  }
}
