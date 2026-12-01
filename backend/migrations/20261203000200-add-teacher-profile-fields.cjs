'use strict'

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('users', 'bio', { type: Sequelize.TEXT, allowNull: true, after: 'name' })
    await queryInterface.addColumn('users', 'avatar_key', { type: Sequelize.STRING(512), allowNull: true, after: 'bio' })
  },
  async down(queryInterface) {
    await queryInterface.removeColumn('users', 'avatar_key')
    await queryInterface.removeColumn('users', 'bio')
  },
}
