'use strict'

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('live_sessions', {
      id: { type: Sequelize.UUID, allowNull: false, primaryKey: true },
      course_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'courses', key: 'id' },
        onDelete: 'CASCADE',
        onUpdate: 'RESTRICT',
      },
      teacher_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onDelete: 'RESTRICT',
        onUpdate: 'RESTRICT',
      },
      title: { type: Sequelize.STRING(120), allowNull: false },
      starts_at: { type: Sequelize.DATE, allowNull: false },
      duration_minutes: { type: Sequelize.SMALLINT.UNSIGNED, allowNull: false },
      status: {
        type: Sequelize.ENUM('scheduled', 'live', 'ended', 'cancelled'),
        allowNull: false,
        defaultValue: 'scheduled',
      },
      room_name: { type: Sequelize.STRING(80), allowNull: false, unique: true },
      egress_id: { type: Sequelize.STRING(128), allowNull: true },
      recording_key: { type: Sequelize.STRING(512), allowNull: true },
      recording_status: {
        type: Sequelize.ENUM('idle', 'recording', 'processing', 'ready'),
        allowNull: false,
        defaultValue: 'idle',
      },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    })
    await queryInterface.addIndex('live_sessions', ['course_id', 'starts_at'])
    await queryInterface.addIndex('live_sessions', ['teacher_id', 'starts_at'])
  },

  async down(queryInterface) {
    await queryInterface.dropTable('live_sessions')
  },
}
