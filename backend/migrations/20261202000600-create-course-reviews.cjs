'use strict'

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('course_reviews', {
      id: { type: Sequelize.UUID, allowNull: false, primaryKey: true },
      course_id: { type: Sequelize.UUID, allowNull: false, references: { model: 'courses', key: 'id' }, onDelete: 'CASCADE', onUpdate: 'RESTRICT' },
      user_id: { type: Sequelize.UUID, allowNull: false, references: { model: 'users', key: 'id' }, onDelete: 'CASCADE', onUpdate: 'RESTRICT' },
      rating: { type: Sequelize.INTEGER, allowNull: false },
      comment: { type: Sequelize.TEXT, allowNull: true },
      is_approved: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    })
    await queryInterface.addConstraint('course_reviews', { fields: ['course_id', 'user_id'], type: 'unique', name: 'course_reviews_course_user_uq' })
    await queryInterface.addIndex('course_reviews', ['course_id', 'is_approved', 'rating'], { name: 'course_reviews_course_approved_rating_idx' })
  },
  async down(queryInterface) {
    await queryInterface.removeIndex('course_reviews', 'course_reviews_course_approved_rating_idx')
    await queryInterface.removeConstraint('course_reviews', 'course_reviews_course_user_uq')
    await queryInterface.dropTable('course_reviews')
  },
}
