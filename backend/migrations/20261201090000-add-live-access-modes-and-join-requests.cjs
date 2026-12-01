'use strict'

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('live_sessions', 'access_mode', {
      type: Sequelize.ENUM('course', 'public', 'public_waiting'),
      allowNull: false,
      defaultValue: 'course',
    })
    await queryInterface.addColumn('live_sessions', 'public_token_hash', {
      type: Sequelize.STRING(64),
      allowNull: true,
    })

    await queryInterface.createTable('live_join_requests', {
      id: { type: Sequelize.UUID, allowNull: false, primaryKey: true },
      live_session_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'live_sessions', key: 'id' },
        onDelete: 'CASCADE',
        onUpdate: 'RESTRICT',
      },
      user_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onDelete: 'CASCADE',
        onUpdate: 'RESTRICT',
      },
      status: {
        type: Sequelize.ENUM('pending', 'accepted', 'rejected'),
        allowNull: false,
        defaultValue: 'pending',
      },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    })
    await queryInterface.addIndex('live_join_requests', ['live_session_id', 'user_id'], {
      unique: true,
      name: 'live_join_requests_session_user_uq',
    })
    await queryInterface.addIndex('live_join_requests', ['live_session_id', 'status'], {
      name: 'live_join_requests_session_status_idx',
    })
  },

  async down(queryInterface) {
    await queryInterface.dropTable('live_join_requests')
    await queryInterface.removeColumn('live_sessions', 'public_token_hash')
    await queryInterface.removeColumn('live_sessions', 'access_mode')
  },
}
