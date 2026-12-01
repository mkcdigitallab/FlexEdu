'use strict'

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('lessons', 'module_title', {
      type: Sequelize.STRING(120),
      allowNull: false,
      defaultValue: 'Module 1',
    })
  },

  async down(queryInterface) {
    await queryInterface.removeColumn('lessons', 'module_title')
  },
}
