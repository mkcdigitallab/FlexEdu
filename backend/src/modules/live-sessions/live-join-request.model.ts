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
import { LiveSession } from './live-session.model.js'
import { User } from '../users/user.model.js'

export type LiveJoinRequestStatus = 'pending' | 'accepted' | 'rejected'

export class LiveJoinRequest extends Model<
  InferAttributes<LiveJoinRequest>,
  InferCreationAttributes<LiveJoinRequest>
> {
  declare id: CreationOptional<string>
  declare liveSessionId: ForeignKey<LiveSession['id']>
  declare userId: ForeignKey<User['id']>
  declare status: CreationOptional<LiveJoinRequestStatus>
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>
  declare user?: NonAttribute<User>

  toSafeJSON() {
    return {
      id: this.id,
      status: this.status,
      created_at: this.createdAt,
      ...(this.user && {
        user: { name: this.user.name, role: this.user.role },
      }),
    }
  }

  static initModel(sequelize: Sequelize): typeof LiveJoinRequest {
    LiveJoinRequest.init(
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
        userId: {
          type: DataTypes.UUID,
          allowNull: false,
          field: 'user_id',
          references: { model: 'users', key: 'id' },
          onDelete: 'CASCADE',
          onUpdate: 'RESTRICT',
        },
        status: {
          type: DataTypes.ENUM('pending', 'accepted', 'rejected'),
          allowNull: false,
          defaultValue: 'pending',
        },
        createdAt: { type: DataTypes.DATE, allowNull: false, field: 'created_at' },
        updatedAt: { type: DataTypes.DATE, allowNull: false, field: 'updated_at' },
      },
      {
        sequelize,
        tableName: 'live_join_requests',
        modelName: 'LiveJoinRequest',
        underscored: true,
        timestamps: true,
        indexes: [
          {
            unique: true,
            fields: ['live_session_id', 'user_id'],
            name: 'live_join_requests_session_user_uq',
          },
          {
            fields: ['live_session_id', 'status'],
            name: 'live_join_requests_session_status_idx',
          },
        ],
      },
    )

    return LiveJoinRequest
  }
}
