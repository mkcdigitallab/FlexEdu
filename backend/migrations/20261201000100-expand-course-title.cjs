'use strict'

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.changeColumn('courses', 'title', {
      type: Sequelize.STRING(160),
      allowNull: false,
    })
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.changeColumn('courses', 'title', {
      type: Sequelize.STRING(64),
      allowNull: false,
    })
  },
}
