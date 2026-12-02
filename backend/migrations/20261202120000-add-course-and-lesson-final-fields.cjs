'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.changeColumn('courses', 'title', {
      type: Sequelize.STRING(160),
      allowNull: false,
    });
    await queryInterface.addColumn('lessons', 'is_preview', {
      type: Sequelize.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeColumn('lessons', 'is_preview');
  },
};
