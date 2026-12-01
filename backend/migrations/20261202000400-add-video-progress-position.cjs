'use strict'

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('lesson_progress', 'last_position_seconds', { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 })
  },
  async down(queryInterface) {
    await queryInterface.removeColumn('lesson_progress', 'last_position_seconds')
  },
}
