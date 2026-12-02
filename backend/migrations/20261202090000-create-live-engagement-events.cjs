'use strict'

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('live_engagement_events', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      live_session_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'live_sessions', key: 'id' },
        onDelete: 'CASCADE',
        onUpdate: 'RESTRICT',
      },
      event_id: { type: Sequelize.STRING(36), allowNull: false },
      event_type: { type: Sequelize.STRING(80), allowNull: false },
      payload: { type: Sequelize.JSON, allowNull: false },
      occurred_at: { type: Sequelize.DATE, allowNull: false },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    })

    await queryInterface.addIndex('live_engagement_events', ['live_session_id', 'event_id'], {
      unique: true,
      name: 'live_engagement_session_event_unique',
    })
    await queryInterface.addIndex('live_engagement_events', ['live_session_id', 'event_type', 'occurred_at'], {
      name: 'live_engagement_session_type_time_idx',
    })
  },

  async down(queryInterface) {
    await queryInterface.dropTable('live_engagement_events')
  },
}
