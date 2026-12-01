'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    await queryInterface.addColumn('courses', 'category', {
      type: Sequelize.ENUM('Dev', 'Data', 'other'),
      allowNull: false,
      defaultValue: 'other',
    });
  },

  async down (queryInterface, Sequelize) {
    await queryInterface.removeColumn('courses', 'category');
  }
};
