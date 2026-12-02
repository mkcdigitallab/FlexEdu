'use strict'

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('certificates', {
      id: { type: Sequelize.UUID, allowNull: false, primaryKey: true, defaultValue: Sequelize.UUIDV4 },
      user_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onDelete: 'CASCADE',
        onUpdate: 'RESTRICT',
      },
      course_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'courses', key: 'id' },
        onDelete: 'CASCADE',
        onUpdate: 'RESTRICT',
      },
      quiz_attempt_id: {
        type: Sequelize.UUID,
        allowNull: false,
        unique: true,
        references: { model: 'quiz_attempts', key: 'id' },
        onDelete: 'RESTRICT',
        onUpdate: 'RESTRICT',
      },
      verification_code: { type: Sequelize.STRING(36), allowNull: false, unique: true },
      issued_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    })
    await queryInterface.addIndex('certificates', ['course_id', 'user_id'], {
      unique: true,
      name: 'certificates_course_user_unique',
    })
  },

  async down(queryInterface) {
    await queryInterface.dropTable('certificates')
  },
}
