'use strict'

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('lesson_resources', {
      id: { type: Sequelize.UUID, allowNull: false, primaryKey: true },
      lesson_id: { type: Sequelize.UUID, allowNull: false, references: { model: 'lessons', key: 'id' }, onDelete: 'CASCADE', onUpdate: 'RESTRICT' },
      title: { type: Sequelize.STRING(160), allowNull: false },
      file_key: { type: Sequelize.STRING(512), allowNull: false, unique: true },
      mime_type: { type: Sequelize.STRING(120), allowNull: false },
      size_bytes: { type: Sequelize.INTEGER, allowNull: false },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    })
    await queryInterface.addIndex('lesson_resources', ['lesson_id'], { name: 'lesson_resources_lesson_idx' })
  },
  async down(queryInterface) {
    await queryInterface.removeIndex('lesson_resources', 'lesson_resources_lesson_idx')
    await queryInterface.dropTable('lesson_resources')
  },
}
